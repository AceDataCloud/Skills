"""Build reproducible, independently installable Grok Build plugin ZIPs."""
import argparse
import hashlib
import json
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT / ".cursor-plugin/marketplace.json"


def build_all(output):
    output.mkdir(parents=True, exist_ok=True)
    releases = []
    for entry in json.loads(CATALOG.read_text())["plugins"]:
        plugin = ROOT / entry["source"]
        manifest = json.loads((plugin / ".cursor-plugin/plugin.json").read_text())
        slug, version = manifest["name"], manifest["version"]
        if slug != entry["name"] or plugin.resolve() != Path(__file__).parent.resolve() / slug:
            raise ValueError(f"Unexpected plugin identity: {slug}")
        archive = output / f"{slug}-{version}.zip"
        with zipfile.ZipFile(archive, "w") as bundle:
            for member in sorted(plugin.rglob("*")):
                if member.is_symlink():
                    raise ValueError(f"Plugin must be self-contained: {member}")
                if member.is_file():
                    info = zipfile.ZipInfo(f"{slug}/{member.relative_to(plugin).as_posix()}")
                    info.create_system = 3
                    info.external_attr = 0o100644 << 16
                    bundle.writestr(info, member.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
        releases.append({"name": slug, "tag": f"grok-build-{slug}-v{version}", "directory": entry["source"],
                         "archive": str(archive), "digest": "sha256:" + hashlib.sha256(archive.read_bytes()).hexdigest()})
    return releases


def gh(*args):
    return subprocess.check_output(["gh", *args], text=True).strip()


def publish(releases, repository, revision):
    for release in releases:
        tag, archive = release["tag"], Path(release["archive"])
        # A ref lookup distinguishes a missing tag from failed authentication or an unavailable repository.
        remote = subprocess.check_output(["git", "ls-remote", "--tags", "origin", f"refs/tags/{tag}"], text=True)
        if not remote:
            gh("release", "create", tag, str(archive), "--repo", repository, "--target", revision,
               "--latest=false", "--title", f"{release['name']} for Grok Build {tag.rsplit('-v', 1)[1]}",
               "--notes", f"Extract the ZIP into ~/.cursor/plugins/local/. [Source](https://github.com/{repository}/tree/{revision}/{release['directory']}).")
        record = json.loads(gh("api", f"repos/{repository}/releases/tags/{tag}"))
        digests = [asset.get("digest") for asset in record["assets"] if asset["name"] == archive.name]
        if record["draft"] or record["prerelease"] or digests != [release["digest"]]:
            raise ValueError(f"{tag} does not match the plugin. Bump its manifest version after editing shipped files.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--publish", nargs=2, metavar=("REPOSITORY", "REVISION"))
    args = parser.parse_args()
    results = build_all(args.output)
    if args.publish:
        publish(results, *args.publish)
    print(json.dumps(results, indent=2))
