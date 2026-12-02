# Pacing & Premiere Transitions (`30 fps`)

## Shot Length

| Purpose | Length |
|---|---|
| Establishing / explaining shot | `2.0 - 3.5 s` |
| Supporting shot / photo pan | `1.5 - 2.6 s` |
| Payoff beat (hit, reveal, freeze question) | `1.0 - 1.5 s` |
| 3D X-Ray / cutaway explanation | `4.0 - 9.0 s` (sub-phased cards synchronized to sentences) |
| Closing hook / montage shot | `1.0 - 2.5 s` |

## Premiere Pro Transition Grammar (`TransitionSlot`)

Use `SceneBlock` + `TransitionSlot` (from `src/components/Transitions.tsx`) so transitions carry optical motion blur (`whipLeft`, `whipRight`, `zoomIn`, `zoomOut`, `slideUp`, `slideDown`, `wipeRight`, `dissolve`) across an `8–10 frame` overlap (`overlapOut`) while keeping every spoken phrase locked to exact voiceover timestamps:

- V1 atmospheric backdrop cross-dissolves smoothly (`Easing.inOut(Easing.quad)`).
- Outgoing cards/titles fade completely in the first `5 frames` of overlap (`overlayOpacity`) so text never ghosts behind incoming headlines.
- Frame 0 opening scene uses `inType="none" inFrames={0}` for immediate, crystal-clear frame-0 presentation.

## Non-Negotiable Overrun Formula (`30 fps`)

```text
clip_from_sec + (exact_duration_sec + overlapOut / 30) * speed <= clip_duration
```

Break this rule and Remotion freezes or blacks out the end of the clip. Verify with `scripts/check_overruns.py src/scenes/Scenes.tsx public/clips --fps 30` before every render.

## Zero Hero Clip Repetition

Unique payoff footage (tank explosion, missile strike, dramatic reveal) must appear **once**, aligned strictly to its narrative sentence. Do not repeat the same hero strike earlier for filler.

## Speed & Motion Curves

- Slow motion for kinetic payoff: `0.55 - 0.78`.
- Soft Ken Burns on stills (`isImage`): zoom inside `[1.0, 1.15]` using `Easing.inOut(Easing.sin)`.
- Glitch/impact overlays (`ImpactFrame`, `Flash`, `Shake`, `GlitchSlices`) match concrete damage/firing/reveal moments only.
