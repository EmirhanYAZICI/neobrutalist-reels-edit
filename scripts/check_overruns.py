# -*- coding: utf-8 -*-
"""Verify video clips inside Scenes.tsx never exceed source duration (supports both SceneBlock+MediaClip and Sequence+Clip).

Usage:
    python scripts/check_overruns.py src/scenes/Scenes.tsx public/clips [--fps 30]
"""
import argparse
import os
import re
import subprocess
import sys

SCENE_BLOCK = re.compile(r"<SceneBlock[^>]*?fromSec=\{([0-9.]+)\}[^>]*?toSec=\{([0-9.]+)\}([^>]*?)>", re.S)
OVERLAP = re.compile(r"overlapOut=\{([0-9]+)\}")
OUT_NONE = re.compile(r'outType="none"')
MEDIA_CLIP = re.compile(r"<(?:MediaClip|Clip)\b[^>]*?src=\"([^\"]+)\"[^>]*?>", re.S)
SEQ_DUR = re.compile(r"<Sequence\b[^>]*?durationInFrames=\{([^}]+)\}", re.S)
ATTR_FROM_SEC = re.compile(r"fromSec=\{([0-9.]+)\}")
ATTR_FROM = re.compile(r"from=\{([0-9.]+)\}")
ATTR_SPEED = re.compile(r"speed=\{([0-9.]+)\}")


def duration(path):
    """Probe exact media duration in seconds via ffprobe."""
    p = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
        capture_output=True, text=True,
    )
    try:
        return float(p.stdout.strip())
    except ValueError:
        return None


def _eval_frames(expr, fps):
    expr = expr.strip()
    m = re.fullmatch(r"f\(\s*([0-9.]+)\s*\)", expr)
    if m:
        return float(m.group(1)) * fps
    try:
        return float(expr)
    except ValueError:
        return None


def check_scene_overruns(src, durations, fps=30):
    """Return (checked_count, block_count, problems) across SceneBlock or Sequence blocks."""
    problems = []
    checked = 0

    blocks = []
    for m in SCENE_BLOCK.finditer(src):
        extra = m.group(3)
        ov = 0 if OUT_NONE.search(extra) else (int(OVERLAP.search(extra).group(1)) if OVERLAP.search(extra) else 9)
        blocks.append((m.start(), float(m.group(1)), float(m.group(2)), ov))

    if blocks:
        blocks.append((len(src), 0.0, 0.0, 0))
        for i in range(len(blocks) - 1):
            start, from_s, to_s, ov = blocks[i]
            chunk = src[start : blocks[i + 1][0]]
            block_dur = (to_s - from_s) + ov / float(fps)
            for m in MEDIA_CLIP.finditer(chunk):
                tag = m.group(0)
                if "isImage" in tag:
                    continue
                clip_name = os.path.basename(m.group(1))
                if clip_name not in durations:
                    continue
                if ATTR_FROM_SEC.search(tag):
                    offset = float(ATTR_FROM_SEC.search(tag).group(1))
                elif ATTR_FROM.search(tag):
                    offset = float(ATTR_FROM.search(tag).group(1))
                else:
                    offset = 0.0
                speed = float(ATTR_SPEED.search(tag).group(1)) if ATTR_SPEED.search(tag) else 1.0
                needed = offset + block_dur * speed
                checked += 1
                if needed > durations[clip_name] + 0.02:
                    problems.append({
                        "from_s": from_s,
                        "clip": clip_name,
                        "needs_s": round(needed, 2),
                        "has_s": round(durations[clip_name], 2),
                        "max_speed": round((durations[clip_name] - offset) / max(0.01, block_dur), 2),
                    })
        return checked, len(blocks) - 1, problems

    # Fallback for <Sequence durationInFrames={...}><Clip .../> blocks
    seqs = list(SEQ_DUR.finditer(src))
    for i, sm in enumerate(seqs):
        start = sm.start()
        end = seqs[i + 1].start() if i + 1 < len(seqs) else len(src)
        frames = _eval_frames(sm.group(1), fps)
        if frames is None:
            continue
        block_dur = frames / float(fps)
        chunk = src[start:end]
        for m in MEDIA_CLIP.finditer(chunk):
            tag = m.group(0)
            if "isImage" in tag:
                continue
            clip_name = os.path.basename(m.group(1))
            if clip_name not in durations:
                continue
            offset = float(ATTR_FROM.search(tag).group(1)) if ATTR_FROM.search(tag) else 0.0
            speed = float(ATTR_SPEED.search(tag).group(1)) if ATTR_SPEED.search(tag) else 1.0
            needed = offset + block_dur * speed
            checked += 1
            if needed > durations[clip_name] + 0.02:
                problems.append({
                    "from_s": round(i * block_dur, 2),
                    "clip": clip_name,
                    "needs_s": round(needed, 2),
                    "has_s": round(durations[clip_name], 2),
                    "max_speed": round((durations[clip_name] - offset) / max(0.01, block_dur), 2),
                })
    return checked, len(seqs), problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("scenes")
    ap.add_argument("clips_dir")
    ap.add_argument("--fps", type=int, default=30)
    a = ap.parse_args()

    with open(a.scenes, encoding="utf-8") as f:
        src = f.read()

    durations = {}
    for root, _, files in os.walk(a.clips_dir):
        for name in files:
            if name.lower().endswith((".mp4", ".mov", ".webm")):
                d = duration(os.path.join(root, name))
                if d:
                    durations[name] = d

    checked, block_count, problems = check_scene_overruns(src, durations, fps=a.fps)

    print(f"checked {checked} video clip placements across {block_count} blocks (fps={a.fps})")
    if not problems:
        print("OK - no overruns")
        return
    print("\nOVERRUNS:")
    for p in problems:
        print(f"  t={p['from_s']:<6.2f} {p['clip']:<22} needs {p['needs_s']:.2f}s, clip is {p['has_s']:.2f}s -> speed <= {p['max_speed']}")
    sys.exit(1)


if __name__ == "__main__":
    main()
