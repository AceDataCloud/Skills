"""Exercise the actual npm-pack installer and native registrations in isolated state."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tarfile
import tempfile


def check(host, archive, previous=None):
    with tarfile.open(archive, "r:gz") as tar:
        package = json.load(tar.extractfile("package/package.json"))
        manifest = json.load(tar.extractfile("package/openclaw.plugin.json"))
        icon_hash = hashlib.sha256(tar.extractfile("package/assets/icon.png").read()).digest()
    with tempfile.TemporaryDirectory() as state:
        env = {**os.environ, "OPENCLAW_HOME": state + "/home", "OPENCLAW_STATE_DIR": state + "/state",
               "OPENCLAW_CONFIG_PATH": state + "/state/openclaw.json"}
        def run(*args):
            return subprocess.check_output(["node", host, *args], env=env, text=True, timeout=240)
        if previous:
            run("plugins", "install", f"npm-pack:{previous.resolve()}", "--force", "--accept-capabilities")
        run("plugins", "install", f"npm-pack:{archive.resolve()}", "--force", "--accept-capabilities")
        result = json.loads(run("plugins", "inspect", manifest["id"], "--runtime", "--json"))
        plugin = result["plugin"]
        root = Path(plugin["rootDir"])
        installed = json.loads((root / "package.json").read_text())
        if plugin["status"] != "loaded" or any(row["level"] == "error" for row in result["diagnostics"]):
            raise ValueError(f"{manifest['id']} failed to load")
        if (installed["name"], installed["version"]) != (package["name"], package["version"]):
            raise ValueError("Installed package identity differs from archive")
        if set(plugin["providerIds"]) != set(manifest.get("providers", [])):
            raise ValueError("Registered credential providers differ from the manifest")
        for key, expected in manifest["contracts"].items():
            field = "toolNames" if key == "tools" else key.removesuffix("s") + "Ids"
            if sorted(plugin[field]) != sorted(expected):
                raise ValueError(f"Runtime registration differs for {key}")
        entry = root / "skills" / manifest["id"] / "SKILL.md"
        if f"name: {manifest['id']}\n" not in entry.read_text():
            raise ValueError("Installed Skill could not be found under its discovery name")
        if hashlib.sha256((root / "assets/icon.png").read_bytes()).digest() != icon_hash:
            raise ValueError("Installed artwork differs from archive")
        service = Path(package["repository"]["directory"]).name
        subprocess.run(["node", Path(__file__).parent / "tests/readme-first-call.mjs", root], env=env, check=True, timeout=60)
        fixture = Path(__file__).parent / "tests" / f"{service}.mjs"
        if fixture.exists():
            subprocess.run(["node", fixture, root], env=env, check=True, timeout=60)
        print(f"Loaded {installed['name']}@{installed['version']}: {plugin['id']}, "
              f"{len(plugin['toolNames'])} tools, Skill and package icon verified.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("host", type=Path)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--previous", type=Path)
    args = parser.parse_args()
    check(args.host, args.archive, args.previous)
