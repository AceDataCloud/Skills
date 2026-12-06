import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from platforms.kimi import packages


class KimiServicesTest(unittest.TestCase):
    def test_new_and_existing_catalog_entries_share_a_deterministic_release_path(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            catalog = root / "marketplace.json"
            original = json.loads(packages.CATALOG.read_bytes())
            catalog.write_bytes(packages.dump(original))
            expected = {p["id"] for p in original["plugins"]}
            for service, skill in packages.SKILLS.items():
                with self.subTest(service=service):
                    output = root / f"{service}.zip"
                    packages.build(service, output, "2026.1207.1")
                    data = output.read_bytes()
                    packages.build(service, output, "2026.1207.1")
                    self.assertEqual(data, output.read_bytes())
                    with ZipFile(output) as archive:
                        manifest = json.loads(archive.read("kimi.plugin.json"))
                        guide = archive.read(f"references/{skill}/SKILL.md")
                        self.assertEqual(guide, (packages.ROOT / "skills" / skill / "SKILL.md").read_bytes())
                        self.assertEqual(len([p for p in archive.namelist() if p.startswith("skills/")]), 1)
                        for filename in packages.SHARED_REFERENCES.get(service, []):
                            self.assertIn(f"references/_shared/{filename}", archive.namelist())
                        server, = manifest["mcpServers"].values()
                        if server["transport"] == "http":
                            self.assertEqual(server["bearerTokenEnvVar"], "ACEDATACLOUD_API_TOKEN")
                        else:
                            self.assertEqual(server["transport"], "stdio")
                            self.assertEqual(server["command"], "uvx")
                            self.assertTrue(any("==" in arg for arg in server["args"]))
                        if service == "face-transform":
                            self.assertNotIn("commands/status.md", archive.namelist())
                        if service == "grok-video":
                            self.assertNotIn("grok_chat_completions", server["enabledTools"])
                    expected.add(manifest["name"])
                    url = f"https://example.com/{service}.zip"
                    packages.update_catalog(output, url, catalog)
                    before = catalog.read_bytes()
                    packages.update_catalog(output, url, catalog)
                    self.assertEqual(before, catalog.read_bytes())
                    entry, = (e for e in json.loads(before)["plugins"] if e["id"] == manifest["name"])
                    self.assertEqual((entry["source"], entry["sha256sum"], entry["displayName"]),
                                     (url, hashlib.sha256(data).hexdigest(), manifest["interface"]["displayName"]))
            final = json.loads(catalog.read_bytes())["plugins"]
            self.assertCountEqual([p["id"] for p in final], expected)
            original_ids = [p["id"] for p in original["plugins"]]
            self.assertEqual([p["id"] for p in final[:len(original_ids)]], original_ids)
            managed = {json.loads((packages.ADAPTERS / service / "kimi.plugin.json").read_bytes())["name"]
                       for service in packages.SKILLS}
            self.assertEqual([p for p in original["plugins"] if p["id"] not in managed],
                             [p for p in final if p["id"] not in managed])
