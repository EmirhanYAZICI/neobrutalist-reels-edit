# -*- coding: utf-8 -*-
"""Cut hero subclips into uniform H.264 MP4 assets ready for Remotion scenes.

Usage:
    python scripts/cut_clips.py clips.json <media_dir> <out_dir> [--fps 30] [--crf 16]
"""
import argparse
import io
import json
import os
import subprocess
import sys


def build_ffmpeg_cut_cmd(src, dst, start, dur, width=1280, height=720, fps=30, crf=16):
    """Build deterministic ffmpeg command to trim and normalize a subclip."""
    vf = f"scale={width}:{height}:force_original_aspect_ratio=increase,crop={width}:{height},fps={fps}"
    return [
        "ffmpeg", "-v", "error", "-y",
        "-ss", str(start), "-t", str(dur), "-i", src,
        "-an", "-vf", vf,
        "-c:v", "libx264", "-crf", str(crf), "-preset", "veryfast", "-pix_fmt", "yuv420p",
        dst,
    ]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plan")
    ap.add_argument("media_dir")
    ap.add_argument("out_dir")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--crf", type=int, default=16)
    ap.add_argument("--width", type=int, default=1280)
    ap.add_argument("--height", type=int, default=720)
    a = ap.parse_args()

    os.makedirs(a.out_dir, exist_ok=True)
    with io.open(a.plan, encoding="utf-8") as f:
        plan = json.load(f)
    failed = []

    for item in plan:
        src = os.path.join(a.media_dir, item["src"])
        dst = os.path.join(a.out_dir, item["name"] + ".mp4")
        cmd = build_ffmpeg_cut_cmd(src, dst, item["start"], item["dur"], a.width, a.height, a.fps, a.crf)
        p = subprocess.run(cmd, capture_output=True, text=True)
        if p.returncode != 0 or not os.path.exists(dst):
            failed.append((item["name"], (p.stderr or "").strip()[-200:]))
            continue
        print(f"{item['name']:<22} {item['start']:6.2f} +{item['dur']:4.2f}s -> {dst}")

    if failed:
        print("\nFAILED:")
        for name, err in failed:
            print(" ", name, err)
        sys.exit(1)


if __name__ == "__main__":
    main()
