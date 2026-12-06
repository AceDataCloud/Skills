"""Exercise marketplace install, integrity checking and upgrade in the official Kimi host."""

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from zipfile import ZipFile

PLUGIN = "suno-by-ace"
V010_DIGEST = "32b90b53241c3768fb7b39f273bc42268cc8f16336612351d595b3e6d3e0826d"
TOOLS = {
    "suno_list_models", "suno_list_actions", "suno_generate_music",
    "suno_generate_custom_music", "suno_get_task",
}


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def host(binary, home, feed):
    home.mkdir(exist_ok=True)
    env = {
        "HOME": str(home), "PATH": os.environ["PATH"], "KIMI_CODE_HOME": str(home / ".kimi"),
        "KIMI_CODE_PLUGIN_MARKETPLACE_URL": feed, "DO_NOT_TRACK": "1",
    }
    with subprocess.Popen(
        [str(binary), "web", "--json", "--no-open", "--port", "0"],
        cwd=home, env=env, stdout=subprocess.PIPE, text=True,
    ) as process:
        try:
            ready = json.loads(process.stdout.readline())
            def call(path, body=None):
                data = json.dumps(body).encode() if body is not None else None
                req = Request(ready["origin"] + "/api/v1/plugins" + path, data=data, headers={
                    "Authorization": "Bearer " + ready["token"], "Content-Type": "application/json",
                })
                try:
                    with urlopen(req, timeout=30) as response:
                        result = json.load(response)
                except HTTPError as error:
                    result = json.load(error)
                return result
            yield call
        finally:
            process.terminate()
            process.wait(timeout=15)


def check(binary, legacy, candidate):
    assert hashlib.sha256(legacy.read_bytes()).hexdigest() == V010_DIGEST, "Wrong legacy fixture"
    with ZipFile(candidate) as packed:
        manifest = json.loads(packed.read("kimi.plugin.json"))
        assert manifest["name"] == PLUGIN
    version = manifest["version"]
    digest = hashlib.sha256(candidate.read_bytes()).hexdigest()
    with tempfile.TemporaryDirectory() as tmp:
        workspace = Path(tmp)
        public = workspace / "www"
        public.mkdir()
        shutil.copyfile(legacy, public / "old.zip")
        shutil.copyfile(candidate, public / "new.zip")
        handler = partial(QuietHandler, directory=str(public))
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            url = f"http://127.0.0.1:{server.server_port}"
            feed = url + "/catalog.json"

            def offer(ver, filename, checksum):
                entry = {"id": PLUGIN, "displayName": "Suno", "version": ver,
                         "source": f"{url}/{filename}", "sha256sum": checksum}
                (public / "catalog.json").write_text(json.dumps({"version": "2", "plugins": [entry]}))
                return {"marketplace_id": PLUGIN, "expected_version": ver, "expected_sha256": checksum}

            try:
                wrong = offer(version, "new.zip", "0" * 64)
                with host(binary, workspace / "fresh", feed) as api:
                    failure = api("", wrong)
                    assert failure["code"] != 0 and "sha-256 mismatch" in failure["msg"].lower(), failure
                    assert api("")["data"]["plugins"] == []
                previous = offer("0.1.0", "old.zip", V010_DIGEST)
                with host(binary, workspace / "upgrade", feed) as api:
                    assert api("", previous)["data"]["version"] == "0.1.0"
                current = offer(version, "new.zip", digest)
                for scenario in ("fresh", "upgrade"):
                    with host(binary, workspace / scenario, feed) as api:
                        entry, = api("/marketplace")["data"]["entries"]
                        assert entry.get("update_available", False) == (scenario == "upgrade"), entry
                        preview = api("/preview", {**current, "locale": "zh-CN"})["data"]
                        assert preview["skills"][0]["display_name"] == "Suno 音乐创作", preview
                        assert api("", current)["data"]["version"] == version
                        info = api("/" + PLUGIN + "?locale=zh-CN")["data"]
                        assert (info["state"], info["origin"], info["skill_count"], info["command_count"],
                                info["mcp_server_count"], info["hook_count"]) == ("ok", "marketplace", 1, 3, 1, 0), info
                        assert not info["diagnostics"], info["diagnostics"]
                        assert len(api("")["data"]["plugins"]) == 1
                        root = Path(info["root"])
                        installed = json.loads((root / "kimi.plugin.json").read_text())["mcpServers"]["suno"]
                        assert set(installed["enabledTools"]) == TOOLS
                        assert installed["bearerTokenEnvVar"] == "ACEDATACLOUD_API_TOKEN"
                        assert info["mcp_servers"][0]["url"] == "https://suno.mcp.acedata.cloud/mcp"
                        assert {p.stem for p in (root / "commands").glob("*.md")} == {"check", "create", "status"}
                        assert (root / "references/suno-music/SKILL.md").is_file()
                        print(f"{scenario}: {PLUGIN} {version}, three commands, one Skill, one MCP, five allowed tools")
                print("The host rejected a ZIP with an incorrect SHA-256.")
            finally:
                server.shutdown()
                thread.join()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("kimi", "legacy_zip", "candidate_zip"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    check(args.kimi.resolve(), args.legacy_zip, args.candidate_zip)
