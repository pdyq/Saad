# Design assets

> **Ethical disclosure:** Saad is completely vibe-coded with AI assistance. Review the source, behavior, and third-party licensing before relying on it for production or religious use.

## Launcher icons

`generate_icons.py` resizes the supplied master PNG at `icons/logo.png` into the two KaiOS launcher assets:

- `icons/logo.png` — master PNG source (1024×1024)
- `icons/icon-56.png` — KaiOS baseline icon
- `icons/icon-112.png` — KaiOS large icon

The design follows the KaiOS launcher icon guide:

- 56×56 baseline and 112×112 large icon.
- Flat 2D shapes with solid fills only; no gradients, textures, glow, or shadows.
- Artwork kept inside the launcher safe area, following the 44–46px sizing guidance.
- Opaque icon artwork with transparent margins, matching the existing Saad/KaiMushaf launcher treatment.

The supplied Saad mark is already flat artwork with transparent margins. The generator only resizes it with Pillow LANCZOS; it does not render or retain an SVG master.

## Requirements

- Python 3
- [Pillow](https://python-pillow.org/)

```sh
python3 -m pip install Pillow
```

Run from the repository root:

```sh
python3 scripts/generate_icons.py
```
