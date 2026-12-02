# -*- coding: utf-8 -*-
"""Tests for scripts/verify_edit.py and scripts/cut_clips.py."""
import sys
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS_DIR))

import cut_clips  # noqa: E402
import verify_edit  # noqa: E402


class TestVerifyAndCut(unittest.TestCase):
    def test_parse_ebur128_extracts_lufs_and_peak(self):
        sample = """
        [Parsed_ebur128_0 @ 000] Summary:
          Integrated loudness:
            I:         -16.0 LUFS
          True peak:
            Peak:       -4.3 dBFS
        """
        lufs, peak = verify_edit.parse_ebur128(sample)
        self.assertEqual(lufs, -16.0)
        self.assertEqual(peak, -4.3)

    def test_build_ffmpeg_cut_cmd_uses_30fps_default(self):
        cmd = cut_clips.build_ffmpeg_cut_cmd("raw.mp4", "out.mp4", 1.5, 2.2)
        self.assertIn("fps=30", " ".join(cmd))
        self.assertIn("yuv420p", cmd)


if __name__ == "__main__":
    unittest.main()
