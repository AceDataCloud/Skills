"""Preview and install every candidate from a marketplace in the official Kimi host."""

import argparse
import json
import shutil
import tempfile
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from check_suno_install import QuietHandler, check as check_suno_upgrade, host
from packages import ADAPTERS, SKILLS, update_catalog


def check_all(kimi, packages, legacy):
    releases = json.loads((packages / "plan.json").read_bytes())
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        public = root / "www"
        public.mkdir()
        catalog = public / "marketplace.json"
        catalog.write_text('{"version":"2","plugins":[]}')
        handler = partial(QuietHandler, directory=str(public))
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            url = f"http://127.0.0.1:{server.server_port}"
            for row in releases:
                name = row["service"] + ".zip"
                shutil.copyfile(packages / name, public / name)
                update_catalog(public / name, f"{url}/{name}", catalog)
            entries = json.loads(catalog.read_bytes())["plugins"]
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                with host(kimi, root / "user", url + "/marketplace.json") as api:
                    for row, listing in zip(releases, entries):
                        service = row["service"]
                        source = ADAPTERS / service
                        manifest = json.loads((source / "kimi.plugin.json").read_bytes())
                        plugin = manifest["name"]
                        assert listing["id"] == plugin and listing["version"] == row["version"]
                        server_id, = manifest["mcpServers"]
                        skill, = (source / "skills").iterdir()
                        commands = {p.name for p in (source / "commands").glob("*.md")}
                        request = dict(marketplace_id=plugin, expected_version=row["version"],
                                       expected_sha256=listing["sha256sum"])
                        preview = api("/preview", {**request, "locale": "zh-CN"})["data"]
                        translated = json.loads((source / "locales/zh-CN.json").read_bytes())
                        assert preview["skills"][0]["display_name"] == translated["skillOverrides"][skill.name]["displayName"]
                        assert api("", request)["data"]["version"] == row["version"]
                        info = api("/" + plugin)["data"]
                        assert info["state"] == "ok" and info["origin"] == "marketplace" and not info["diagnostics"], info
                        assert (info["skill_count"], info["mcp_server_count"], info["command_count"], info["hook_count"]) == (1, 1, len(commands), 0)
                        declared = manifest["mcpServers"][server_id]
                        wire, = info["mcp_servers"]
                        assert wire["transport"] == declared["transport"], wire
                        if declared["transport"] == "http":
                            assert wire["url"] == declared["url"]
                        else:
                            assert (wire["command"], wire["args"]) == (declared["command"], declared["args"])
                        installed = Path(info["root"])
                        config = json.loads((installed / "kimi.plugin.json").read_bytes())
                        assert config["mcpServers"] == manifest["mcpServers"]
                        assert {p.name for p in (installed / "commands").glob("*.md")} == commands
                        assert (installed / "references" / SKILLS[service] / "SKILL.md").is_file()
                        print(f"{service}: {row['version']} installed, {len(commands)} commands, {len(manifest['mcpServers'][server_id]['enabledTools'])} allowed tools")
                    assert len(api("")["data"]["plugins"]) == len(releases)
            finally:
                server.shutdown()
                thread.join()
    if any(row["service"] == "suno" for row in releases):
        check_suno_upgrade(kimi, legacy, packages / "suno.zip")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("kimi", "packages", "legacy_suno_zip"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    check_all(args.kimi.resolve(), args.packages, args.legacy_suno_zip)
