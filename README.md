# neobrutalist-reels-edit

Türkçe seslendirmeye kelime bazında senkronlu, `1080×1920` (`30 fps`) dikey Reels/Shorts kurgusu üreten uçtan uca Remotion + FFmpeg + Whisper üretim kiti ve 8 temalı tasarım sistemi.

Hem **A-10 Thunderbolt II Soft-Taktiksel Premiere** standardını (`SURFACE_MODE = 'soft'`, varsayılan) hem de klasik yüksek kontrastlı **Neobrutalist** modu (`SURFACE_MODE = 'brutal'`) destekler.

## Özellikler

- **8 Hazır Renk & Doku Teması:** `tactical`, `midnight`, `stadium`, `inferno`, `acidlab`, `mono`, `royal`, `arctic` (`src/config.ts` içinden tek satırda değişir).
- **Soft-Taktiksel Premiere Standardı (`SURFACE_MODE = 'soft'`):**
  - Yumuşak çerçeveler (`borderRadius: 22`), buzlu cam başlık ve telemetri hapları, ekran içi araç etiketi (`TEARDOWN`, `AI`, `SKILL`) sızıntısı sıfır.
  - Başlıkların üzerinde oval `kicker` rozeti yoktur; kanal logosu `top: 356px` konumunda doğrudan başlık bandının üzerinde durur.
  - `TransitionSlot` ile hareket bulanıklıklı `whipLeft`, `zoomIn`, `zoomOut`, `slideUp`, `wipeRight` geçişleri ve `Easing.inOut(Easing.sin)` Ken Burns.
- **Kare (`1:1`) & Görsel Ağırlıklı Kurgu:** `contact_sheets.py` görsellerin en-boy oranını otomatik sınıflandırır; `isImage` desteği sayesinde yalnızca fotoğraflarla bile dinamik split-screen, freeze-frame `?` ve veri sayaçları üretilir.
- **`.glb` 3D Model Kesit Kiti:** `template/3d_scenes/` ile X-Ray / patlatılmış 3D kesit sahneleri `KESİT // 01..04` etiketleriyle `1040×680` `30 fps` olarak deterministik render edilir.
- **Seslendirme Öncelikli Çift Sidechain Mastering (`mix_audio.py`):**
  - Seslendirme `-15.5 LUFS` ile her zaman en önde, müzik (`-36..-39 LUFS`) ve SFX (`-30..-32 LUFS`) konuşma altında sidechain ile bastırılmış.
  - `--dry-run` ile konfigürasyon ve SFX dosya doğrulaması, final master `-15.8 LUFS` / `<= -4.5 dBTP`.
- **Saf Beyaz Türkçe Altyazı (`Subtitles.tsx`):** `faster-whisper` kelime zamanlamasına bağlı `65px` saf beyaz (`#FFFFFF`) altyazı ve doğru `i → İ` / `ı → I` dönüşümü (`SUB_BLOCKS` ve `SUBS` uyumlu).

## Dizin Yapısı

```text
neobrutalist-reels-edit/
├── SKILL.md
├── README.md
├── references/
│   ├── audio.md
│   ├── image-heavy-and-glb.md
│   ├── layout.md
│   ├── pacing.md
│   └── qa-checklist.md
├── scripts/
│   ├── build_subtitles.py
│   ├── check_overruns.py
│   ├── contact_sheets.py
│   ├── cut_clips.py
│   ├── fetch_sfx.py
│   ├── mix_audio.py
│   ├── transcribe.py
│   └── verify_edit.py
├── tests/
└── template/
    ├── package.json
    ├── remotion.config.ts
    ├── tsconfig.json
    ├── 3d_scenes/
    └── src/
        ├── config.ts
        ├── theme.ts
        ├── themes.ts
        ├── Main.tsx
        ├── Root.tsx
        ├── data/subtitles.ts
        ├── scenes/Scenes.tsx
        └── components/
            ├── Chrome.tsx
            ├── Clip.tsx
            ├── EditorialCards.tsx
            ├── Fx.tsx
            ├── Graphics.tsx
            ├── LogoBug.tsx
            ├── Subtitles.tsx
            └── Transitions.tsx
```

## Kurulum ve Hızlı Başlangıç

1. **Bağımlılıklar:** Node.js 18+, Python 3.10+ (`faster-whisper`), FFmpeg / FFprobe (`PATH` üzerinde).
2. **Şablon Kurulumu:** `template/` içinde `npm install` çalıştırın.
3. **Altyazı ve Klipler:**
   ```bash
   python scripts/contact_sheets.py "<medya_klasoru>" sheets
   python scripts/transcribe.py "voice.mp3" transcript.json "terimler" --language=tr
   python scripts/build_subtitles.py transcript.json template/src/data/subtitles.ts --fix fixes.json
   python scripts/check_overruns.py template/src/scenes/Scenes.tsx template/public/clips --fps 30
   ```
4. **Test ve Doğrulama:**
   ```bash
   python -m unittest discover -s tests -v
   cd template && npm run typecheck
   ```
