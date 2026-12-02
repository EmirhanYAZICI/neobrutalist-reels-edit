# -*- coding: utf-8 -*-
"""Media directory indexer: contact sheets for video clips and aspect-ratio metadata (durations.json).

Usage:
    python scripts/contact_sheets.py <media_dir> <out_dir> [--cols 6] [--rows 5] [--width 300]
"""
import argparse
import json
import os
import subprocess

VIDEO_EXT = {".mp4", ".mov", ".mkv", ".avi", ".webm", ".m4v"}
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp"}
AUDIO_EXT = {".mp3", ".wav", ".m4a", ".aac", ".flac"}


def classify_probe(probe_data):
    """Extract duration, resolution and aspect orientation from ffprobe JSON."""
    dur = float(probe_data.get("format", {}).get("duration", 0) or 0)
    v = next((s for s in probe_data.get("streams", []) if s.get("codec_type") == "video"), {})
    w, h = v.get("width"), v.get("height")
    ratio = round(w / h, 3) if (w and h) else None
    orientation = None
    if ratio is not None:
        if 0.88 <= ratio <= 1.12:
            orientation = "square_1x1"
        elif ratio > 1.12:
            orientation = "landscape"
        else:
            orientation = "portrait"
    return {
        "duration": round(dur, 3),
        "width": w,
        "height": h,
        "aspect_ratio": ratio,
        "orientation": orientation,
    }


def probe(path):
    """Run ffprobe on a media file and return normalized metadata."""
    out = subprocess.run(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-show_entries", "stream=width,height,codec_type", "-of", "json", path,
        ],
        capture_output=True, text=True,
    )
    try:
        data = json.loads(out.stdout)
    except json.JSONDecodeError:
        return None
    return classify_probe(data)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("media_dir")
    ap.add_argument("out_dir")
    ap.add_argument("--cols", type=int, default=6)
    ap.add_argument("--rows", type=int, default=5)
    ap.add_argument("--width", type=int, default=300)
    a = ap.parse_args()

    os.makedirs(a.out_dir, exist_ok=True)
    index = {}
    allowed = VIDEO_EXT | IMAGE_EXT | AUDIO_EXT

    for name in sorted(os.listdir(a.media_dir)):
        path = os.path.join(a.media_dir, name)
        ext = os.path.splitext(name)[1].lower()
        if not os.path.isfile(path) or ext not in allowed:
            continue
        info = probe(path)
        if not info:
            continue
        info["kind"] = "video" if ext in VIDEO_EXT else ("image" if ext in IMAGE_EXT else "audio")
        index[name] = info

        if ext in VIDEO_EXT:
            cells = a.cols * a.rows
            step = max(0.25, info["duration"] / cells)
            sheet = os.path.join(a.out_dir, os.path.splitext(name)[0] + ".png")
            subprocess.run(
                [
                    "ffmpeg", "-v", "error", "-y", "-i", path,
                    "-vf", f"fps=1/{step:.4f},scale={a.width}:-1,tile={a.cols}x{a.rows}",
                    "-frames:v", "1", sheet,
                ],
                capture_output=True,
            )
            index[name]["sheet"] = sheet
            index[name]["step_s"] = round(step, 3)
            print(f"[VIDEO] {name:<36} {info['duration']:6.2f}s {info['width']}x{info['height']} -> {sheet}")
        elif ext in IMAGE_EXT:
            print(f"[IMAGE] {name:<36} {info['width']}x{info['height']} ({info['orientation']})")
        else:
            print(f"[AUDIO] {name:<36} {info['duration']:6.2f}s")

    out_json = os.path.join(a.out_dir, "durations.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=2)
    print(f"\nwrote {out_json}")


if __name__ == "__main__":
    main()
