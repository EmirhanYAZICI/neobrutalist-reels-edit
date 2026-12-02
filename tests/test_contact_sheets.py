# -*- coding: utf-8 -*-
"""Tests for scripts/contact_sheets.py."""
import sys
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS_DIR))

import contact_sheets  # noqa: E402


class TestContactSheets(unittest.TestCase):
    def test_classify_square_1x1(self):
        info = contact_sheets.classify_probe({
            "format": {"duration": "0"},
            "streams": [{"codec_type": "video", "width": 1000, "height": 1000}],
        })
        self.assertEqual(info["orientation"], "square_1x1")
        self.assertEqual(info["aspect_ratio"], 1.0)

    def test_classify_landscape_portrait_and_audio(self):
        wide = contact_sheets.classify_probe({
            "format": {"duration": "5.25"},
            "streams": [{"codec_type": "video", "width": 1920, "height": 1080}],
        })
        tall = contact_sheets.classify_probe({
            "format": {"duration": "0"},
            "streams": [{"codec_type": "video", "width": 1080, "height": 1920}],
        })
        audio = contact_sheets.classify_probe({
            "format": {"duration": "42.5"},
            "streams": [{"codec_type": "audio"}],
        })
        self.assertEqual(wide["orientation"], "landscape")
        self.assertEqual(tall["orientation"], "portrait")
        self.assertIsNone(audio["orientation"])
        self.assertEqual(audio["duration"], 42.5)


if __name__ == "__main__":
    unittest.main()
