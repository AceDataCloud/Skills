"""Validate the independently installable Codex service package boundaries."""

import hashlib
import json
from pathlib import Path
import struct
import unittest
from urllib.parse import urlparse


CATALOG = Path(__file__).resolve().parents[1] / "platforms" / "codex"


class CodexPluginTests(unittest.TestCase):
    def test_packages_have_separate_native_identity_credentials_and_assets(self):
        catalog = json.loads((CATALOG / ".agents/plugins/marketplace.json").read_text())
        entries = catalog["plugins"]
        self.assertEqual({entry["name"] for entry in entries}, {"veo", "google-search", "seedream", "wan"})
        credentials = set()
        art = set()
        for entry in entries:
            with self.subTest(plugin=entry["name"]):
                identifier = entry["name"]
                self.assertEqual(entry["source"], {"source": "local", "path": f"./plugins/{identifier}"})
                folder = CATALOG / entry["source"]["path"]
                manifest = json.loads((folder / ".codex-plugin/plugin.json").read_text())
                self.assertEqual(manifest["name"], identifier)
                self.assertTrue((folder / "LICENSE").is_file())
                skill = folder / manifest["skills"] / f"{identifier}-codex" / "SKILL.md"
                self.assertIn(f"\nname: {identifier}-codex\n", skill.read_text())
                servers = json.loads((folder / manifest["mcpServers"]).read_text())["mcpServers"]
                self.assertEqual(len(servers), 1)
                (name, server), = servers.items()
                expected_server = "serp" if identifier == "google-search" else identifier
                self.assertEqual(name, expected_server)
                endpoint = urlparse(server["url"])
                self.assertEqual(endpoint.scheme, "https")
                self.assertEqual(endpoint.netloc, f"{expected_server}.mcp.acedata.cloud")
                self.assertEqual(endpoint.path, "/mcp")
                self.assertEqual(set(server), {"url", "bearer_token_env_var", "enabled_tools"})
                self.assertEqual(server["bearer_token_env_var"], f"ACEDATACLOUD_{expected_server.upper()}_TOKEN")
                tools = server["enabled_tools"]
                self.assertTrue(tools and len(tools) == len(set(tools)))
                self.assertTrue(all(tool.startswith(expected_server + "_") and "*" not in tool for tool in tools))
                credentials.add(server["bearer_token_env_var"])
                icon = (folder / manifest["interface"]["logo"]).read_bytes()
                self.assertTrue(icon.startswith(b"\x89PNG\r\n\x1a\n"))
                self.assertEqual(struct.unpack_from(">II", icon, 16), (256, 256))
                art.add(hashlib.sha256(icon).hexdigest())
        self.assertEqual(len(credentials), len(entries))
        self.assertEqual(len(art), len(entries))
