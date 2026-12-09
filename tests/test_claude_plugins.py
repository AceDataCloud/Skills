"""Contracts for independently installed Claude service plugins."""

import hashlib
import json
import re
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit


ROOT = Path(__file__).parents[1]
PLUGIN_ROOT = ROOT / "claude-plugins"
EXPECTED = {
    "ace-music": "acemusic",
    "suno": "suno",
    "seedance": "seedance",
    "happyhorse": "happyhorse",
    "gpt-image": "openai",
    "nano-banana": "nanobanana",
    "google-search": "serp",
    "fish-audio": "fish",
    "seedream": "seedream",
    "kling": "kling",
    "veo": "veo",
    "wan": "wan",
}

def install_name(service):
    return service if service in {"kling", "veo", "wan"} else f"{service}-by-ace-data-cloud"



class ClaudeServicePluginTests(unittest.TestCase):
    def test_each_service_is_an_independent_self_contained_install(self):
        marketplace = json.loads((ROOT / ".claude-plugin/marketplace.json").read_text())
        entries = {entry["name"]: entry for entry in marketplace["plugins"]}
        self.assertEqual(len(entries), len(marketplace["plugins"]))
        for service in EXPECTED:
            slug = install_name(service)
            entry = entries[slug]
            folder = (ROOT / entry["source"]).resolve()
            self.assertEqual(folder, PLUGIN_ROOT / slug)
            manifest = json.loads((folder / ".claude-plugin/plugin.json").read_text())
            self.assertEqual(manifest["name"], slug)
            self.assertEqual(manifest["author"]["name"], "Ace Data Cloud")
            self.assertEqual(manifest["displayName"].lower().replace(" ", ""), service.replace("-", ""))
            self.assertEqual(entry["displayName"], manifest["displayName"])
            if service == "ace-music":
                self.assertEqual(manifest["icon"], "https://cdn.acedata.cloud/acemusic-icon-52deddfc87b9.png")
                self.assertFalse((folder / "assets/ace-data-cloud-mark.png").exists())
            else:
                self.assertTrue((folder / manifest["icon"]).is_file())
            self.assertNotIn("skills", entry)  # Do not combine conflicting manifests.
            skills = list((folder / "skills").glob("*/SKILL.md"))
            self.assertEqual(len(skills), 1)
            self.assertEqual(skills[0].parent.name, service)
            for relative in ["README.md", "readme/README_zh_Hans.md", "LICENSE"]:
                self.assertTrue((folder / relative).is_file(), relative)
            # The installed plugin must not need symlinks outside its copied payload.
            self.assertFalse(any(path.is_symlink() for path in folder.rglob("*")))

    def test_service_art_and_native_attribution(self):
        provenance = json.loads((PLUGIN_ROOT / "assets-sources.json").read_text())
        declared = {item["file"]: item for item in provenance["service_icons"]}
        hashes = set()
        for service in ("suno", "seedance", "happyhorse", "gpt-image", "nano-banana", "wan"):
            folder = PLUGIN_ROOT / install_name(service)
            manifest = json.loads((folder / ".claude-plugin/plugin.json").read_text())
            icon = folder / manifest["icon"]
            entry = declared[icon.relative_to(PLUGIN_ROOT).as_posix()]
            hashes.add(entry["png_sha256"])
            self.assertEqual(hashlib.sha256(icon.read_bytes()).hexdigest(), entry["png_sha256"])
            self.assertEqual(icon.read_bytes()[:8], b"\x89PNG\r\n\x1a\n")
            for path in (folder / "README.md", folder / "readme/README_zh_Hans.md"):
                self.assertIn(f"{icon.name})", path.read_text())
                self.assertIn(manifest["version"], path.read_text())
            skill = (folder / "skills" / service / "SKILL.md").read_text()
            destinations = [urlsplit(link) for link in re.findall(r"\]\((https://platform\.acedata\.cloud[^)]+)\)", skill)]
            expected_paths = {"/console/applications", "/models"}
            if service == "nano-banana":
                expected_paths |= {"/services/nano-banana", "/documents/nano-banana-images",
                                   "/documents/platform-credential-create"}
            self.assertEqual({url.path for url in destinations}, expected_paths)
            for url in destinations:
                expected_query = {
                    "utm_source": ["claude"], "utm_medium": ["referral"], "utm_campaign": ["evergreen"],
                }
                if url.path == "/services/nano-banana":
                    expected_query["tab"] = ["pricing"]
                self.assertEqual(parse_qs(url.query), expected_query)
        self.assertEqual(len(hashes), 6)

    def test_tokens_are_explicit_sensitive_options_for_the_own_service(self):
        for service, host in EXPECTED.items():
            folder = PLUGIN_ROOT / install_name(service)
            manifest = json.loads((folder / ".claude-plugin/plugin.json").read_text())
            self.assertEqual(set(manifest["mcpServers"]), {service})
            token = manifest["userConfig"]["api_token"]
            self.assertTrue(token["sensitive"])
            self.assertTrue(token["required"])
            self.assertNotIn("default", token)
            server = manifest["mcpServers"][service]
            if service == "gpt-image":
                self.assertEqual(server["command"], "uvx")
                self.assertEqual(
                    server["args"],
                    ["mcp-openai-pro==2026.11.6.1", "--profile", "gpt-image"],
                )
                self.assertEqual(
                    server["env"],
                    {"ACEDATACLOUD_API_TOKEN": "${user_config.api_token}"},
                )
                self.assertNotIn("url", server)
                self.assertNotIn("headers", server)
            elif service in {"kling", "veo", "wan"}:
                self.assertEqual(server["command"], "uvx")
                version = {"kling": "2026.11.27.0", "veo": "2026.11.27.0", "wan": "2026.11.28.0"}[service]
                self.assertEqual(server["args"], [f"mcp-{service}=={version}"])
                self.assertEqual(server["env"], {"ACEDATACLOUD_API_TOKEN": "${user_config.api_token}"})
                self.assertNotIn("url", server)
            else:
                self.assertEqual(server["type"], "http")
                self.assertEqual(server["url"], f"https://{host}.mcp.acedata.cloud/mcp")
                self.assertEqual(
                    server["headers"], {"Authorization": "Bearer ${user_config.api_token}"}
                )
            self.assertNotIn("hooks", manifest)
            self.assertNotIn("dependencies", manifest)
            self.assertFalse((folder / "hooks").exists())
            self.assertFalse((folder / "bin").exists())
            text = "\n".join(path.read_text() for path in folder.rglob("*.md"))
            self.assertNotIn("$ANTHROPIC_AUTH_TOKEN", text)
            self.assertNotIn("$ANTHROPIC_API_KEY", text)

    def test_gpt_image_controls_distinguish_backend_support_from_tool_limits(self):
        folder = PLUGIN_ROOT / "gpt-image-by-ace-data-cloud"
        skill = (folder / "skills/gpt-image/SKILL.md").read_text()
        for requirement in (
            "Flare/Sunburst (standard, reverse, official)",
            "does not prove that the pinned MCP exposes every combination",
            "live input schema", "`gpt_image_list_models`",
            "do not bypass validation or silently switch models",
            "Frames must be integers 2–16", "integer 20–655350 ms",
            "nearest 10ms", "`n` counts GIF files, not frames",
            "masks, markup, custom compression, prompt rewriting or partial-image streaming",
            "model pixel budget", "independently of `quality`", "no separate surcharge",
            "only if the connected edit schema accepts it", "transparent pixels",
            "16,777,216 pixels", "40MB", "same-task polling",
        ):
            with self.subTest(requirement=requirement):
                self.assertIn(requirement, skill)
        for doc in (
            folder / "README.md", folder / "readme/README_zh_Hans.md",
            folder / "skills/gpt-image/SKILL.md",
        ):
            text = doc.read_text()
            self.assertNotIn("Ordinary/reverse Sunburst GIF is unavailable", text)
            self.assertNotIn("Sunburst 普通/reverse 暂不支持 GIF", text)

    def test_guides_and_image_references_survive_plugin_copy(self):
        for service in EXPECTED:
            folder = PLUGIN_ROOT / install_name(service)
            for doc in folder.rglob("*.md"):
                for target in re.findall(r"\]\(([^)]+)\)", doc.read_text()):
                    if target.startswith(("https://", "http://", "mailto:", "#")):
                        continue
                    resolved = (doc.parent / target.split("#")[0]).resolve()
                    self.assertTrue(resolved.is_relative_to(folder), (doc, target))
                    self.assertTrue(resolved.is_file(), (doc, target))
            for name in ["get-api-key-en.png"]:
                self.assertTrue((folder / "assets" / name).read_bytes().startswith(b"\x89PNG"))

    def test_signup_key_and_price_links_use_current_supported_attribution(self):
        for service in EXPECTED:
            folder = PLUGIN_ROOT / install_name(service)
            for doc in [folder / "README.md", folder / "readme/README_zh_Hans.md"]:
                links = re.findall(r"\]\((https://platform\.acedata\.cloud[^)]+)\)", doc.read_text())
                tagged = [url for url in links if "utm_source=" in url]
                self.assertGreaterEqual(len(tagged), 3)
                for url in tagged:
                    query = parse_qs(urlsplit(url).query)
                    self.assertEqual(query["utm_source"], ["github"])
                    self.assertEqual(query["utm_medium"], ["referral"])
                    self.assertEqual(query["utm_campaign"], ["evergreen"])
                    self.assertEqual(set(query), {"utm_source", "utm_medium", "utm_campaign"})

    def test_directory_submission_is_an_explicit_unmet_gate(self):
        packet = json.loads((PLUGIN_ROOT / "submission/catalog.json").read_text())
        self.assertEqual(packet["submission_state"], "not submitted")
        self.assertEqual(len(packet["plugins"]), 5)
        for entry in packet["plugins"]:
            self.assertIn("policy exception", entry["unverified"])
            self.assertEqual(len(entry["prompts"]), 3)
            self.assertTrue((ROOT / entry["source_folder"] / ".claude-plugin/plugin.json").is_file())


if __name__ == "__main__":
    unittest.main()
