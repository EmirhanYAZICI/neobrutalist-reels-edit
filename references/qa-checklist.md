# QA Before Export

Run `scripts/check_overruns.py`, `npm run typecheck`, `python -m unittest discover -s tests -v`, and `scripts/verify_edit.py`, then inspect `out/sheet.png` by eye:

- [ ] **Audio Voice-Forward:** Voiceover measures around `-15.5 LUFS`; BOTH music (`-36..-39 LUFS`) and SFX (`-30..-32 LUFS`) are sidechain-ducked under speech. Final master hits `-16.0 +/- 1.0 LUFS` and `True Peak <= -4.0 dBTP`.
- [ ] **Frame 0 Crispness:** First frame opens cleanly at full opacity (`inType="none" inFrames={0}`), never a black frame or fade-in lag.
- [ ] **`1:1` Media Integrity:** Square photos preserve their full bottom region (`740x740` centered) — no cropped nose cannons, gear, or lower parts.
- [ ] **Logo Placement & Headlines:** In soft mode, logo sits at `top: 356px` cleanly above the headline band; zero oval `kicker` pills appear above headings.
- [ ] **Pro Screen Hygiene:** Zero internal tool/skill names (`TEARDOWN`, `REMOTION`, `AI`, `SKILL`, `SCRIPT`) appear anywhere in UI labels or 3D cutaway captions; only clean labels (`KESİT // 01..04`) are rendered.
- [ ] **No Recycled Payoff Footage:** Hero strike/explosion clips appear at most once in the timeline.
- [ ] **Subtitles:** Soft mode renders pure `#FFFFFF` `65px` Impact Turkish-uppercase (`i -> İ`, `ı -> I`) at `y = 1425` matching Whisper word timestamps with zero ASR typos.
- [ ] **Zero Frozen or Black Spans:** `verify_edit.py` returns `VERDICT: PASS`.
- [ ] **Repo Hygiene:** Zero AI watermarks (`Co-Authored-By`, `Generated with`), zero UTF-8 BOM (`\ufeff`), zero invisible Unicode (`\u200b`, etc.).
