# Design assets

> **Ethical disclosure:** Saad is completely vibe-coded with AI assistance. Review the source, behavior, and third-party licensing before relying on it for production or religious use.

## Launcher icons

`generate_icons.py` rasterises the vector master at `icons/Saad.svg` and exports the KaiOS launcher assets:

- `icons/Saad.svg` — master SVG (1024×1024, transparent background, flat solid fills)
- `icons/icon-1024.png` — 1024×1024 PNG master rendered from the SVG (documentation/store art only)
- `icons/icon-56.png` — KaiOS baseline icon (bundled in the app package)
- `icons/icon-112.png` — KaiOS large icon (bundled in the app package)

Only the 56×56 and 112×112 PNGs are packaged for KaiOS; the SVG and the 1024×1024 PNG are repository assets and are excluded from the ZIP.

The design follows the KaiOS launcher icon guide:

- 56×56 baseline and 112×112 large icon.
- Flat 2D shapes with solid fills only; no gradients, textures, glow, or shadows.
- Transparent margins around the artwork, so the launcher background shows through.

## Requirements

- Python 3
- [Pillow](https://python-pillow.org/) — used for the LANCZOS downsample
- One SVG rasteriser, tried in this order:
  1. `rsvg-convert` (librsvg)
  2. `cairosvg` (Python package, needs libcairo)
  3. Chrome, Chromium, or Brave headless

```sh
python3 -m pip install Pillow
```

Run from the repository root:

```sh
python3 scripts/generate_icons.py
```

The generator fails loudly if no rasteriser is available. On macOS with Google Chrome installed, headless Chrome is used automatically; no extra setup is needed.
