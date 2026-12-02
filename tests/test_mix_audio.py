# -*- coding: utf-8 -*-
"""Tests for scripts/mix_audio.py config validation and sidechain regression guards."""
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
SCRIPTS_DIR = REPO_ROOT / "scripts"
sys.path.insert(0, str(SCRIPTS_DIR))

import mix_audio  # noqa: E402


class TestMixAudio(unittest.TestCase):
    def test_rejects_invalid_config_fields(self):
        errs = mix_audio.validate_config({"duration": 0, "cues": [["bad"]]}, check_files=False)
        self.assertTrue(any("duration" in e for e in errs))
        self.assertTrue(any("voiceover" in e for e in errs))
        self.assertTrue(any("cue[0]" in e for e in errs))

    def test_validates_files_and_always_ducks_sfx_with_music(self):
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp)
            vo = t / "vo.mp3"
            vo.write_bytes(b"ID3")
            sfx_dir = t / "sfx"
            sfx_dir.mkdir()
            (sfx_dir / "hit.wav").write_bytes(b"RIFF")
            cfg = {
                "duration": 15.0,
                "voiceover": str(vo),
                "sfx_dir": str(sfx_dir),
                "out": str(t / "final.mp4"),
                "cues": [[2.5, "hit", 0.6]],
            }
            self.assertEqual(mix_audio.validate_config(cfg, check_files=True), [])

        src = (SCRIPTS_DIR / "mix_audio.py").read_text(encoding="utf-8")
        self.assertIn("[0:a][1:a]sidechaincompress=threshold=0.022", src)
        self.assertIn("sfx_ducked", src)


if __name__ == "__main__":
    unittest.main()
