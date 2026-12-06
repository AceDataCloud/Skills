"""Build the native Suno ZIP and update its row in the publisher catalog."""

import argparse
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZIP_STORED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[2]
PLUGIN = ROOT / "platforms/kimi/suno"
SHARED = ROOT / "skills/suno-music"
CATALOG = ROOT / "platforms/kimi-code/marketplace.json"


def dump(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode()


def build(archive, version=None):
    manifest = json.loads((PLUGIN / "kimi.plugin.json").read_bytes())
    if version is not None:
        if not re.fullmatch(r"(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)", version):
            raise ValueError(f"Invalid release version: {version}")
        manifest["version"] = version
    files = {"kimi.plugin.json": dump(manifest)}
    for pattern in ("README.md", "LICENSE", "commands/*.md", "locales/*.json", "skills/*/SKILL.md"):
        for path in PLUGIN.glob(pattern):
            files[path.relative_to(PLUGIN).as_posix()] = path.read_bytes()
    for name in ("README.md", "readme.zh-CN.md", "SKILL.md"):
        files[f"references/suno-music/{name}"] = (SHARED / name).read_bytes()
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
    entry, = (e for e in catalog["plugins"] if e["id"] == manifest["name"])
    card = manifest["interface"]
    entry.update(
        displayName=card["displayName"], version=manifest["version"],
        description=manifest["description"], source=source,
        sha256sum=hashlib.sha256(archive.read_bytes()).hexdigest(),
        iconUrl=card["mcpOverrides"]["suno"]["iconUrl"], homepage=manifest["homepage"],
        locale={"defaultLocale": card["defaultLocale"], "zh-CN": {
            "displayName": chinese["displayName"], "shortDescription": chinese["shortDescription"],
            "cliDescription": chinese["shortDescription"], "longDescription": chinese["longDescription"],
        }},
    )
    catalog_path.write_bytes(dump(catalog))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    pack = commands.add_parser("build")
    pack.add_argument("archive", type=Path)
    pack.add_argument("--version")
    catalog = commands.add_parser("catalog")
    catalog.add_argument("archive", type=Path)
    catalog.add_argument("source")
    args = parser.parse_args()
    if args.action == "build":
        build(args.archive, args.version)
    else:
        update_catalog(args.archive, args.source)
