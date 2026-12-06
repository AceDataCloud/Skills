import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from platforms.kimi import package_suno


class KimiSunoTest(unittest.TestCase):
    def test_publisher_catalog_promotes_only_the_exact_tested_suno_package(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            zip_path = directory / "suno.zip"
            version = "2026.1206.123"
            package_suno.build(zip_path, version)
            content = zip_path.read_bytes()
            package_suno.build(zip_path, version)
            self.assertEqual(content, zip_path.read_bytes())
            with ZipFile(zip_path) as package:
                for name in ("SKILL.md", "README.md", "readme.zh-CN.md"):
                    self.assertEqual(package.read(f"references/suno-music/{name}"),
                                     (package_suno.SHARED / name).read_bytes())
                self.assertEqual([name for name in package.namelist() if name.startswith("skills/")],
                                 ["skills/suno-ace/SKILL.md"])
            catalog = directory / "marketplace.json"
            original = json.loads(package_suno.CATALOG.read_bytes())
            catalog.write_bytes(package_suno.dump(original))
            url = "https://example.com/releases/suno.zip"
            package_suno.update_catalog(zip_path, url, catalog)
            result = json.loads(catalog.read_bytes())
            self.assertEqual([e["id"] for e in original["plugins"]], [e["id"] for e in result["plugins"]])
            for before, after in zip(original["plugins"], result["plugins"]):
                if after["id"] == "suno-by-ace":
                    self.assertEqual((after["version"], after["source"], after["sha256sum"]),
                                     (version, url, hashlib.sha256(content).hexdigest()))
                    self.assertEqual(after["displayName"], "Suno")
                    self.assertIn("zh-CN", after["locale"])
                    self.assertNotIn("tier", after)
                else:
                    self.assertEqual(before, after)
