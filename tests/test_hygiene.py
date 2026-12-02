# -*- coding: utf-8 -*-
"""Repository hygiene checks: zero BOM, zero invisible Unicode, zero watermarks, clean UI labels."""
import re
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
SKIP_DIRS = {".git", "node_modules", "__pycache__", "out"}
TEXT_EXTS = {".py", ".ts", ".tsx", ".js", ".mjs", ".css", ".html", ".json", ".md"}
INVISIBLE_CHARS = ("\ufeff", "\u200b", "\u200c", "\u200d", "\u2060", "\u202a", "\u202b", "\u202c", "\u202d", "\u202e")
WATERMARK_RE = re.compile(r"(Co-Authored-By:|Generated with (?:Claude|Antigravity|Gemini))", re.I)
FORBIDDEN_UI_RE = re.compile(r"\b(TEARDOWN|REMOTION|SKILL)\b")


class TestRepoHygiene(unittest.TestCase):
    def test_no_bom_invisible_unicode_or_watermarks(self):
        for path in REPO_ROOT.rglob("*"):
            if any(part in SKIP_DIRS or part == "tests" for part in path.parts):
                continue
            if path.is_file() and path.suffix.lower() in TEXT_EXTS:
                text = path.read_text(encoding="utf-8")
                for ch in INVISIBLE_CHARS:
                    self.assertNotIn(ch, text, f"Invisible char {repr(ch)} found in {path}")
                self.assertIsNone(WATERMARK_RE.search(text), f"AI watermark found in {path}")

    def test_no_internal_labels_or_hardcoded_topic_in_template_ui(self):
        for folder in (REPO_ROOT / "template" / "src", REPO_ROOT / "template" / "3d_scenes"):
            for path in folder.rglob("*"):
                if path.is_file() and path.suffix.lower() in {".ts", ".tsx", ".js", ".mjs", ".html"}:
                    text = path.read_text(encoding="utf-8")
                    self.assertIsNone(FORBIDDEN_UI_RE.search(text), f"Internal label leak in {path}")
                    self.assertNotIn("skydager.jpg", text.lower(), f"Hardcoded topic filename in {path}")


if __name__ == "__main__":
    unittest.main()
