"""Check links in Amp skills copied into the curated package."""

import re
import unittest
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit


SKILLS = Path(__file__).resolve().parents[1] / "platforms" / "amp" / "skills"
CURATED_FILES = {PurePosixPath(name) for name in ("SKILL.md", "mcp.json", "LICENSE")}


class AmpCuratedSetupTests(unittest.TestCase):
    def test_curated_skills_can_open_their_linked_files(self):
        for skill_file in sorted(SKILLS.glob("*/SKILL.md")):
            targets = re.findall(r"\[[^\]\n]+\]\(([^)\s]+)\)", skill_file.read_text())
            for target in targets:
                link = urlsplit(target)
                if link.scheme or link.netloc or not link.path:
                    continue
                with self.subTest(skill=skill_file.parent.name, target=target):
                    self.assertIn(PurePosixPath(link.path), CURATED_FILES)
