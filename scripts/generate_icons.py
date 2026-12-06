"""
Generate pure flat-2D KaiOS launcher icons for KaiSalah.

The design is a simple prayer mat with a gold mihrab arch and fringe, plus a
white analog clock. It follows the KaiOS launcher icon guide: 56x56 baseline,
112x112 large, flat solid colors, no gradients or textures, and artwork kept
inside the 44-46px safe area.

Renders a 1024x1024 master SVG, rasterizes via CairoSVG, and exports
transparent-margin PNGs at 56x56, 112x112, and 1024x1024 with Pillow LANCZOS.
"""

import os
import sys
from io import BytesIO
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent

# CairoSVG needs the Homebrew library path on some macOS Python installs.
if sys.platform == "darwin" and "DYLD_FALLBACK_LIBRARY_PATH" not in os.environ:
    for candidate in ("/opt/homebrew/lib", "/usr/local/lib"):
        if Path(candidate, "libcairo.2.dylib").exists():
            os.environ["DYLD_FALLBACK_LIBRARY_PATH"] = candidate
            break
MASTER_SVG_FILENAME = "logo.svg"

MASTER_SIZE: int = 1024
EXPORT_TARGETS: dict[str, int] = {
    "icon-56.png": 56,
    "icon-112.png": 112,
    "icon-1024.png": 1024,
}

COLOR_MAT: str = "#6219d6"
COLOR_MAT_DARK: str = "#4a10a8"
COLOR_GOLD: str = "#f59e0b"
COLOR_WHITE: str = "#ffffff"

# Prayer mat: 672x716 at 1024, or about 37x39 px on the 56 px icon.
MAT_X: int = 176
MAT_Y: int = 148
MAT_W: int = 672
MAT_H: int = 716
MAT_R: int = 44
MAT_RIGHT: int = MAT_X + MAT_W
MAT_BOTTOM: int = MAT_Y + MAT_H

BORDER_X: int = MAT_X + 26
BORDER_Y: int = MAT_Y + 26
BORDER_W: int = MAT_W - 52
BORDER_H: int = MAT_H - 52
BORDER_R: int = 30

FIELD_X: int = MAT_X + 46
FIELD_Y: int = MAT_Y + 46
FIELD_W: int = MAT_W - 92
FIELD_H: int = MAT_H - 92
FIELD_R: int = 22

ARCH_CX: int = 512
ARCH_TOP: int = 226
ARCH_BASE: int = 780
ARCH_LEFT: int = 300
ARCH_RIGHT: int = 724
ARCH_STROKE: int = 20

CLOCK_CX: int = 512
CLOCK_CY: int = 600
CLOCK_R: int = 180
CLOCK_RING: int = 22

TICK_INNER_R: int = 136
TICK_OUTER_R: int = 166
TICK_STROKE: int = 20

HOUR_HAND_LENGTH: int = 92
MINUTE_HAND_LENGTH: int = 132
HOUR_STROKE: int = 28
MINUTE_STROKE: int = 22
CENTER_DOT_R: int = 24

FRINGE_BAR_Y: int = MAT_BOTTOM - 22
FRINGE_BAR_H: int = 24
FRINGE_TASSEL_W: int = 34
FRINGE_TASSEL_H: int = 40
FRINGE_TASSEL_GAP: int = 108
FRINGE_TASSELS: int = 5


def build_mat_path() -> str:
    """Return the rounded prayer-mat silhouette."""
    return (
        f"M {MAT_X + MAT_R} {MAT_Y} "
        f"L {MAT_RIGHT - MAT_R} {MAT_Y} "
        f"A {MAT_R} {MAT_R} 0 0 1 {MAT_RIGHT} {MAT_Y + MAT_R} "
        f"L {MAT_RIGHT} {MAT_BOTTOM - MAT_R} "
        f"A {MAT_R} {MAT_R} 0 0 1 {MAT_RIGHT - MAT_R} {MAT_BOTTOM} "
        f"L {MAT_X + MAT_R} {MAT_BOTTOM} "
        f"A {MAT_R} {MAT_R} 0 0 1 {MAT_X} {MAT_BOTTOM - MAT_R} "
        f"L {MAT_X} {MAT_Y + MAT_R} "
        f"A {MAT_R} {MAT_R} 0 0 1 {MAT_X + MAT_R} {MAT_Y} Z"
    )


def build_arch_path() -> str:
    """Return the pointed mihrab arch above the clock."""
    return (
        f"M {ARCH_LEFT} {ARCH_BASE} "
        f"L {ARCH_LEFT} 360 "
        f"Q {ARCH_LEFT} 250 {ARCH_CX} {ARCH_TOP} "
        f"Q {ARCH_RIGHT} 250 {ARCH_RIGHT} 360 "
        f"L {ARCH_RIGHT} {ARCH_BASE}"
    )


def build_fringe_bar_path() -> str:
    """Return the gold fringe rail at the bottom of the mat."""
    return (
        f"M {BORDER_X} {FRINGE_BAR_Y + FRINGE_BAR_H / 2} "
        f"L {BORDER_X + BORDER_W} {FRINGE_BAR_Y + FRINGE_BAR_H / 2}"
    )


def tick_line(angle_degrees: float) -> tuple[float, float, float, float]:
    """Return a cardinal tick line from inner to outer radius."""
    import math

    radians = math.radians(angle_degrees)
    x1 = CLOCK_CX + math.sin(radians) * TICK_INNER_R
    y1 = CLOCK_CY - math.cos(radians) * TICK_INNER_R
    x2 = CLOCK_CX + math.sin(radians) * TICK_OUTER_R
    y2 = CLOCK_CY - math.cos(radians) * TICK_OUTER_R
    return x1, y1, x2, y2


def hand_end(angle_degrees: float, length: int) -> tuple[float, float]:
    """Return the endpoint of a clock hand."""
    import math

    radians = math.radians(angle_degrees)
    return (
        CLOCK_CX + math.sin(radians) * length,
        CLOCK_CY - math.cos(radians) * length,
    )


def build_master_svg() -> str:
    """Generate the complete 1024x1024 flat-2D SVG markup."""
    mat_path = build_mat_path()
    arch_path = build_arch_path()
    fringe_bar = build_fringe_bar_path()
    ticks = "\n".join(
        f'  <line x1="{x1:g}" y1="{y1:g}" x2="{x2:g}" y2="{y2:g}" '
        f'stroke="{COLOR_MAT_DARK}" stroke-width="{TICK_STROKE}" '
        f'stroke-linecap="round" />'
        for x1, y1, x2, y2 in (
            tick_line(0),
            tick_line(90),
            tick_line(180),
            tick_line(270),
        )
    )

    hour_x, hour_y = hand_end(300, HOUR_HAND_LENGTH)
    minute_x, minute_y = hand_end(60, MINUTE_HAND_LENGTH)

    first_tassel_cx = CLOCK_CX - (FRINGE_TASSELS - 1) * FRINGE_TASSEL_GAP / 2
    tassels = "\n".join(
        f'  <rect x="{first_tassel_cx + i * FRINGE_TASSEL_GAP - FRINGE_TASSEL_W / 2:g}" '
        f'y="{MAT_BOTTOM - 6}" width="{FRINGE_TASSEL_W}" '
        f'height="{FRINGE_TASSEL_H}" rx="{FRINGE_TASSEL_W / 2:g}" '
        f'fill="{COLOR_GOLD}" />'
        for i in range(FRINGE_TASSELS)
    )

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
     width="{MASTER_SIZE}"
     height="{MASTER_SIZE}"
     viewBox="0 0 {MASTER_SIZE} {MASTER_SIZE}">
  <!-- Prayer mat body -->
  <path d="{mat_path}" fill="{COLOR_MAT}" />

  <!-- Flat inner field and gold border -->
  <rect x="{FIELD_X}" y="{FIELD_Y}" width="{FIELD_W}" height="{FIELD_H}"
        rx="{FIELD_R}" fill="{COLOR_MAT_DARK}" />
  <rect x="{BORDER_X}" y="{BORDER_Y}" width="{BORDER_W}" height="{BORDER_H}"
        rx="{BORDER_R}" fill="none" stroke="{COLOR_GOLD}"
        stroke-width="18" />

  <!-- Mihrab arch -->
  <path d="{arch_path}" fill="none" stroke="{COLOR_GOLD}"
        stroke-width="{ARCH_STROKE}" stroke-linecap="round"
        stroke-linejoin="round" />

  <!-- Analog clock -->
  <circle cx="{CLOCK_CX}" cy="{CLOCK_CY}" r="{CLOCK_R}"
          fill="{COLOR_WHITE}" stroke="{COLOR_GOLD}"
          stroke-width="{CLOCK_RING}" />
{ticks}
  <line x1="{CLOCK_CX}" y1="{CLOCK_CY}" x2="{hour_x:g}" y2="{hour_y:g}"
        stroke="{COLOR_MAT_DARK}" stroke-width="{HOUR_STROKE}"
        stroke-linecap="round" />
  <line x1="{CLOCK_CX}" y1="{CLOCK_CY}" x2="{minute_x:g}" y2="{minute_y:g}"
        stroke="{COLOR_MAT_DARK}" stroke-width="{MINUTE_STROKE}"
        stroke-linecap="round" />
  <circle cx="{CLOCK_CX}" cy="{CLOCK_CY}" r="{CENTER_DOT_R}"
          fill="{COLOR_GOLD}" />

  <!-- Fringe -->
  <path d="{fringe_bar}" fill="none" stroke="{COLOR_GOLD}"
        stroke-width="{FRINGE_BAR_H}" stroke-linecap="round" />
{tassels}
</svg>
"""


def generate_icons(output_dir: Path = ROOT_DIR / "icons") -> None:
    """Save the master SVG and export the launcher/store PNGs."""
    try:
        import cairosvg
    except OSError as error:
        raise SystemExit(
            "CairoSVG could not load the system Cairo library. "
            "Install Cairo (for example: brew install cairo) and retry. "
            "On macOS with Homebrew, you can also set "
            "DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib."
        ) from error
    from PIL import Image

    output_dir.mkdir(parents=True, exist_ok=True)
    svg_text = build_master_svg()
    (output_dir / MASTER_SVG_FILENAME).write_text(svg_text, encoding="utf-8")
    svg_bytes = svg_text.encode("utf-8")

    master_png_bytes = cairosvg.svg2png(
        bytestring=svg_bytes,
        output_width=MASTER_SIZE,
        output_height=MASTER_SIZE,
    )

    with Image.open(BytesIO(master_png_bytes)) as master_img:
        master_rgba = master_img.convert("RGBA")
        for filename, target_size in EXPORT_TARGETS.items():
            resized = master_rgba.resize(
                (target_size, target_size),
                resample=Image.Resampling.LANCZOS,
            )
            resized.save(output_dir / filename, format="PNG", optimize=True)


if __name__ == "__main__":
    generate_icons()
