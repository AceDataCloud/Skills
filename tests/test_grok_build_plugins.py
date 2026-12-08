import importlib.util
import json
import re
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("grok_build_packages", ROOT / "platforms/grok-build/packages.py")
packages = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(packages)


class GrokBuildPlugins(unittest.TestCase):
    def test_catalog_and_individual_installations(self):
        entries = json.loads(packages.CATALOG.read_text())["plugins"]
        listed = {entry["source"] for entry in entries}
        discovered = {p.parent.parent.relative_to(ROOT).as_posix()
                      for p in (ROOT / "platforms/grok-build").glob("*/.cursor-plugin/plugin.json")}
        self.assertEqual(listed, discovered)
        self.assertEqual(len(listed), len(entries))
        with tempfile.TemporaryDirectory() as tmp:
            for release in packages.build_all(Path(tmp)):
                with self.subTest(plugin=release["name"]), zipfile.ZipFile(release["archive"]) as archive:
                    prefix = release["name"] + "/"
                    names = archive.namelist()
                    self.assertTrue(all(n.startswith(prefix) for n in names))
                    manifest = json.loads(archive.read(prefix + ".cursor-plugin/plugin.json"))
                    self.assertEqual(manifest["repository"], "https://github.com/AceDataCloud/Skills")
                    self.assertIn(prefix + manifest["logo"].removeprefix("./"), names)
                    self.assertRegex(manifest["version"], r"^\d+\.\d+\.\d+$")
                    config = json.loads(archive.read(prefix + manifest["mcpServers"].removeprefix("./")))
                    self.assertEqual(len(config["mcpServers"]), 1)
                    server, = config["mcpServers"].values()
                    self.assertRegex(server["url"], r"^https://[\w-]+\.mcp\.acedata\.cloud/mcp$")
                    self.assertEqual(server["headers"]["Authorization"], "Bearer ${ACEDATACLOUD_API_TOKEN}")
                    self.assertIn("ACEDATACLOUD_API_TOKEN", manifest["variables"]["required"])
                    skills = [n for n in names if n.startswith(prefix + "skills/") and n.endswith("/SKILL.md")]
                    self.assertEqual(len(skills), 1)
                    text = archive.read(skills[0]).decode()
                    canonical, = re.findall(r"https://github\.com/AceDataCloud/Skills/blob/main/(skills/[\w-]+/SKILL\.md)", text)
                    self.assertTrue((ROOT / canonical).is_file())
                    for guide in ("README.md", "readme/README_zh_Hans.md"):
                        doc = archive.read(prefix + guide).decode()
                        self.assertIn("/releases/download/" + release["tag"] + "/" + Path(release["archive"]).name, doc)
                        self.assertIn("~/.cursor/plugins/local/", doc)
                        self.assertIn("platform.acedata.cloud/console/applications", doc)
