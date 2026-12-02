# -*- coding: utf-8 -*-
"""Tests for scripts/build_subtitles.py."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS_DIR))

import build_subtitles  # noqa: E402


class TestBuildSubtitles(unittest.TestCase):
    def test_load_words_strips_whitespace(self):
        payload = {
            "word_timestamps": [
                {"word": "Sistem ", "start": 0.1, "end": 0.45},
                {"word": "'in", "start": 0.46, "end": 0.65},
            ]
        }
        with tempfile.NamedTemporaryFile("w", suffix=".json", encoding="utf-8", delete=False) as tf:
            json.dump(payload, tf, ensure_ascii=False)
            tmp_path = tf.name
        try:
            words = build_subtitles.load_words(tmp_path)
            self.assertEqual(words[0], {"w": "Sistem", "s": 0.1, "e": 0.45})
            self.assertEqual(words[1], {"w": "'in", "s": 0.46, "e": 0.65})
        finally:
            Path(tmp_path).unlink(missing_ok=True)

    def test_apply_fixes_merges_apostrophes_and_tokens(self):
        words = [
            {"w": "hava", "s": 0.0, "e": 0.25},
            {"w": "araci", "s": 0.25, "e": 0.6},
            {"w": "TB2", "s": 0.7, "e": 1.0},
            {"w": "'nin", "s": 1.0, "e": 1.25},
        ]
        fixes = {"hava+araci": "hava_araci"}
        fixed = build_subtitles.apply_fixes(words, fixes)
        self.assertEqual(
            fixed,
            [
                {"w": "hava_araci", "s": 0.0, "e": 0.6},
                {"w": "TB2'nin", "s": 0.7, "e": 1.25},
            ],
        )

    def test_build_blocks_splits_on_punctuation_and_limits(self):
        words = [
            {"w": "Hedef", "s": 0.0, "e": 0.3},
            {"w": "belirlendi,", "s": 0.31, "e": 0.7},
            {"w": "ikinci", "s": 0.75, "e": 1.0},
            {"w": "asama", "s": 1.02, "e": 1.35},
            {"w": "tamam.", "s": 1.36, "e": 1.75},
        ]
        blocks = build_subtitles.build_blocks(words, max_words=3, max_chars=23, max_span=1.45)
        self.assertEqual(blocks[0]["text"], "Hedef belirlendi,")
        self.assertEqual(blocks[1]["text"], "ikinci asama tamam.")
        self.assertEqual(len(blocks[1]["words"]), 3)


if __name__ == "__main__":
    unittest.main()
