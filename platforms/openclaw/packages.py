"""Stage reproducible OpenClaw plugins from the repository's canonical skills."""
import argparse
from datetime import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import stat
import sys
import tarfile
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
PLATFORM = ROOT / "platforms/openclaw"
REGISTRY = "https://clawhub.ai/api/v1/packages/"
REPO = "AceDataCloud/Skills"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def contained(base, value):
    path = base / value
    if Path(value).is_absolute() or ".." in Path(value).parts or not path.resolve().is_relative_to(base.resolve()):
        raise ValueError(f"Invalid source path: {value}")
    return path


def services():
    return sorted(p.parent.name for p in PLATFORM.glob("*/service.json"))


def stage(service, directory):
    if service not in services():
        raise ValueError(f"Unknown OpenClaw service: {service}")
    source = PLATFORM / service
    config = read_json(source / "service.json")
    pkg = read_json(source / "package.json")
    manifest = read_json(source / "openclaw.plugin.json")
    name = manifest["id"]
    if not re.fullmatch(r"[a-z0-9-]+", name) or "version" in pkg:
        raise ValueError("Expected an OpenClaw ID and a package template without a release version")
    if list(source.rglob("SKILL.md")):
        raise ValueError("Edit the canonical Skill instead of adding a second source")
    shutil.copytree(source, directory, ignore=shutil.ignore_patterns("service.json", "node_modules", "__pycache__"))
    runtime = config.get("runtime")
    if runtime not in (None, "native"):
        raise ValueError(f"Unknown OpenClaw runtime for {service}: {runtime}")
    runtime_dir = directory / "runtime"
    if runtime == "native":
        contract = read_json(source / "contract.json")
        definition = read_json(source / "definition.json")
        if (contract["id"], definition["service"], definition["id"], definition["packageName"]) != (
            service, service, name, pkg["name"]
        ):
            raise ValueError(f"Native service identity mismatch for {service}")
        shutil.copytree(PLATFORM / "native-runtime", runtime_dir,
                        ignore=shutil.ignore_patterns("search") if definition["kind"] != "search" else None)
        (runtime_dir / "services/catalog.js").write_text(
            'import service from "../../contract.json" with { type: "json" };\n'
            'export const SERVICES = [service];\n'
            'export function serviceById(id) {\n'
            '  if (id !== service.id) throw new Error("Unknown service: " + id);\n'
            '  return service;\n'
            '}\n'
        )
        (runtime_dir / "service-plugins/definitions.js").write_text(
            'import definition from "../../definition.json" with { type: "json" };\n'
            'export const SERVICE_PLUGINS = [definition];\n'
        )
    else:
        shutil.copytree(PLATFORM / "runtime", runtime_dir)
    entry = directory / "index.js"
    entry.write_text(entry.read_text().replace('from "../runtime/', 'from "./runtime/'))
    shutil.copyfile(PLATFORM / "runtime/LICENSE", directory / "LICENSE")
    shutil.copyfile(ROOT / "LICENSE", directory / "SKILL-LICENSE")
    if not (directory / "assets/icon.png").is_file():
        raise ValueError(f"Missing product artwork for {service}")

    # Keep the public discovery name and the guide's relative links. Only the
    # generated package contains a copy; contributors edit skills/<name>/.
    original = contained(ROOT / "skills", config["skill"])
    skill_dir = directory / "skills" / name
    shutil.copytree(original, skill_dir, ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
    shared = config.get("shared", [])
    for reference in shared:
        src = contained(ROOT / "skills/_shared", reference)
        dst = directory / "skills/_shared" / reference
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dst)
    if shared:
        pattern = re.compile(rf"https://github\.com/{REPO}/blob/(?:main|[a-f0-9]{{40}})/skills/_shared/"
                             r"([^\s)#\"'<>]+)")
        for doc in (directory / "skills").rglob("*.md"):
            body = doc.read_text()
            rewritten = pattern.sub(
                lambda match: os.path.relpath(directory / "skills/_shared" / match[1], doc.parent)
                if match[1] in shared else match[0],
                body,
            )
            if rewritten != body:
                doc.write_text(rewritten)
    guide = skill_dir / "SKILL.md"
    front, body = guide.read_text().removeprefix("---\n").split("\n---\n", 1)
    front, count = re.subn(r"(?m)^name: .+$", f"name: {name}", front)
    if count != 1:
        raise ValueError(f"Invalid canonical Skill name in {original}")
    # Canonical HTTP examples use an API token. The installed native tools use
    # the plugin credential and never need a token as a tool argument.
    env_keys = [key for entry in manifest.get("setup", {}).get("providers", []) for key in entry.get("envVars", [])]
    native = [f"# {manifest['name']} in OpenClaw", "", f"Install with `openclaw plugins install clawhub:{pkg['name']}`."]
    if env_keys:
        native.append("Configure the plugin credential or set " + ", ".join(f"`{key}`" for key in env_keys) + ".")
        front = re.sub(r"(?m)^compatibility: .+$", f"compatibility: Uses the installed {name} plugin credential.", front)
    tools = config.get("tools", {})
    for label, tool in tools.items():
        if tool not in manifest["contracts"]["tools"]:
            raise ValueError(f"Unregistered native tool: {tool}")
        native.append(f"- {label}: `{tool}`")
    example = config.get("example")
    if example:
        tool = tools[example["binding"]]
        native.append(f"\nExample: call `{tool}` with `{json.dumps(example['arguments'])}`.")
    native.extend(["", "The service reference below also covers the HTTP API and standalone Skill installation."])
    guide.write_text("---\n" + front + "\n---\n\n" + "\n".join(native) + "\n" + body)
    (directory / "README.md").write_text("\n".join(native[:-1]) + f"\n[Service guide](skills/{name}/SKILL.md)\n")
    return pkg


def content_digest(directory):
    digest = hashlib.sha256()
    for path in sorted(directory.rglob("*")):
        if path.is_file():
            digest.update(path.relative_to(directory).as_posix().encode() + b"\0")
            digest.update(bytes([bool(path.stat().st_mode & stat.S_IXUSR)]))
            digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()


def registry(path):
    for delay in (0, 2, 5):
        if delay:
            time.sleep(delay)
        try:
            with urlopen(REGISTRY + path, timeout=25) as response:
                return json.load(response)
        except HTTPError as error:
            if error.code == 404:
                return None
            if (error.code != 429 and not 500 <= error.code < 600) or delay == 5:
                raise
        except (URLError, TimeoutError):
            if delay == 5:
                raise


def wait_for_publication(encoded, version, timeout=1800):
    """Read the exact release receipt without minting another publish token."""
    path = f"{encoded}/versions/{quote(version, safe='')}/publication"
    deadline = time.monotonic() + timeout
    last_status = None
    while True:
        try:
            receipt = registry(path) or {}
            state = receipt.get("state", "absent")
            if state == "published":
                return
            if state not in {"pending", "absent"}:
                raise ValueError(f"ClawHub publication {state}: {receipt}")
            status = (state, receipt.get("stage"), receipt.get("attemptId"))
        except HTTPError as exc:
            if exc.code != 429 and not 500 <= exc.code < 600:
                raise
            status = (f"HTTP {exc.code}",)
        except (URLError, TimeoutError) as exc:
            status = (str(exc),)
        if status != last_status:
            print(f"ClawHub {path}: {status}", file=sys.stderr)
            last_status = status
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError(f"Timed out waiting for {path}: {status}")
        time.sleep(min(15, remaining))


def decide(latest, published_digest, digest, today):
    if digest == published_digest:
        return "current"
    # One stable release per calendar day per package. The daily reconciliation
    # picks up subsequent same-day changes. Semver 0.x releases sort first.
    if latest and tuple(map(int, latest.split("."))) >= tuple(map(int, today.split("."))):
        return "deferred"
    return "publish"


def plan(preview=False, changed=None, selected=None):
    today = datetime.now(ZoneInfo("Asia/Shanghai")).date()
    version = f"{today.year}.{today.month}.{today.day}"
    include = []
    available = services()
    if selected is not None and selected not in available:
        raise ValueError(f"Unknown OpenClaw service: {selected}")
    for service in [selected] if selected else available:
        if changed is not None:
            config = read_json(PLATFORM / service / "service.json")
            runtime_dir = "native-runtime" if config.get("runtime") == "native" else "runtime"
            inputs = [f"platforms/openclaw/{service}", f"platforms/openclaw/{runtime_dir}", "platforms/openclaw/runtime/LICENSE",
                      f"skills/{config['skill']}", f"platforms/openclaw/tests/{service}.mjs", "LICENSE",
                      *(f"skills/_shared/{item}" for item in config.get("shared", []))]
            if not any(path == item or path.startswith(item + "/") for path in changed for item in inputs):
                continue
        with tempfile.TemporaryDirectory() as temp:
            directory = Path(temp) / "package"
            pkg = stage(service, directory)
            digest = content_digest(directory)
        encoded = quote(pkg["name"], safe="")
        if preview:
            include.append({"service": service, "package": pkg["name"], "version": version, "digest": digest})
            continue
        prior = registry(encoded)
        latest = None if prior is None else prior["package"]["latestVersion"]
        previous = None
        if latest:
            release = registry(f"{encoded}/versions/{quote(latest, safe='')}")
            if release is None:
                raise ValueError(f"Published version metadata missing for {pkg['name']}@{latest}")
            verification = release["version"].get("verification") or {}
            if verification.get("sourceRepo") == REPO:
                # The public archive contains the fingerprint, independent of run
                # number, commit time and unrelated edits elsewhere in this repo.
                previous = public_record(encoded, latest, release["version"]["artifact"]["sha256"])
        action = decide(latest, previous, digest, version)
        if action == "publish":
            receipt = registry(f"{encoded}/versions/{version}/publication") or {}
            if receipt.get("state") in {"pending", "published"}:
                action = receipt["state"]
        print(f"{service}: {action}", file=sys.stderr)
        if action == "publish":
            include.append({"service": service, "package": pkg["name"], "version": version, "digest": digest})
    return include


def download(encoded, version, expected, file):
    receipt = registry(f"{encoded}/versions/{quote(version, safe='')}/artifact")
    if not receipt or receipt["artifact"]["sha256"] != expected:
        raise ValueError("Missing or conflicting ClawHub artifact receipt")
    with urlopen(receipt["artifact"]["downloadUrl"], timeout=60) as response:
        shutil.copyfileobj(response, file)
    file.seek(0)
    if hashlib.file_digest(file, "sha256").hexdigest() != expected:
        raise ValueError("ClawHub download does not match the published artifact digest")


def public_record(encoded, version, expected):
    with tempfile.TemporaryFile() as file:
        download(encoded, version, expected, file)
        file.seek(0)
        with tarfile.open(fileobj=file, mode="r:gz") as archive:
            try:
                record = json.load(archive.extractfile("package/openclaw-source.json"))
            except KeyError:
                # A previous publisher may already have used this repo without
                # our fingerprint format. Treat it as a migration baseline.
                return None
        return record["contentSha256"]


def build(service, version, output):
    if not re.fullmatch(r"\d{4}\.[1-9]\d?\.[1-9]\d?", version):
        raise ValueError("Expected a YYYY.M.D release version")
    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        directory = Path(temp) / "package"
        pkg = stage(service, directory)
        digest = content_digest(directory)
        save_json(directory / "openclaw-source.json", {"contentSha256": digest})
        pkg["version"] = version
        save_json(directory / "package.json", pkg)
        result = subprocess.check_output(["npm", "pack", "--ignore-scripts", "--json", "--pack-destination", str(output.resolve())], cwd=directory)
        archive = output / json.loads(result)[0]["filename"]
    return {"archive": str(archive), "sha256": hashlib.sha256(archive.read_bytes()).hexdigest(), "digest": digest}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    p = sub.add_parser("plan")
    p.add_argument("--preview", action="store_true")
    p.add_argument("--base", help="Git revision before the push or the PR merge base")
    p.add_argument("--service", help="Reconcile only this service")
    b = sub.add_parser("build")
    b.add_argument("service")
    b.add_argument("version")
    b.add_argument("output", type=Path)
    v = sub.add_parser("verify")
    v.add_argument("package")
    v.add_argument("version")
    v.add_argument("sha256")
    v.add_argument("commit")
    v.add_argument("path")
    v.add_argument("--wait", action="store_true", help="Wait for public availability before verifying the artifact")
    args = parser.parse_args()
    if args.command == "plan":
        changed = None
        if args.base and args.base != "0" * 40:
            names = subprocess.check_output(["git", "diff", "--no-renames", "--name-only", "-z", args.base, "HEAD"], cwd=ROOT)
            paths = set(os.fsdecode(names).split("\0"))
            infrastructure = {"platforms/openclaw/packages.py", ".github/workflows/openclaw.yml",
                              "platforms/openclaw/check_install.py", ".github/workflows/openclaw-service.yml"}
            if not paths.intersection(infrastructure):
                changed = paths
        value = plan(args.preview, changed, args.service)
    elif args.command == "build":
        value = build(args.service, args.version, args.output)
    else:
        encoded = quote(args.package, safe="")
        if args.wait:
            wait_for_publication(encoded, args.version)
        release = registry(f"{encoded}/versions/{quote(args.version, safe='')}")["version"]
        source = release["verification"]
        if (source["sourceRepo"], source["sourceCommit"], source["sourcePath"]) != (REPO, args.commit, args.path):
            raise ValueError("Unexpected public source attribution")
        value = {"contentSha256": public_record(encoded, args.version, args.sha256)}
    print(json.dumps(value, separators=(",", ":")))


if __name__ == "__main__":
    main()
