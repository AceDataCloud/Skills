"""Build native Kimi plugins from their adapters and canonical service guides."""

import argparse
import hashlib
import json
import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from zipfile import ZIP_STORED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[2]
ADAPTERS = ROOT / "platforms/kimi"
CATALOG = ROOT / "platforms/kimi-code/marketplace.json"
SKILLS = {
    "ace-music": "ace-music",
    "google-search": "google-search",
    "gpt-image": "gpt-image-2-5",
    "happyhorse": "happyhorse-video",
    "nano-banana": "nano-banana-image",
    "seedance": "seedance-video",
    "seedream": "seedream-image",
    "veo": "veo-video",
    "wan": "wan-video",
    "face-transform": "face-transform", "fish-audio": "fish-audio", "flux": "flux-image",
    "grok-video": "grok-video", "kling": "kling-video", "midjourney": "midjourney-image",
    "minimax": "minimax-video", "qwen-image": "qwen-image", "suno": "suno-music",
}
# These canonical guides use relative links to the shared reference directory.
SHARED_REFERENCES = {
    service: ("authentication.md", "async-tasks.md", "mcp-servers.md")
    for service in ("grok-video", "minimax")
}


def dump(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode()


def build(service, archive, version=None):
    adapter = ADAPTERS / service
    skill = SKILLS[service]
    manifest = json.loads((adapter / "kimi.plugin.json").read_bytes())
    if version is not None:
        if not re.fullmatch(r"(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)", version):
            raise ValueError(f"Invalid release version: {version}")
        manifest["version"] = version
    files = {"kimi.plugin.json": dump(manifest)}
    for pattern in ("README.md", "commands/*.md", "locales/*.json", "skills/*/SKILL.md"):
        for path in adapter.glob(pattern):
            files[path.relative_to(adapter).as_posix()] = path.read_bytes()
    license_path = adapter / "LICENSE"
    files["LICENSE"] = (license_path if license_path.exists() else ROOT / "LICENSE").read_bytes()
    for path in sorted((ROOT / "skills" / skill).glob("*.md")):
        files[f"references/{skill}/{path.name}"] = path.read_bytes()
    for name in SHARED_REFERENCES.get(service, ()):
        content = (ROOT / "skills/_shared" / name).read_bytes()
        files[f"references/_shared/{name}"] = content.replace(
            b"](../../README.md#", b"](https://github.com/AceDataCloud/Skills/blob/main/README.md#"
        )
    files["references/LICENSE"] = (ROOT / "LICENSE").read_bytes()
    archive.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(archive, "w") as out:
        for name, content in sorted(files.items()):
            info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            out.writestr(info, content, compress_type=ZIP_STORED)


def update_catalog(archive, source, catalog_path=CATALOG):
    with ZipFile(archive) as packed:
        manifest = json.loads(packed.read("kimi.plugin.json"))
        chinese = json.loads(packed.read("locales/zh-CN.json"))
    catalog = json.loads(catalog_path.read_bytes())
    entries = catalog["plugins"]
    entry = next((item for item in entries if item["id"] == manifest["name"]), None)
    if entry is None:
        entry = {"id": manifest["name"]}
        entries.append(entry)
    card = manifest["interface"]
    server, = manifest["mcpServers"]
    entry.update(
        displayName=card["displayName"], version=manifest["version"],
        description=manifest["description"], source=source,
        sha256sum=hashlib.sha256(archive.read_bytes()).hexdigest(),
        iconUrl=card["mcpOverrides"][server]["iconUrl"], homepage=manifest["homepage"],
        locale={"defaultLocale": card["defaultLocale"], "zh-CN": {
            "displayName": chinese["displayName"], "shortDescription": chinese["shortDescription"],
            "cliDescription": chinese["shortDescription"],
            "longDescription": chinese.get("longDescription", chinese["shortDescription"]),
        }},
    )
    catalog_path.write_bytes(dump(catalog))


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def plan():
    if git("rev-parse", "--is-shallow-repository") == "true":
        raise ValueError("Release versions require full Git history; use fetch-depth: 0.")
    listings = {p["id"]: p for p in json.loads(CATALOG.read_bytes())["plugins"]}
    pending = []
    for service, skill in SKILLS.items():
        inputs = [f"platforms/kimi/{service}", f"skills/{skill}", "platforms/kimi/*.py",
                  ".github/workflows/kimi.yml", "LICENSE"]
        inputs += [f"skills/_shared/{name}" for name in SHARED_REFERENCES.get(service, ())]
        revision = git("rev-list", "-1", "--first-parent", "HEAD", "--", *inputs)
        timestamp = int(git("show", "-s", "--format=%ct", revision))
        date = datetime.fromtimestamp(timestamp, timezone.utc)
        height = git("rev-list", "--count", "--first-parent", revision)
        version = f"{date.year}.{date.month}{date.day:02d}.{height}"
        tag = f"kimi-{service}-v{version}"
        url = f"https://github.com/AceDataCloud/Skills/releases/download/{tag}/{service}.zip"
        manifest = json.loads((ADAPTERS / service / "kimi.plugin.json").read_bytes())
        current = listings.get(manifest["name"], {})
        if (version, url) != (current.get("version"), current.get("source")):
            pending.append(dict(service=service, revision=revision, version=version, tag=tag, url=url))
    return pending


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    pack = commands.add_parser("build")
    pack.add_argument("service", choices=SKILLS)
    pack.add_argument("archive", type=Path)
    pack.add_argument("--version")
    commands.add_parser("plan")
    args = parser.parse_args()
    if args.action == "build":
        build(args.service, args.archive, args.version)
    else:
        print(dump(plan()).decode(), end="")
