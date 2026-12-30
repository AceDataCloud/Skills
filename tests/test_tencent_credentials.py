import os
import runpy
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SKILLS = Path(__file__).resolve().parents[1] / "skills"
SOURCE = SKILLS / "_shared/tencent_credentials.py"
credentials = runpy.run_path(str(SOURCE))["credentials"]


class TencentCredentialsTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name) / ".config/acedatacloud/tencent-cloud"
        env = patch.dict(os.environ, {"HOME": tmp.name}, clear=True)
        env.start()
        self.addCleanup(env.stop)

    def test_standalone_bundles_match_source_and_use_correct_product(self):
        for name, product in {
            "cls": "CLS", "cls-alarm": "CLS", "cos": "COS",
            "dns": "DNSPOD", "edgeone": "EDGEONE", "tke": "TKE",
        }.items():
            with self.subTest(name=name):
                directory = SKILLS / f"tencentcloud-{name}/scripts"
                self.assertEqual((directory / SOURCE.name).read_bytes(), SOURCE.read_bytes())
                cli = directory / (name.replace("-", "_") + ".py")
                self.assertIn(f'credentials("{product}")', cli.read_text())
                compile(cli.read_text(), str(cli), "exec")

    def test_connector_and_partial_environment(self):
        os.environ.update(TENCENTCLOUD_SECRET_ID="connector", TENCENTCLOUD_SECRET_KEY="key")
        self.assertEqual(credentials("COS"), ("connector", "key"))
        os.environ["TENCENT_CLOUD_COS_SECRET_ID"] = "partial"
        with self.assertRaises(SystemExit):
            credentials("COS")

    def test_isolation_and_precedence(self):
        self.folder.mkdir(parents=True)
        os.environ.update(TENCENTCLOUD_SECRET_ID="connector", TENCENTCLOUD_SECRET_KEY="key")
        before = os.environ.copy()
        (self.folder / "cls.env").write_text(
            "export TENCENT_CLOUD_CLS_SECRET_ID='local'\nTENCENT_CLOUD_CLS_SECRET_KEY=file\n"
            "TENCENT_CLOUD_COS_SECRET_ID=other\nTENCENT_CLOUD_COS_SECRET_KEY=other\n"
        )
        self.assertEqual(credentials("CLS"), ("local", "file"))
        with self.assertRaises(SystemExit):
            credentials("COS")
        self.assertEqual(os.environ.copy(), before)
        os.environ["TENCENT_CLOUD_ENV_FILE"] = str(self.folder / "missing")
        with self.assertRaises(SystemExit):
            credentials("CLS")
        os.environ.update(TENCENT_CLOUD_CLS_SECRET_ID="shell", TENCENT_CLOUD_CLS_SECRET_KEY="pair")
        self.assertEqual(credentials("CLS"), ("shell", "pair"))

    def test_file_override_and_no_generic_backend_pair(self):
        os.environ.update(TENCENT_CLOUD_SECRET_ID="generic", TENCENT_CLOUD_SECRET_KEY="key")
        with self.assertRaises(SystemExit):
            credentials("TKE")
        path = Path.home() / "override.env"
        os.environ["TENCENT_CLOUD_ENV_FILE"] = str(path)
        path.write_text("TENCENT_CLOUD_TKE_SECRET_ID=test\nTENCENT_CLOUD_TKE_SECRET_KEY=selected\n")
        self.assertEqual(credentials("TKE"), ("test", "selected"))
        path.write_text("TENCENT_CLOUD_TKE_SECRET_KEY=partial\n")
        with self.assertRaises(SystemExit):
            credentials("TKE")
