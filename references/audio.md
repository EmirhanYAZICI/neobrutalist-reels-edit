# Audio: Voice-Forward & Measured Mastering

## Targets

| Layer | Target | Processing |
|---|---|---|
| **Voiceover (VO)** | **`-15.5 LUFS`** (`Peak <= -2.5 dBFS`) | `highpass=f=80`, `acompressor (ratio=2.4)`, `3.2 kHz +2.2 dB`, two-pass `loudnorm` |
| **SFX one-shots** | peak-normalised to `-3 dBTP`, **`-30..-32 LUFS`** in mix | `0.45x` gain trim + **always** sidechain-ducked under VO (`ratio=4.5`) |
| **Music bed** | pre-duck `-25.5 LUFS`, **`-36..-39 LUFS`** under speech | `2.4 kHz -3.5 dB` vocal scoop + strong `sidechaincompress` (`ratio=5.0`) |
| **Final Master** | two-pass loudnorm to **`-15.8 / -16.0 LUFS`**, **`<= -4.5 dBTP`** | Preserves `-4.0 dBTP` headroom after 320k AAC encode overshoot |

> **Critical bug rule:** Never bypass SFX sidechain ducking when a music bed is present. Both `[bg]` and `[sfxd]` must duck against `[vo]` before `amix`.

## Before Committing to a Music Bed

```bash
ffmpeg -v info -t 60 -i bed.mp3 -af astats -f null -
```

Verify `"Noise floor dB"` sits below `-45 dB` (replace noisy ambient tracks around `-20 dB`).

## Cue Map (`mix.json`)

Write cues as `[time_s, sfx_name, gain]` in `mix.json` using scene seconds (`frame / 30` at 30 fps):
- Scene whip / slide transition: short `whoosh` `0.35 - 0.60`
- Counter / telemetry slam: `shutter` or `tick` `0.30 - 0.50`
- Freeze question mark: `riser` + `boom` (`0.75 - 0.90`)
- Impact / detonation: `impact` `0.85` + `boom` `0.55`
- Validate before rendering: `python scripts/mix_audio.py mix.json --dry-run`

## Licensing

Use CC0 by default (`python scripts/fetch_sfx.py search "query" --cc0-only`). If any CC BY file is included, verify `sfx/credits.txt` contains its attribution.
