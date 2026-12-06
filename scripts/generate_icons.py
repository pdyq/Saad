"""
Generate pure flat-2D KaiOS launcher icons for KaiSalah.

The design is a bright mihrab-arch silhouette with a flat dark-purple recessed
inner arch, a large white analog clock at 10:10, a gold center hub, and a small
gold finial at the apex. It follows the KaiOS launcher guide: 56x56 baseline,
112x112 large, flat solid fills, no gradients or textures, and artwork kept
inside the launcher safe area.

Renders a 1024x1024 master SVG, rasterizes via CairoSVG, and exports
transparent-margin PNGs at 56x56, 112x112, and 1024x1024 with Pillow LANCZOS.
"""

import math
import os
import sys
from io import BytesIO
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
MASTER_SVG_FILENAME = "logo.svg"

# CairoSVG needs the Homebrew library path on some macOS Python installs.
if sys.platform == "darwin" and "DYLD_FALLBACK_LIBRARY_PATH" not in os.environ:
    for candidate in ("/opt/homebrew/lib", "/usr/local/lib"):
        if Path(candidate, "libcairo.2.dylib").exists():
            os.environ["DYLD_FALLBACK_LIBRARY_PATH"] = candidate
            break

MASTER_SIZE: int = 1024
EXPORT_TARGETS: dict[str, int] = {
    "icon-56.png": 56,
    "icon-112.png": 112,
    "icon-1024.png": 1024,
}

COLOR_ARCH: str = "#6219d6"
COLOR_INNER: str = "#4a10a8"
COLOR_CLOCK: str = "#ffffff"
COLOR_GOLD: str = "#f59e0b"

ARCH_LEFT: int = 156
ARCH_RIGHT: int = 868
ARCH_APEX_X: int = 512
ARCH_APEX_Y: int = 100
ARCH_CONTROL_Y: int = 210
ARCH_SHOULDER_Y: int = 380
ARCH_BASE_Y: int = 890

INNER_LEFT: int = 204
INNER_RIGHT: int = 820
INNER_APEX_Y: int = 148
INNER_CONTROL_Y: int = 255
INNER_SHOULDER_Y: int = 400
INNER_BASE_Y: int = 842

FINIAL_LEFT: int = 494
FINIAL_RIGHT: int = 530
FINIAL_TOP_Y: int = 48
FINIAL_CONTROL_Y: int = 56
FINIAL_SHOULDER_Y: int = 72
FINIAL_BASE_Y: int = 100

CLOCK_CX: int = 512
CLOCK_CY: int = 560
CLOCK_R: int = 210

HOUR_LENGTH: int = 120
MINUTE_LENGTH: int = 180
HOUR_STROKE: int = 32
MINUTE_STROKE: int = 26
HUB_R: int = 26

ARTWORK_OFFSET_Y: int = 43


def build_outer_arch_path() -> str:
    """Return the bright outer mihrab-arch silhouette."""
    return (
        f"M {ARCH_LEFT} {ARCH_BASE_Y} "
        f"L {ARCH_LEFT} {ARCH_SHOULDER_Y} "
        f"Q {ARCH_LEFT} {ARCH_CONTROL_Y} {ARCH_APEX_X} {ARCH_APEX_Y} "
        f"Q {ARCH_RIGHT} {ARCH_CONTROL_Y} {ARCH_RIGHT} {ARCH_SHOULDER_Y} "
        f"L {ARCH_RIGHT} {ARCH_BASE_Y} Z"
    )


def build_inner_arch_path() -> str:
    """Return the dark recessed inner arch."""
    return (
        f"M {INNER_LEFT} {INNER_BASE_Y} "
        f"L {INNER_LEFT} {INNER_SHOULDER_Y} "
        f"Q {INNER_LEFT} {INNER_CONTROL_Y} {ARCH_APEX_X} {INNER_APEX_Y} "
        f"Q {INNER_RIGHT} {INNER_CONTROL_Y} {INNER_RIGHT} {INNER_SHOULDER_Y} "
        f"L {INNER_RIGHT} {INNER_BASE_Y} Z"
    )


def build_finial_path() -> str:
    """Return the tapered gold finial above the arch apex."""
    return (
        f"M {FINIAL_LEFT} {FINIAL_BASE_Y} "
        f"L {FINIAL_LEFT} {FINIAL_SHOULDER_Y} "
        f"Q {FINIAL_LEFT} {FINIAL_CONTROL_Y} {ARCH_APEX_X} {FINIAL_TOP_Y} "
        f"Q {FINIAL_RIGHT} {FINIAL_CONTROL_Y} {FINIAL_RIGHT} {FINIAL_SHOULDER_Y} "
        f"L {FINIAL_RIGHT} {FINIAL_BASE_Y} Z"
    )


def hand_end(angle_degrees: float, length: int) -> tuple[float, float]:
    """Return the endpoint of a clock hand."""
    radians = math.radians(angle_degrees)
    return (
        CLOCK_CX + math.sin(radians) * length,
        CLOCK_CY - math.cos(radians) * length,
    )


def build_master_svg() -> str:
    """Generate the complete 1024x1024 flat-2D SVG markup."""
    outer_arch = build_outer_arch_path()
    inner_arch = build_inner_arch_path()
    finial = build_finial_path()
    hour_x, hour_y = hand_end(300, HOUR_LENGTH)
    minute_x, minute_y = hand_end(60, MINUTE_LENGTH)

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
     width="{MASTER_SIZE}"
     height="{MASTER_SIZE}"
     viewBox="0 0 {MASTER_SIZE} {MASTER_SIZE}">
  <g transform="translate(0 {ARTWORK_OFFSET_Y})">
    <path d="{finial}" fill="{COLOR_GOLD}" />
    <path d="{outer_arch}" fill="{COLOR_ARCH}" />
    <path d="{inner_arch}" fill="{COLOR_INNER}" />
    <circle cx="{CLOCK_CX}" cy="{CLOCK_CY}" r="{CLOCK_R}"
            fill="{COLOR_CLOCK}" />
    <line x1="{CLOCK_CX}" y1="{CLOCK_CY}" x2="{hour_x:g}" y2="{hour_y:g}"
          stroke="{COLOR_INNER}" stroke-width="{HOUR_STROKE}"
          stroke-linecap="round" />
    <line x1="{CLOCK_CX}" y1="{CLOCK_CY}" x2="{minute_x:g}" y2="{minute_y:g}"
          stroke="{COLOR_INNER}" stroke-width="{MINUTE_STROKE}"
          stroke-linecap="round" />
    <circle cx="{CLOCK_CX}" cy="{CLOCK_CY}" r="{HUB_R}"
            fill="{COLOR_GOLD}" />
  </g>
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
