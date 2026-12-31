from hashlib import sha256
import importlib.util
import json
from pathlib import Path
import re
import tempfile
import unittest
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("clawhub_catalog", ROOT / "scripts/build_clawhub_catalog.py")
builder = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(builder)
CATALOG = json.loads((ROOT / "clawhub/catalog.json").read_text())


class NativeCatalogTests(unittest.TestCase):
    def test_unlisted_sources_are_not_featured(self):
        marketplace = json.loads((ROOT / ".claude-plugin/marketplace.json").read_text())
        entries = {skill for plugin in marketplace["plugins"] for skill in plugin.get("skills", [])}
        readme = (ROOT / "README.md").read_text()
        for alias in ("sora-video", "luma-video", "producer-music", "tripo-3d", "hailuo-video"):
            self.assertNotIn(f"./skills/{alias}", entries)
            self.assertNotIn(f"skills/{alias}/", readme)
            self.assertTrue((ROOT / "skills" / alias / "SKILL.md").exists())
        self.assertIn("./skills/suno-music", entries)

    def test_independent_services_have_unique_existing_source(self):
        services = CATALOG["services"]
        self.assertEqual({s["id"] for s in services}, {"ace-music", "suno", "seedance", "happyhorse", "gpt-image", "nano-banana", "veo", "wan"})
        self.assertEqual(len({s["source"] for s in services}), len(services))
        self.assertEqual(len({s["slug"] for s in services}), len(services))
        for service in services:
            self.assertTrue((ROOT / service["source"] / "SKILL.md").is_file())
            self.assertTrue(service["display_name"].endswith(" by Ace Data Cloud"))
            self.assertEqual(service["categories"], ["creative"])
            self.assertLessEqual(len(service["topics"]), 5)
            self.assertNotIn("official", service["topics"])

    def test_bundles_work_standalone_with_native_key_and_original_api(self):
        with tempfile.TemporaryDirectory() as temp:
            for service in CATALOG["services"]:
                original = (ROOT / service["source"] / "SKILL.md").read_bytes()
                result = builder.build(ROOT, service, Path(temp))
                target = Path(result["bundle"])
                text = (target / "SKILL.md").read_text()
                self.assertIn("primaryEnv", text)
                self.assertIn('"env": ["ACEDATACLOUD_API_TOKEN"]', text)
                self.assertIn('"bins": ["curl"]', text)
                self.assertIn('"apiKey": "YOUR_ACE_SERVICE_API_KEY"', text)
                self.assertIn('"' + result["source_name"] + '": {', text)
                self.assertIn("openclaw skills install @acedatacloud/" + service["slug"], text)
                self.assertNotIn("(../", text)
                self.assertNotIn("Continue until\n> `response.data[].video_url` appears", text)
                self.assertIn("same ID", text)
                image = target / "assets/suno-clawhub-20261017.jpg"
                self.assertEqual(image.read_bytes(), (ROOT / "clawhub/assets" / image.name).read_bytes())
                self.assertIn("assets/suno-clawhub-20261017.jpg", result["bundle_files"])
                self.assertIn("sandbox", text)
                self.assertIn("not an official integration", text)
                self.assertEqual((ROOT / service["source"] / "SKILL.md").read_bytes(), original)
                # Canonical curl examples, methods and billing-sensitive payloads remain exact.
                source_blocks = re.findall(r"```(?:bash|json)\n(.*?)```", original.decode(), re.S)
                for block in source_blocks:
                    self.assertIn(block, text)
                for lang in ("README.md", "README.zh-CN.md"):
                    readme = (target / lang).read_text()
                    self.assertIn("get-api-key-en.png", readme)
                    self.assertNotIn("create-api-key-en.png", readme)
                    self.assertIn("/documents/platform-credential-create", readme)
                    first_run = readme.split("## 2.", 1)[1].split("## 3.", 1)[0]
                    self.assertNotIn("Manage Keys → Create", first_run)
                    self.assertIn("Manage Keys → Create", readme)
                    self.assertLess(readme.index("## 4."), readme.index("Manage Keys → Create"))
                    self.assertIn("platform-", readme)
                    self.assertIn("General application", readme)
                    self.assertIn("429", readme)
                    self.assertIn("(assets/suno-clawhub-20261017.jpg)", readme)
                self.assertIn(service["expected_zh"], (target / "README.zh-CN.md").read_text())
                self.assertNotIn(service["expected"], (target / "README.zh-CN.md").read_text())
                self.assertIn("gpt-image-2.5-flare", text) if service["id"] == "gpt-image" else None

    def test_veo_and_wan_bundles_use_provenanced_art_and_original_task_lookup(self):
        artwork_root = ROOT / "clawhub/product-art"
        approved = json.loads((artwork_root / "source.json").read_text())
        self.assertEqual(set(approved), {"veo", "wan"})
        with tempfile.TemporaryDirectory() as temp:
            for service in CATALOG["services"]:
                slug = service["id"]
                target = Path(builder.build(ROOT, service, Path(temp))["bundle"])
                icon = target / "assets/product-icon.png"
                if slug not in approved:
                    self.assertFalse(icon.exists())
                    continue
                self.assertEqual(service["routes"], [f"/{slug}/videos", f"/{slug}/tasks"])
                self.assertEqual(sha256(icon.read_bytes()).hexdigest(), approved[slug]["sha256"])
                self.assertEqual((target / "assets/product-icon-license.txt").read_bytes(),
                                 (artwork_root / "OPENCLAW-PROVIDER-LICENSE.txt").read_bytes())
                self.assertEqual(json.loads((target / "assets/product-icon-source.json").read_text()), approved[slug])
                for name in ("SKILL.md", "README.md", "README.zh-CN.md"):
                    self.assertIn("(assets/product-icon.png)", (target / name).read_text())
                examples = (ROOT / service["source"] / "SKILL.md").read_text()
                if slug == "veo":
                    self.assertIn("OpenAPI request/response example, not a call run", examples)
                    self.assertIn("set `async:true`", examples)
                    self.assertIn('`id` equal to that original task ID', examples)
                    self.assertIn("`response.data[].video_url`", examples)
                else:
                    self.assertIn('"async": true', examples)
                    self.assertIn('{"action":"retrieve","id":"<task_id from above>"}', examples)
                self.assertIn("same ID", examples)
                self.assertNotIn('"callback_url": "https://api.acedata.cloud/health"', examples)

    def test_links_match_current_backend_contract_without_new_source(self):
        for path in ("/", "/console/applications", "/models"):
            tags = parse_qs(urlparse(builder.link(path)).query)
            self.assertEqual(set(tags), {"utm_source", "utm_medium", "utm_campaign"})
            self.assertEqual(tags["utm_source"], ["agent_skill"])
            self.assertEqual(tags["utm_medium"], ["referral"])
            self.assertEqual(tags["utm_campaign"], ["evergreen"])
            for values in tags.values():
                self.assertRegex(values[0], r"^[a-z0-9][a-z0-9_.-]{0,95}$")

    def test_build_does_not_overwrite_reviewed_output(self):
        with tempfile.TemporaryDirectory() as temp:
            builder.build(ROOT, CATALOG["services"][0], Path(temp))
            with self.assertRaises(FileExistsError):
                builder.build(ROOT, CATALOG["services"][0], Path(temp))


if __name__ == "__main__":
    unittest.main()
