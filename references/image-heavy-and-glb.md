# Image-Heavy Timelines & `.glb` 3D Cutaways

## 1. Editing Image-Heavy / Photo-Only Projects

When a project supplies mostly or exclusively still images (`.jpg`, `.png`, `.webp`) alongside a voiceover:

1. **Inspect Aspect Ratios First:** Run `python scripts/contact_sheets.py <media_dir> sheets` and inspect `sheets/durations.json`:
   - `square_1x1` (`0.88 <= aspect <= 1.12`): render in a square `740x740` (`winTop: 588`) window with `<MediaClip isImage ... />` so vertical edges are never sliced off.
   - `landscape` (`> 1.12`): render in the standard centered `1000x562` (`winTop: 655`) frame.
2. **Segment Timeline by Voiceover Clause:** Break long spoken passages into 1.8–3.5s visual beats so no single static image hangs unchanged:
   - Alternate directional eased Ken Burns (`zoom: [1.0, 1.12]`, `panX: [-18, 16]`, `panY: [14, -14]`).
   - Switch framing cleanly with `TransitionSlot` (`whipLeft`, `zoomIn`, `zoomOut`, `slideUp`, `wipeRight`).
   - Punctuate key facts with `FreezeQuestion`, `RollingStat`, `HistoryTimelineStrip`, `TargetBox`, and centered `880x376` split-screen comparisons (`backdrop={false}`).

## 2. Deterministic `.glb` / `.gltf` 3D Cutaways (`template/3d_scenes/`)

When a `.glb` model is provided, pre-render crisp `1040x680` `30 fps` MP4 cutaways instead of mixing non-deterministic WebGL frames directly into parallel Remotion workers:

```bash
node template/3d_scenes/capture.mjs --model ./craft.glb --mode xray --badge "KESİT // 01" --title "GÖVDE ZIRHI" --dur 8 --out template/public/3d/cutaway_01.mp4
node template/3d_scenes/capture.mjs --model ./craft.glb --mode exploded --badge "SİSTEM // 02" --title "ALT BİLEŞENLER" --dur 8 --out template/public/3d/cutaway_02.mp4
```

- Embed rendered MP4 cutaways via `<MediaClip src="3d/cutaway_01.mp4" winWidth={1016} winHeight={664} winTop={608} />`.
- Never write internal tool terms (`TEARDOWN`, `SKILL`, `AI`) on 3D badges — stick strictly to `KESİT // 01`, `SİSTEM // 02`, `MOTOR // 03`, `SİLAH // 04`.
