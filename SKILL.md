---
name: neobrutalist-reels-edit
description: Use when turning raw footage, photo-heavy sets, optional .glb 3D models, and a single voiceover file into a vertical 9:16 (1080x1920, 30 fps) Reels/Shorts edit — supporting both the A-10 soft-tactical Premiere standard (default) and classic 8-theme Neobrutalism, with word-level Turkish subtitle sync, dual-sidechain voice-forward mastering, and automated QA. Triggers on "dikey kurgu", "reels kurgu", "shorts edit", "neobrutalist edit", "seslendirmeye göre kurgu", "savunma sanayii videosu".
---

# Reels & Shorts Vertical Edit Pipeline (Soft-Tactical + 8-Theme Neobrutalism)

Turn raw videos, images, optional `.glb` 3D assets, and a single voiceover into a tight **1080x1920, 30 fps** vertical edit anchored on Whisper word timestamps.

Default surface mode (`SURFACE_MODE = 'soft'` in `template/src/config.ts`) follows the verified **A-10 Thunderbolt II production standard**: frosted dark-glass cards, `borderRadius: 22`, Premiere-style `TransitionSlot` motion blur, `LogoBug` at `y = 356` directly above headlines, pure `#FFFFFF` `65px` Impact Turkish subtitles, and Voice-Forward mastering (`-15.5 LUFS` VO). Switch `SURFACE_MODE = 'brutal'` and `ACTIVE_THEME` (`tactical | midnight | stadium | inferno | acidlab | mono | royal | arctic`) when classic hard-edged brutalism is requested. For defense aviation reels specifically, also pair with `anti-ucak-skil`.

---

## Hard Production Rules

1. **Voice-Forward Audio Always:** Voiceover stays upfront at **`-15.5 LUFS`** (`+2.2 dB @ 3.2 kHz`, light compression). BOTH music (`-36` to `-39 LUFS`) and SFX (`-30` to `-32 LUFS`) must be ducked under voiceover via `sidechaincompress`. Never pass un-ducked SFX when music is present.
2. **Pro Screen Hygiene (Zero Internal Tool Leakage):** Never display internal tool/skill names (`TEARDOWN`, `REMOTION`, `AI`, `SKILL`, `SCRIPT`) in on-screen cards, telemetry, or 3D cutaway labels. Use neutral engineering tags (`KESİT // 01`, `SİSTEM // 02`, `MOTOR // 03`, `SİLAH // 04`).
3. **No Oval Kicker Pills Above Headlines:** `NewsHeadline` renders a clean headline box directly — never place small oval kicker pills above headlines.
4. **Logo Placement (`top: 356px` in Soft Mode):** `LogoBug` sits centered above the headline band (`y = 356, width = 312` in soft mode; `y = 96` in brutal mode), never crammed against the very top bezel over telemetry pills.
5. **Preserve `1:1` Square & Vertical Media:** Never force a `1:1` photo into a `16:9` crop if doing so chops off lower components (cannon barrel, landing gear, chassis). Use `winWidth={740} winHeight={740} winTop={588} transformOrigin="50% 58%"` with `isImage`.
6. **No Repeated Hero Shots:** Unique payoff footage (missile impact, explosion, reveal) plays once cleanly at its spoken sentence — never recycle it earlier as filler.
7. **Frame 0 Must Be Crisp:** Opening scene enters at `inType="none" inFrames={0}` with immediate visibility (`opacity: 1`). Never fade in from black at frame 0.
8. **Turkish Subtitle Standard:** Pure **`#FFFFFF`** (`65px` Impact, thick `#000000` outer stroke + drop shadow) in soft mode, mapped with `trUpper` (`i -> İ`, `ı -> I`) so dotted letters never corrupt. Never bake topic-specific accent words (`Skydagger`, `Ejderha`, etc.) into components.
9. **Timing Overrun Check:** Run `scripts/check_overruns.py` before every Remotion render (`offset + ((toSec - fromSec) + overlapOut/fps) * speed <= clipDuration`).

---

## Step-by-Step Workflow

### 1. Project Setup & Indexing
Copy `template/` to a workspace folder, place `voice.mp3` and `logo.png` in `template/public/`, run `npm install`, then inspect all inputs:
```bash
python scripts/contact_sheets.py "<media_dir>" sheets
python scripts/transcribe.py "<media_dir>/voice.mp3" transcript.json "domain terms" --language=tr
```
Read `sheets/durations.json` for `square_1x1` / `portrait` aspect ratios and read contact sheet PNGs to log exact usable `[start, dur]` windows.

### 2. Cut Subclips & Generate Subtitles
Define `clips.json` and `fixes.json` (fixing Whisper apostrophes/compound words), then run:
```bash
python scripts/cut_clips.py clips.json "<media_dir>" build_project/public/clips --fps 30
python scripts/build_subtitles.py transcript.json build_project/src/data/subtitles.ts --fix fixes.json
```

### 3. Optional `.glb` 3D Cutaways & Image-Heavy Timelines
- If a `.glb` / `.gltf` file exists, render `1040x680` `30 fps` X-ray or exploded cutaway clips using `template/3d_scenes/capture.mjs` with `KESİT // 01..04` badges (see [references/image-heavy-and-glb.md](references/image-heavy-and-glb.md)).
- If inputs are mostly still photos, segment them into rhythm-matched `<SceneBlock>` beats using `isImage` Ken Burns motion, split-screen comparisons, `FreezeQuestion`, and `RollingStat`.

### 4. Edit & Check Overruns
Configure `ACTIVE_THEME`, `SURFACE_MODE`, and `SLATE_TAG` in `src/config.ts`. Compose scenes inside `src/scenes/Scenes.tsx` using `SceneBlock` + `MediaClip` + `NewsHeadline`, then verify zero overruns and typecheck:
```bash
python scripts/check_overruns.py src/scenes/Scenes.tsx public/clips --fps 30
npm run typecheck
npx remotion render src/index.ts Main out/edit_silent.mp4 --crf=17 --concurrency=3
```

### 5. Search CC0 Audio & Master Mix
```bash
python scripts/fetch_sfx.py search "whoosh" --max-ms 2000 --cc0-only
python scripts/mix_audio.py mix.json --dry-run
python scripts/mix_audio.py mix.json
```

### 6. Final QA Verification
```bash
python scripts/verify_edit.py out/final.mp4 --lufs -16 --tp -4.0 --sheet out/sheet.png
```
Confirm `VERDICT: PASS` and review every gate in [references/qa-checklist.md](references/qa-checklist.md).

---

## Reference Index

- [references/layout.md](references/layout.md) — `1080x1920` grid, `top: 356` logo band, `1:1` framing, soft vs brutal surface modes
- [references/pacing.md](references/pacing.md) — `30 fps` pacing, Premiere `TransitionSlot` curves, no recycled payoff clips
- [references/audio.md](references/audio.md) — `-15.5 LUFS` VO target, dual sidechain ducking, CC0 licensing
- [references/image-heavy-and-glb.md](references/image-heavy-and-glb.md) — Image-heavy editing & deterministic Three.js `.glb` cutaways
- [references/qa-checklist.md](references/qa-checklist.md) — Pre-export technical, visual & hygiene gates
