# -*- coding: utf-8 -*-
"""Tests for scripts/check_overruns.py (SceneBlock+MediaClip and Sequence+Clip)."""
import sys
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS_DIR))

import check_overruns  # noqa: E402


SCENE_BLOCK_SAMPLE = """
export const Scenes = () => (
  <>
    <SceneBlock fromSec={0} toSec={2.4} inType="none" outType="whipLeft" overlapOut={9}>
      <MediaClip src="hero_1x1.jpg" isImage />
    </SceneBlock>
    <SceneBlock fromSec={2.4} toSec={5.0} inType="whipLeft" outType="none">
      <MediaClip src="clips/dive.mp4" fromSec={0.5} speed={1.25} />
    </SceneBlock>
  </>
);
"""

SEQUENCE_SAMPLE = """
export const Legacy = () => (
  <>
    <Sequence from={0} durationInFrames={90}>
      <Clip src="clips/legacy.mp4" from={1.0} speed={1.0} />
    </Sequence>
  </>
);
"""


class TestCheckOverruns(unittest.TestCase):
    def test_sceneblock_detects_overrun_and_skips_images(self):
        # exact 2.6s * 1.25 + 0.5 offset = 3.75s needed vs 3.2s available
        durations = {"dive.mp4": 3.2}
        checked, blocks, problems = check_overruns.check_scene_overruns(SCENE_BLOCK_SAMPLE, durations, fps=30)
        self.assertEqual(blocks, 2)
        self.assertEqual(checked, 1)
        self.assertEqual(len(problems), 1)
        self.assertEqual(problems[0]["clip"], "dive.mp4")

    def test_legacy_sequence_clip_overrun_check(self):
        # 90 frames @ 30fps = 3.0s; 1.0 + 3.0 = 4.0s needed
        checked, blocks, problems = check_overruns.check_scene_overruns(SEQUENCE_SAMPLE, {"legacy.mp4": 3.5}, fps=30)
        self.assertEqual(blocks, 1)
        self.assertEqual(checked, 1)
        self.assertEqual(len(problems), 1)

        _, _, ok_problems = check_overruns.check_scene_overruns(SEQUENCE_SAMPLE, {"legacy.mp4": 4.1}, fps=30)
        self.assertEqual(ok_problems, [])


if __name__ == "__main__":
    unittest.main()
