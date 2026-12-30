"""The account Skill must never lose or expose a key in agent privacy mode."""

import importlib.util
import io
import json
import os
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import MagicMock, patch
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "account", ROOT / "skills/acedatacloud/scripts/acedatacloud.py"
)
account = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(account)


class OnceTests(unittest.TestCase):
    def run_cli(self, argv, flag="true", payload=None, status=200):
        response = MagicMock(status=status)
        response.read.return_value = json.dumps(payload or {}).encode()
        env = {"ACEDATACLOUD_PLATFORM_TOKEN": "fixture"}
        if flag is not None:
            env["ACEDATACLOUD_API_KEY_ONCE"] = flag
        out = io.StringIO()
        err = io.StringIO()
        with patch.dict(os.environ, env, clear=True), patch.object(
            sys, "argv", ["adc", *argv, "--json"]
        ), patch.object(account.urllib.request, "urlopen") as send, redirect_stdout(
            out
        ), redirect_stderr(err):
            send.return_value.__enter__.return_value = response
            account.main()
        return send, out.getvalue(), err.getvalue()

    def test_handoff_before_issuance(self):
        for argv in (
            ["create-key", "--application", "app", "--yes"],
            ["create-token", "--scope", "usage:read", "--yes"],
        ):
            with self.subTest(command=argv[0]):
                send, out, err = self.run_cli(argv)
                send.assert_not_called()
                self.assertEqual(json.loads(out)["status"], "console_required")
                self.assertFalse(err)

    def test_legacy_and_protected_rows_including_embedded_credentials(self):
        rows = [
            {"id": "a", "token": "private", "password": "private", "token_part": "private"},
            {"id": "b", "token": None, "token_once": True, "token_part": "ab****cd"},
        ]
        for operation, items in (("keys", rows), ("balance", [{"credentials": rows}])):
            send, out, err = self.run_cli([operation], payload={"items": items})
            send.assert_called_once()
            params = parse_qs(urlsplit(send.call_args.args[0].full_url).query)
            self.assertEqual(params["credential_metadata_only"], ["1"])
            self.assertNotIn("private", out + err)
            self.assertIn("ab****cd", out)
            self.assertTrue(json.loads(out)["items"])

    def test_private_reveal_rejected_before_network(self):
        with patch.object(account, "_request") as request, self.assertRaises(SystemExit):
            self.run_cli(["keys", "--reveal"])
        request.assert_not_called()

    def test_legacy_preview_and_explicit_false(self):
        for flag in (None, "false", "0"):
            with self.subTest(flag=flag):
                send, out, _ = self.run_cli(["create-key", "--application", "app"], flag)
                send.assert_not_called()
                self.assertIn("DRY RUN", out)
                send, _, _ = self.run_cli(["keys"], flag)
                self.assertNotIn("credential_metadata_only", send.call_args.args[0].full_url)

    def test_error_body_stays_private(self):
        error = io.StringIO()
        with patch.dict(os.environ, {"ACEDATACLOUD_API_KEY_ONCE": "1"}), redirect_stderr(
            error
        ), self.assertRaises(SystemExit):
            account._check_ok(403, {"detail": "private"})
        self.assertNotIn("private", error.getvalue())
