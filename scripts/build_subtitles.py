# -*- coding: utf-8 -*-
"""Build Remotion src/data/subtitles.ts (SUB_BLOCKS word-timed + SUBS compat chunks) from Whisper JSON.

Usage:
    python scripts/build_subtitles.py transcript.json src/data/subtitles.ts [--fix fixes.json]
"""
import argparse
import io
import json
from pathlib import Path


def load_words(path):
    """Load and strip word-level timestamps from Whisper JSON output."""
    with io.open(path, encoding="utf-8") as f:
        d = json.load(f)
    return [{"w": x["word"].strip(), "s": float(x["start"]), "e": float(x["end"])} for x in d["word_timestamps"]]


def apply_fixes(words, fixes):
    """Apply multi-word merges (a+b -> ab), apostrophe joins and single-token ASR corrections."""
    merges = {tuple(k.split("+")): v for k, v in fixes.items() if "+" in k}
    simple = {k: v for k, v in fixes.items() if "+" not in k}
    out, i = [], 0
    while i < len(words):
        matched = False
        for parts, val in merges.items():
            n = len(parts)
            if [w["w"] for w in words[i : i + n]] == list(parts):
                out.append({"w": val, "s": words[i]["s"], "e": words[i + n - 1]["e"]})
                i += n
                matched = True
                break
        if matched:
            continue

        cur = dict(words[i])
        if cur["w"].startswith("'") and out:
            out[-1]["w"] += cur["w"]
            out[-1]["e"] = cur["e"]
            i += 1
            continue

        cur["w"] = simple.get(cur["w"], cur["w"])
        out.append(cur)
        i += 1
    return out


def build_blocks(words, max_words=3, max_chars=23, max_span=1.45):
    """Group word timestamps into readable subtitle blocks respecting span, char and clause boundaries."""
    blocks, buf = [], []
    for w in words:
        if buf:
            candidate_txt = " ".join(x["w"] for x in buf) + " " + w["w"]
            span = w["e"] - buf[0]["s"]
            ends_clause = buf[-1]["w"][-1:] in ".?!:,"
            if len(buf) >= max_words or len(candidate_txt) > max_chars or span > max_span or ends_clause:
                blocks.append({
                    "text": " ".join(x["w"] for x in buf),
                    "start": round(buf[0]["s"], 3),
                    "end": round(buf[-1]["e"], 3),
                    "words": buf,
                })
                buf = []
        buf.append(w)
    if buf:
        blocks.append({
            "text": " ".join(x["w"] for x in buf),
            "start": round(buf[0]["s"], 3),
            "end": round(buf[-1]["e"], 3),
            "words": buf,
        })
    return blocks


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("transcript")
    ap.add_argument("out_ts")
    ap.add_argument("--fix", default=None)
    ap.add_argument("--max-words", type=int, default=3)
    ap.add_argument("--max-chars", type=int, default=23)
    ap.add_argument("--max-span", type=float, default=1.45)
    a = ap.parse_args()

    if a.fix:
        with io.open(a.fix, encoding="utf-8") as f:
            fixes = json.load(f)
    else:
        fixes = {}

    words = apply_fixes(load_words(a.transcript), fixes)
    blocks = build_blocks(words, a.max_words, a.max_chars, a.max_span)
    chunks = [{"text": b["text"], "start": b["start"], "end": b["end"]} for b in blocks]

    Path(a.out_ts).parent.mkdir(parents=True, exist_ok=True)
    with io.open(a.out_ts, "w", encoding="utf-8") as f:
        f.write("// Auto-generated from Whisper word timestamps\n")
        f.write("export type SubWord = {w: string; s: number; e: number};\n")
        f.write("export type SubBlock = {text: string; start: number; end: number; words: SubWord[]};\n")
        f.write("export type Chunk = {text: string; start: number; end: number};\n\n")
        f.write("export const SUB_BLOCKS: SubBlock[] = ")
        f.write(json.dumps(blocks, ensure_ascii=False, indent=2))
        f.write(";\n\nexport const SUBS: Chunk[] = ")
        f.write(json.dumps(chunks, ensure_ascii=False, indent=2))
        f.write(";\n")

    print(f"{len(blocks)} blocks -> {a.out_ts} (last end={blocks[-1]['end'] if blocks else 0}s)")


if __name__ == "__main__":
    main()
