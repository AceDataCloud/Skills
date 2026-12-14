import importlib.util
import io
import json
from pathlib import Path
import shutil
import tarfile
import tempfile
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("openclaw_packages", ROOT / "platforms/openclaw/packages.py")
packages = importlib.util.module_from_spec(spec)
spec.loader.exec_module(packages)


class OpenClawPackagesTest(unittest.TestCase):
    def test_selection_uses_each_service_inputs(self):
        with tempfile.TemporaryDirectory() as scratch:
            root = Path(scratch)
            for component in ("runtime", "suno"):
                shutil.copytree(ROOT / "platforms/openclaw" / component, root / "platforms/openclaw" / component)
            shutil.copytree(ROOT / "skills/suno-music", root / "skills/suno-music")
            shutil.copytree(ROOT / "skills/_shared", root / "skills/_shared")
            shutil.copy(ROOT / "LICENSE", root / "LICENSE")
            platform = root / "platforms/openclaw"
            # Model onboarding another product, without adding a production listing.
            shutil.copytree(platform / "suno", platform / "fixture")
            other = platform / "fixture/service.json"
            data = json.loads(other.read_text())
            data.update(skill="another-skill", shared=[])
            other.write_text(json.dumps(data))
            shutil.copytree(root / "skills/suno-music", root / "skills/another-skill")
            with patch.object(packages, "ROOT", root), patch.object(packages, "PLATFORM", platform):
                def match(*paths):
                    return [row["service"] for row in packages.plan(True, paths)]
                self.assertEqual(match("skills/suno-music/README.md"), ["suno"])
                self.assertEqual(match("platforms/openclaw/suno/parameters.js"), ["suno"])
                self.assertEqual(match("skills/_shared/mcp-servers.md"), ["suno"])
                self.assertEqual(match("skills/another-skill/SKILL.md"), ["fixture"])
                self.assertEqual(match("platforms/openclaw/runtime/client.js"), ["fixture", "suno"])
                self.assertEqual(match("skills/onepage-pdf/SKILL.md"), [])
                first = packages.plan(True, ["skills/suno-music"])[0]["digest"]
                file = root / "skills/suno-music/README.md"
                file.write_text(file.read_text() + "\nA revised example.\n")
                self.assertNotEqual(packages.plan(True, ["skills/suno-music"])[0]["digest"], first)

    def test_packaged_canonical_references_and_identity(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp) / "package"
            pkg = packages.stage("suno", directory)
            guide = directory / "skills/ace-suno/SKILL.md"
            self.assertIn("name: ace-suno\n", guide.read_text())
            self.assertIn("ace_service_suno_generate_audios", guide.read_text())
            self.assertIn("../_shared/mcp-servers.md", guide.read_text())
            for ref in ["README.md", "readme.zh-CN.md", "../_shared/mcp-servers.md"]:
                self.assertTrue((guide.parent / ref).is_file(), ref)
            self.assertEqual(pkg["name"], "@acedatacloud/suno-openclaw")
            self.assertEqual(sorted(directory.rglob("SKILL.md")), [guide])
            self.assertEqual(list((ROOT / "platforms/openclaw").rglob("SKILL.md")), [])

    def test_live_recheck_reads_only_the_selected_service_and_skips_an_existing_submission(self):
        with patch.object(packages, "registry", side_effect=[
            None, {"state": "pending", "stage": "checks"},
        ]) as read:
            self.assertEqual(packages.plan(selected="suno"), [])
        routes = [call.args[0] for call in read.call_args_list]
        self.assertEqual(len(routes), 2)
        self.assertTrue(all(path.startswith("%40acedatacloud%2Fsuno-openclaw") for path in routes))
        self.assertTrue(routes[-1].endswith("/publication"))

    def test_release_decisions(self):
        from datetime import date
        today = date(2026, 12, 6)
        self.assertEqual(packages.release_version("0.1.6", today), "2026.12.6")
        self.assertEqual(packages.release_version("2026.12.6", today), "2026.12.7")
        self.assertEqual(packages.release_version("2026.12.31", today), "2027.1.1")

    def test_focus_and_marketplace_quickstarts(self):
        expected = {"suno", "acemusic", "fish-audio", "gpt-image", "nano-banana", "midjourney",
                    "seedream", "qwen-image", "google-search", "happyhorse", "seedance", "wan", "kling", "minimax",
                    "flux", "veo", "grok"}
        self.assertEqual(set(packages.services()), expected)
        for service in expected:
            with self.subTest(service=service), tempfile.TemporaryDirectory() as temp:
                target = Path(temp) / "package"
                pkg = packages.stage(service, target)
                readme = (target / "README.md").read_text()
                self.assertIn("clawhub:" + pkg["name"], readme)
                self.assertIn("https://platform.acedata.cloud/console/applications?utm_source=openclaw", readme)
                self.assertIn("utm_medium=referral&utm_campaign=evergreen", readme)
                self.assertIn("openclaw plugins inspect ", readme)
                self.assertIn("tools.allow", readme)
                self.assertIn("## 中文配置与调用", readme)
                example = json.loads(readme.split("```json\n", 1)[1].split("\n```", 1)[0])
                self.assertNotIn("<existing-task-id>", json.dumps(example))
                self.assertNotIn("YOUR_ACE_API_KEY", json.dumps(example))

    def test_nano_banana_native_schemas_preserve_public_models_and_extended_ratios(self):
        contract = json.loads((ROOT / "platforms/openclaw/nano-banana/contract.json").read_text())
        models = ["nano-banana", "nano-banana-2-lite", "nano-banana-2", "nano-banana-2.1",
                  "nano-banana-3", "nano-banana-pro", "nano-banana:official",
                  "nano-banana-2-lite:official", "nano-banana-2:official", "nano-banana-pro:official"]
        ratios = ["auto", "1:1", "3:2", "2:3", "16:9", "9:16", "4:3", "3:4",
                  "21:9", "5:4", "4:5", "1:4", "4:1", "1:8", "8:1"]
        for name in ("nano_banana_generate_image", "nano_banana_edit_image"):
            with self.subTest(tool=name):
                endpoint = contract["endpoints"][name]
                self.assertEqual(endpoint["path"], "/nano-banana/images")
                self.assertEqual(endpoint["schema"]["required"], ["action", "prompt"])
                inputs = {item["name"]: item["schema"] for item in endpoint["tool"]["input"]}
                for properties in (endpoint["schema"]["properties"], endpoint["properties"], inputs):
                    self.assertEqual(properties["model"]["enum"], models)
                    self.assertEqual(properties["aspect_ratio"]["enum"], ratios)
                    self.assertEqual(properties["resolution"]["enum"], ["1K", "2K", "4K", "8K"])
                    self.assertEqual(properties["background"]["enum"], ["auto", "opaque", "transparent"])
                    self.assertEqual(properties["layers"]["type"], "boolean")
                    self.assertIs(properties["layers"]["default"], False)
                    self.assertIn("count=1", properties["layers"]["description"])
                    self.assertIn("z_index", properties["layers"]["description"])
                self.assertEqual(endpoint["defaults"]["model"], "nano-banana-2-lite")
        edit = contract["endpoints"]["nano_banana_edit_image"]
        self.assertNotIn("aspect_ratio", edit["defaults"])
        framing = next(item["schema"]["description"] for item in edit["tool"]["input"] if item["name"] == "aspect_ratio")
        self.assertIn("For all Nano Banana models", framing)
        self.assertIn("input image as the framing reference", framing)
        self.assertIn("not guaranteed final pixel dimensions", framing)
        self.assertNotIn("closest supported ratio", framing)
        self.assertEqual(contract["taskPath"], "/nano-banana/tasks")

    def test_gpt_image_contract_excludes_retired_models_and_keeps_public_aliases(self):
        contract = json.loads((ROOT / "platforms/openclaw/gpt-image/contract.json").read_text())
        retired = {"dall-e-2", "dall-e-3", "gpt-image-1", "gpt-image-1.5"}
        for name in ("gpt_image_generate_image", "gpt_image_edit_image"):
            endpoint = contract["endpoints"][name]
            inputs = {item["name"]: item["schema"] for item in endpoint["tool"]["input"]}
            for properties in (endpoint["schema"]["properties"], endpoint["properties"], inputs):
                models = properties["model"]["enum"]
                self.assertEqual(len(models), 20)
                self.assertFalse(retired.intersection(models))
                for model in ("gpt-image-2", "gpt-image-2:reverse", "gpt-image-2:official",
                              "gpt-image-2.6-flare:official", "nano-banana-2.1"):
                    self.assertIn(model, models)

    def test_public_artifact_endpoint_returns_metadata_before_tarball(self):
        metadata = {"artifact": {"sha256": "", "downloadUrl": "https://example.org/package.tgz"}}
        content = io.BytesIO()
        with tarfile.open(fileobj=content, mode="w:gz") as archive:
            raw = b'{"contentSha256":"fingerprint"}'
            info = tarfile.TarInfo("package/openclaw-source.json")
            info.size = len(raw)
            archive.addfile(info, io.BytesIO(raw))
        raw_archive = content.getvalue()
        digest = packages.hashlib.sha256(raw_archive).hexdigest()
        metadata["artifact"]["sha256"] = digest
        with patch.object(packages, "registry", return_value=metadata), patch.object(packages, "urlopen", return_value=io.BytesIO(raw_archive)) as fetch:
            self.assertEqual(packages.public_record("encoded", "2026.12.6", digest), "fingerprint")
            fetch.assert_called_once_with(metadata["artifact"]["downloadUrl"], timeout=60)

    def test_wait_reads_the_same_version_until_it_is_public(self):
        replies = [None, {"state": "pending", "stage": "checks"}, {"state": "published"}]
        with patch.object(packages, "registry", side_effect=replies) as read, patch.object(packages.time, "sleep"):
            packages.wait_for_publication("scoped-name", "2026.12.6")
        self.assertEqual([call.args for call in read.call_args_list],
                         [("scoped-name/versions/2026.12.6/publication",)] * 3)

    def test_failed_or_timed_out_attempt_is_not_treated_as_public(self):
        with patch.object(packages, "registry", return_value={"state": "failed", "attemptId": "original"}):
            with self.assertRaisesRegex(ValueError, "original"):
                packages.wait_for_publication("scoped-name", "2026.12.6")
        with patch.object(packages, "registry", return_value={"state": "pending"}):
            with self.assertRaises(TimeoutError):
                packages.wait_for_publication("scoped-name", "2026.12.6", timeout=0)
