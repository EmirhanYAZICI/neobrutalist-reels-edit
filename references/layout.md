# Layout: The 1080x1920 Centered Grid (`30 fps`)

Everything aligns to fixed bands so media, titles, logo, and captions never collide with each other or Reels/Shorts UI overlays.

## Vertical Bands (`SURFACE_MODE = 'soft'` Default — A-10 Standard)

```
y=0      +------------------------------+
y=132    |  Frosted DOSYA / TIMECODE    |   Chrome.tsx (soft frosted pills)
y=356    |  Channel Logo (width 312px)  |   LogoBug.tsx directly above headline
y=518    |  NewsHeadline (no oval pill) |   EditorialCards.tsx / Graphics.tsx
y=655    |  +------------------------+  |
         |  |  HERO WINDOW 1000x562  |  |   Clip.tsx / MediaClip (borderRadius 22)
y=1217   |  +------------------------+  |
y=1236   |  SourceTag / RollingStat     |   Bottom data band
y=1425   |  65px PURE WHITE SUBTITLES   |   Subtitles.tsx (y=1425, #FFFFFF only)
y=1580+  |  Reserved for Reels UI       |   Keep empty
y=1920   +------------------------------+
```

When `SURFACE_MODE = 'brutal'`: `Chrome` switches to full hairlines (`TOP=236`, `BOT=1286`), corner `Tick` brackets, `LogoBug` at `y = 96`, and `Clip` uses `winWidth = 1040`, `winTop = 600`, `borderRadius = 0`.

## Handling `1:1` Square & Vertical Media Without Bottom Clipping

Never squeeze a `1:1` square asset (for example `1000x1000`) into a `16:9` window when important details live near the bottom (cannon barrels, landing gear, tires, nose cones):

- Use **`winWidth={740} winHeight={740} winTop={588} transformOrigin="50% 58%"`**
- Set `NewsHeadline` `top={472}` and `SourceTag` `top={1344}`
- Check `durations.json` from `scripts/contact_sheets.py` for `"orientation": "square_1x1"`.

## Titles & Logo Rules

- **Zero oval kicker pills:** Never draw rounded kicker pills above `NewsHeadline`.
- **Logo placement:** Place `LogoBug` at `y = 356, width = 312` in soft mode (`top` right above headline, below top telemetry pills), not jammed against the extreme top edge.
- **Split Screen (Soft Mode):** Two `880x376` frames at `winTop={562}` and `winTop={954}` (`backdrop={false}` on both) over a shared blurred background, headline at `top={468}`, VS badge centered at `y = 927`.

## Subtitles & Turkish Case Mapping

- Soft mode renders **65px pure white (`#FFFFFF`)** word-timed subtitles (`y = 1425`) with a thick `5px #000000` stroke and shadow, with zero yellow multi-color distractors.
- Always map uppercase via `trUpper` (`i -> İ`, `ı -> I`) before calling `.toLocaleUpperCase('tr-TR')`.
