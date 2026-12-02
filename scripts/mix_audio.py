# -*- coding: utf-8 -*-
"""Voice-forward audio mastering & mux pipeline: keeps VO dominant (-15.5 LUFS) with dual sidechain ducking.

Usage:
    python scripts/mix_audio.py mix.json [--audio-only] [--dry-run]
"""
import io
import json
import os
import re
import subprocess
import sys


def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if p.returncode != 0:
        print("CMD FAILED:", " ".join(cmd)[:400])
        print((p.stderr or "")[-2500:])
        sys.exit(1)
    return p.stderr or ""


def validate_config(cfg, check_files=True):
    """Validate mix.json schema and verify referenced audio files exist."""
    errors = []
    if not isinstance(cfg, dict):
        return ["Configuration root must be a JSON object"]

    dur = cfg.get("duration")
    if dur is None or not isinstance(dur, (int, float)) or float(dur) <= 0:
        errors.append("duration must be a positive number")

    for req_key in ("voiceover", "out"):
        if not cfg.get(req_key):
            errors.append("Missing required key: {}".format(req_key))

    sfx_dir = cfg.get("sfx_dir", "sfx/n")
    cues = cfg.get("cues", [])
    if not isinstance(cues, list):
        errors.append("cues must be a list of [time, name, gain]")
    else:
        for i, cue in enumerate(cues):
            if not isinstance(cue, (list, tuple)) or len(cue) != 3:
                errors.append("cue[{}] must be [time, name, gain]".format(i))
            elif check_files:
                wav_path = os.path.join(sfx_dir, "{}.wav".format(cue[1]))
                if not os.path.exists(wav_path):
                    errors.append("Missing SFX file: {}".format(wav_path))

    if check_files:
        vo = cfg.get("voiceover")
        if vo and not os.path.exists(vo):
            errors.append("Missing voiceover file: {}".format(vo))
        music = cfg.get("music")
        if isinstance(music, dict) and music.get("file") and not os.path.exists(music["file"]):
            errors.append("Missing music file: {}".format(music["file"]))

    return errors


def measure_lufs(path):
    """Measure integrated LUFS and true peak dBFS via ffmpeg ebur128."""
    err = run(["ffmpeg", "-v", "info", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"])
    i = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", err)
    p = re.findall(r"Peak:\s*(-?\d+\.\d+)\s*dBFS", err)
    return (float(i[-1]) if i else None, float(p[-1]) if p else None)


def main():
    flags = {a for a in sys.argv[1:] if a.startswith("--")}
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    cfg_path = args[0] if args else "mix.json"
    with io.open(cfg_path, encoding="utf-8") as f:
        cfg = json.load(f)

    errors = validate_config(cfg, check_files="--skip-file-check" not in flags)
    if errors:
        for err_msg in errors:
            print("CONFIG ERROR:", err_msg)
        sys.exit(1)

    if "--dry-run" in flags:
        print("mix_audio dry-run OK ->", cfg_path)
        return

    dur = float(cfg["duration"])
    work = cfg.get("work_dir", "audio_work")
    os.makedirs(work, exist_ok=True)
    sfx_dir = cfg.get("sfx_dir", "sfx/n")
    tl = float(cfg.get("target_lufs", -15.8))
    tp = float(cfg.get("target_tp", -4.5))
    sfx_scale = float(cfg.get("sfx_scale", 0.45))
    music_pre_lufs = float(cfg.get("music_pre_lufs", -25.5))

    vo_pre = os.path.join(work, "vo_pre.wav")
    vo_proc = os.path.join(work, "vo_proc.wav")
    sfx_bed = os.path.join(work, "sfx_bed.wav")
    sfx_ducked = os.path.join(work, "sfx_ducked.wav")
    music_bed = os.path.join(work, "music_bed.wav")
    music_ducked = os.path.join(work, "music_ducked.wav")
    premaster = os.path.join(work, "premaster.wav")
    master = os.path.join(work, "master.wav")

    # 1) Voiceover: crisp vocal presence + leveling upfront (-15.5 LUFS)
    vo_filter_p1 = (
        "aresample=48000,highpass=f=80,"
        "acompressor=threshold=-20dB:ratio=2.4:attack=8:release=140:makeup=2.5dB,"
        "equalizer=f=3200:t=q:w=1.2:g=2.2,"
        "apad=whole_dur={dur},atrim=0:{dur}"
    ).format(dur=dur)
    run(["ffmpeg", "-v", "error", "-y", "-i", cfg["voiceover"], "-af", vo_filter_p1, "-c:a", "pcm_f32le", vo_pre])

    err_vo = run(["ffmpeg", "-v", "info", "-i", vo_pre, "-af", "loudnorm=I=-15.5:TP=-2.5:LRA=6:print_format=json", "-f", "null", "-"])
    m_vo = json.loads(err_vo[err_vo.rindex("{") : err_vo.rindex("}") + 1])
    run([
        "ffmpeg", "-v", "error", "-y", "-i", vo_pre, "-af",
        ("loudnorm=I=-15.5:TP=-2.5:LRA=6:measured_I={i}:measured_TP={t}:measured_LRA={l}:"
         "measured_thresh={th}:offset={o}:linear=true,aresample=48000").format(
            i=m_vo["input_i"], t=m_vo["input_tp"], l=m_vo["input_lra"],
            th=m_vo["input_thresh"], o=m_vo["target_offset"]
        ),
        "-c:a", "pcm_f32le", vo_proc,
    ])

    # 2) SFX bed: tamed gain + ALWAYS sidechain ducked under voiceover (even when music exists)
    cues = cfg.get("cues", [])
    if cues:
        inputs, filters, labels = [], [], []
        for idx_c, (t, name, gain) in enumerate(cues):
            inputs += ["-i", os.path.join(sfx_dir, name + ".wav")]
            ms = int(round(float(t) * 1000))
            tamed_gain = round(float(gain) * sfx_scale, 3)
            filters.append("[{0}:a]aresample=48000,volume={1},adelay={2}|{2}[s{0}]".format(idx_c, tamed_gain, ms))
            labels.append("[s%d]" % idx_c)
        filters.append(
            "".join(labels)
            + "amix=inputs={}:normalize=0:dropout_transition=0,atrim=0:{},apad=whole_dur={}[sfx]".format(len(cues), dur, dur)
        )
        run(["ffmpeg", "-v", "error", "-y"] + inputs + ["-filter_complex", "; ".join(filters), "-map", "[sfx]", "-c:a", "pcm_f32le", sfx_bed])

        run([
            "ffmpeg", "-v", "error", "-y", "-i", sfx_bed, "-i", vo_proc,
            "-filter_complex",
            "[0:a][1:a]sidechaincompress=threshold=0.022:ratio=4.5:attack=8:release=240:makeup=1[sfxd]",
            "-map", "[sfxd]", "-c:a", "pcm_f32le", sfx_ducked,
        ])

    # 3) Music bed: mid-scooped + strong sidechain ducking under voiceover
    music = cfg.get("music")
    if music:
        cut = float(music.get("cut_at", dur))
        af_m = (
            "atrim=0:{cut},afade=t=in:st=0:d=1.5,afade=t=out:st={fo}:d=0.25,"
            "equalizer=f=2400:t=q:w=1.0:g=-3.5,"
            "apad=whole_dur={dur},loudnorm=I={ml}:TP=-6,aresample=48000"
        ).format(cut=cut, fo=max(0.0, cut - 0.25), dur=dur, ml=music_pre_lufs)
        run(["ffmpeg", "-v", "error", "-y", "-stream_loop", "-1", "-i", music["file"], "-t", str(dur), "-af", af_m, "-c:a", "pcm_f32le", music_bed])

        run([
            "ffmpeg", "-v", "error", "-y", "-i", music_bed, "-i", vo_proc,
            "-filter_complex",
            "[0:a][1:a]sidechaincompress=threshold=0.020:ratio=5.0:attack=10:release=340:makeup=1[bg]",
            "-map", "[bg]", "-c:a", "pcm_f32le", music_ducked,
        ])

    print(
        "Layer levels -> VO:", measure_lufs(vo_proc),
        "Music(ducked):", measure_lufs(music_ducked) if music else None,
        "SFX(ducked):", measure_lufs(sfx_ducked) if cues else None,
    )

    # 4) Sum tracks cleanly
    ins = ["-i", vo_proc]
    mix_labels = ["[0:a]"]
    idx = 1
    if music:
        ins += ["-i", music_ducked]
        mix_labels.append("[%d:a]" % idx)
        idx += 1
    if cues:
        ins += ["-i", sfx_ducked]
        mix_labels.append("[%d:a]" % idx)
        idx += 1

    run(
        ["ffmpeg", "-v", "error", "-y"]
        + ins
        + [
            "-filter_complex",
            "".join(mix_labels) + "amix=inputs={}:normalize=0:dropout_transition=0,atrim=0:{},apad=whole_dur={}[out]".format(len(mix_labels), dur, dur),
            "-map", "[out]", "-c:a", "pcm_f32le", premaster,
        ]
    )

    # 5) Two-pass loudnorm master
    err = run(["ffmpeg", "-v", "info", "-i", premaster, "-af", "loudnorm=I={}:TP={}:LRA=7:print_format=json".format(tl, tp), "-f", "null", "-"])
    m = json.loads(err[err.rindex("{") : err.rindex("}") + 1])
    run([
        "ffmpeg", "-v", "error", "-y", "-i", premaster, "-af",
        ("loudnorm=I={tl}:TP={tp}:LRA=7:measured_I={i}:measured_TP={t}:measured_LRA={l}:"
         "measured_thresh={th}:offset={o}:linear=true,aresample=48000").format(
            tl=tl, tp=tp, i=m["input_i"], t=m["input_tp"], l=m["input_lra"],
            th=m["input_thresh"], o=m["target_offset"]
        ),
        "-c:a", "pcm_f32le", master,
    ])
    print("Final master LUFS/Peak:", measure_lufs(master))

    # 6) Mux onto picture
    if "--audio-only" not in flags and os.path.exists(cfg.get("video", "")):
        run([
            "ffmpeg", "-v", "error", "-y", "-i", cfg["video"], "-i", master,
            "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-shortest", cfg["out"],
        ])
        print("muxed ->", cfg["out"])


if __name__ == "__main__":
    main()
