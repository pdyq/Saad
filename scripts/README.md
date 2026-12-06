# Design assets

> **Ethical disclosure:** KaiSalah is completely vibe-coded with AI assistance. Review the source, behavior, and third-party licensing before relying on it for production or religious use.

## Launcher icons

`generate_icons.py` renders one 1024×1024 flat-2D master SVG and exports the KaiOS launcher assets:

- `icons/logo.svg` — master vector source
- `icons/icon-56.png` — KaiOS baseline icon
- `icons/icon-112.png` — KaiOS large icon
- `icons/icon-1024.png` — store/social master PNG

The design follows the KaiOS launcher icon guide:

- 56×56 baseline and 112×112 large icon.
- Flat 2D shapes with solid fills only; no gradients, textures, glow, or shadows.
- Artwork kept inside the launcher safe area, following the 44–46px sizing guidance.
- Opaque icon artwork with transparent margins, matching the existing KaiSalah/KaiMushaf launcher treatment.

The motif is a bright mihrab arch with a flat dark-purple recessed inner arch, carrying a large white 10:10 analog clock, a single gold center hub, and a small gold apex finial. It has no border, fringe, tick marks, gradients, ring, or shadows.

## Requirements

- Python 3
- [CairoSVG](https://cairosvg.org/)
- [Pillow](https://python-pillow.org/)
- System Cairo

```sh
python3 -m pip install cairosvg Pillow
brew install cairo
```

On macOS with Homebrew Cairo, CairoSVG may need the Homebrew library path:

```sh
DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib python3 scripts/generate_icons.py
```

Run from the repository root:

```sh
python3 scripts/generate_icons.py
```
