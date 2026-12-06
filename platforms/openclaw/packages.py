"""Stage reproducible OpenClaw plugins from the repository's canonical skills."""
import argparse
from datetime import date, datetime, timedelta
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
    return sorted(p.parent.name for p in PLATFORM.glob("*/service.json") if read_json(p).get("publish", True))


def onboarding_readme(pkg, manifest, config, credential, english=True):
    label = manifest["name"]
    plugin_id = manifest["id"]
    tags = "utm_source=openclaw&utm_medium=referral&utm_campaign=evergreen"
    applications = f"https://platform.acedata.cloud/console/applications?{tags}"
    pricing = f"https://platform.acedata.cloud/services/{config['service_id']}?tab=pricing&{tags}"
    usage = f"https://platform.acedata.cloud/console/usages?{tags}"
    # These redacted screenshots show the Ace console common to all products.
    images = "https://raw.githubusercontent.com/AceDataCloud/SeedanceDify/ba8338fa035907677c2613c2087d75c9bdb41bc2/_assets/tutorial"
    skill = config["skill"]
    tool = config["tools"][config["example"]["binding"]]
    args = json.dumps(config["example"]["arguments"], ensure_ascii=False, indent=2)
    query = next((v for v in config["tools"].values() if v.endswith("_task_retrieve")), None)
    is_search = "webSearchProviders" in manifest["contracts"]
    language = "README.md" if english else "readme.zh-CN.md"
    guide = f"https://github.com/{REPO}/blob/main/skills/{skill}/{language}"
    choices = manifest.get("providerAuthChoices", [])
    login = f"openclaw onboard --auth-choice {choices[0]['choiceId']}" if choices else None
    install = f"openclaw plugins install clawhub:{pkg['name']}"
    inspect = f"openclaw plugins inspect {plugin_id} --runtime --json"

    if english:
        sections = [f"# {label} for OpenClaw", pkg["description"],
            f"[Get an Ace API key]({applications}) · [{label} access and pricing]({pricing}) · [中文服务指南]({guide.replace('/README.md', '/readme.zh-CN.md')})",
            "## Install", f"Run these commands on the machine hosting your OpenClaw Gateway. The inspection should show `{plugin_id}` loaded and its registered tools.",
            f"```sh\n{install}\n{inspect}\n```",
            "## Get your API key",
            f"1. Sign in to [Ace Data Cloud Applications]({applications}). Open **General Application**, or choose **Initialize General Application** if it is missing. A dedicated application key can also be used if it has {label} access.\n"
            "2. If the card has no key, choose **Create API Key**. Use the copy icon on the card, or **Manage Keys → Create** to make a separately named OpenClaw key. Set any desired expiration and usage limit.\n"
            f"3. Check [{label} access and pricing]({pricing}) and your balance. With **Allowed APIs** restrictions, allow the operations you intend to use, including task lookup for asynchronous work. Copy just the key value. A platform management token is for account administration.",
            f"![Copy an existing Ace key or open Manage Keys]({images}/get-api-key-en.png)\n\n![Create a separately named application key]({images}/create-api-key-en.png)",
            "## Configure OpenClaw"]
        if login:
            sections += [f"Run the onboarding command and paste the Ace key at its credential prompt.\n\n```sh\n{login}\n```"]
        sections += [f"Set `{credential}` in the Gateway process environment, or add this line to `~/.openclaw/.env` on the Gateway host as an alternative. Replace the placeholder locally, restart the Gateway and start a new chat. Keep the key out of agent messages.\n\n```dotenv\n{credential}=YOUR_ACE_API_KEY\n```",
            "## First request", f"In an OpenClaw chat, ask the agent to call `{tool}` once with the JSON below. This uses the API access and Credits of your Ace application. Enable optional tool `{tool}` in the existing `tools.allow` list" + (f" along with `{query}` for lookup." if query else "."),
            f"```json\n{args}\n```"]
        if query:
            sections += ["## Retrieve the result",f"Keep the returned `task_id`. If the call is pending, ask the agent to call `{query}` with the same ID. A timeout can also be recovered this way. When the tool returns a succeeded status, open the delivered file from `media_urls` or the returned asset data. For failed tasks, keep the error and task ID for support.",
                '```json\n{"task_id": "TASK_ID_FROM_THE_FIRST_CALL", "wait_seconds": 0}\n```']
        elif is_search:
            sections += ["## Read the result","Open the returned result links and check their titles and snippets. Google Search returns results in this call."]
        sections += [f"**Troubleshooting.** For HTTP 401, verify the copied key and the Gateway environment. For 403, check the application’s {label} access and Allowed APIs. Check limits and balance in the account. [Usage history and charges]({usage}) · [Full service guide]({guide})"]
    else:
        sections = [f"# {label} 的 OpenClaw 插件",f"[在 Ace 获取 API Key]({applications}) · [开通服务和价格]({pricing})",
            "## 安装",f"在运行 OpenClaw Gateway 的机器执行以下命令，确认 `{plugin_id}` 已加载。\n\n```sh\n{install}\n{inspect}\n```",
            "## 获取并配置密钥",f"登录 [Ace Data Cloud 应用控制台]({applications})，打开「通用应用」。首次使用时先点「初始化通用应用」。可以复制应用卡片上的 Key，或在「管理密钥 → 创建」里创建名为 OpenClaw 的独立 Key。卡片没有密钥时先点「创建 API Key」。核对 [{label} 服务权限、价格]({pricing}) 和余额。受限密钥需要允许本次操作和相应任务查询 API。",
            f"![复制密钥或打开管理密钥]({images}/get-api-key-en.png)"]
        if login:
            sections.append(f"在命令的凭据提示框粘贴 Key 原值：\n\n```sh\n{login}\n```")
        sections += [f"也可在 Gateway 所在机器的 `~/.openclaw/.env` 设置 `{credential}=YOUR_ACE_API_KEY`。本地替换占位符后重启 Gateway 并新开会话。API Key 只放在凭据配置中。",
            "## 第一次调用",f"在 OpenClaw 对话中要求助手用下面的参数调用 `{tool}` 一次。该请求使用当前应用的额度。在现有 `tools.allow` 列表中放行这个可选工具" + (f"及查询工具 `{query}`。" if query else "。"),
            f"```json\n{args}\n```"]
        if query: sections.append(f"保存返回的 `task_id`。如仍在处理或超时，使用 `{query}` 查询原任务，例如 `{{\"task_id\":\"原任务 ID\",\"wait_seconds\":0}}`。成功后打开输出的媒体链接。")
        elif is_search: sections.append("在返回的搜索结果中查看标题、摘要和目标链接。")
        sections.append(f"遇到 401 时核对密钥，遇到 403 时检查服务权限与 Allowed APIs。[用量与账单]({usage}) · [完整服务指南]({guide})")
    if english and query:
        sections.append("**Agent prompt.** " + f"“Use `{tool}` with the example above, submit once, then use `{query}` to retrieve the same task and return the finished file.”")
    if config["skill"] == "midjourney-image":
        sections.insert(2, ("This package requires an application with existing Midjourney access. Check entitlement before the first request."
                            if english else "使用前请确认应用已有 Midjourney 权限。"))
    if config.get("usage") and english: sections.extend(["## Native OpenClaw settings", *config["usage"]])
    if english: sections.append("[简体中文 OpenClaw 配置与调用](#中文配置与调用)")
    return "\n\n".join(sections) + "\n"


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
    credential = env_keys[0] if env_keys else definition["envVar"]
    readme = onboarding_readme(pkg, manifest, config, credential)
    chinese = onboarding_readme(pkg, manifest, config, credential, english=False)
    (directory / "README.md").write_text(readme + "\n## 中文配置与调用\n\n" + chinese)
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


def wait_for_publication(encoded, version, timeout=90 * 60):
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


def release_version(latest, today):
    if latest and re.fullmatch(r"\d{4}\.\d{1,2}\.\d{1,2}", latest):
        today = max(today, date(*map(int, latest.split("."))) + timedelta(days=1))
    return f"{today.year}.{today.month}.{today.day}"


def plan(preview=False, changed=None, selected=None):
    today = datetime.now(ZoneInfo("Asia/Shanghai")).date()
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
            include.append({"service": service, "package": pkg["name"], "version": release_version(None, today), "digest": digest})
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
        version = release_version(latest, today)
        action = "current" if previous == digest else "publish"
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
                              "platforms/openclaw/check_install.py", "platforms/openclaw/tests/readme-first-call.mjs",
                              ".github/workflows/openclaw-service.yml"}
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
