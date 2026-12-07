"""
Generate KaiOS launcher icons for Saad from the vector master.

The master artwork lives at icons/Saad.svg: a 1024x1024 canvas with a
transparent background and flat, solid fills. The generator rasterises that SVG
at its native 1024x1024 (icons/icon-1024.png), then downsamples the master with
Pillow LANCZOS to the two launcher sizes the app ships: 56x56 and 112x112. Only
icon-56.png and icon-112.png are bundled in the app package; the 1024x1024 PNG
is a local/README asset.
"""

from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT_DIR = Path(__file__).resolve().parent.parent
SOURCE_SVG = ROOT_DIR / "icons" / "Saad.svg"
MASTER_SIZE = 1024

EXPORT_TARGETS: dict[str, int] = {
    "icon-1024.png": 1024,
    "icon-112.png": 112,
    "icon-56.png": 56,
}


def _chrome_candidates() -> list[Path]:
    """Return Chrome/Chromium executables that can screenshot an SVG."""
    candidates: list[Path] = []
    if sys.platform == "darwin":
        for name in ("Google Chrome", "Chromium", "Brave Browser"):
            candidate = Path("/Applications") / f"{name}.app" / "Contents" / "MacOS" / name
            if candidate.is_file():
                candidates.append(candidate)
    for name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "brave-browser"):
        found = shutil.which(name)
        if found:
            candidates.append(Path(found))
    return candidates


def _rasterize_with_rsvg_convert(svg_path: Path, size: int, out_path: Path) -> None:
    executable = shutil.which("rsvg-convert")
    if executable is None:
        raise FileNotFoundError("rsvg-convert not found")
    subprocess.run(
        [executable, "--width", str(size), "--height", str(size), "--output", str(out_path), str(svg_path)],
        check=True,
        capture_output=True,
    )


def _rasterize_with_cairosvg(svg_path: Path, size: int, out_path: Path) -> None:
    import cairosvg  # type: ignore[import-not-found]

    cairosvg.svg2png(
        url=str(svg_path),
        write_to=str(out_path),
        output_width=size,
        output_height=size,
    )


def _rasterize_with_chrome(svg_path: Path, size: int, out_path: Path) -> None:
    errors: list[str] = []
    for chrome in _chrome_candidates():
        with tempfile.TemporaryDirectory(prefix="saad-icons-") as profile:
            command = [
                str(chrome),
                "--headless=new",
                "--disable-gpu",
                "--no-sandbox",
                "--disable-breakpad",
                "--no-first-run",
                "--no-default-browser-check",
                "--hide-scrollbars",
                "--force-device-scale-factor=1",
                "--default-background-color=00000000",
                f"--window-size={size},{size}",
                f"--user-data-dir={profile}",
                f"--screenshot={out_path}",
                svg_path.as_uri(),
            ]
            result = subprocess.run(command, capture_output=True, text=True)
        if result.returncode == 0 and out_path.is_file():
            return
        errors.append(f"{chrome}: {result.stderr.strip()[:200]}")
    raise RuntimeError("Chrome rasterisation failed: " + "; ".join(errors))


def rasterize_master(svg_path: Path, out_path: Path) -> None:
    """Render the SVG master to a transparent 1024x1024 PNG."""
    if not svg_path.is_file():
        raise SystemExit(f"Missing master SVG: {svg_path}")

    rasterizers = (
        ("rsvg-convert", _rasterize_with_rsvg_convert),
        ("cairosvg", _rasterize_with_cairosvg),
        ("Chrome", _rasterize_with_chrome),
    )
    failures: list[str] = []
    for label, rasterize in rasterizers:
        try:
            rasterize(svg_path, MASTER_SIZE, out_path)
        except (FileNotFoundError, ImportError, OSError, RuntimeError, subprocess.CalledProcessError) as error:
            failures.append(f"{label}: {error}")
            continue
        if out_path.is_file():
            return
        failures.append(f"{label}: produced no output")

    raise SystemExit(
        "Could not rasterise the master SVG. Install rsvg-convert, cairosvg, or Chrome/Chromium.\n"
        + "\n".join(failures)
    )


def generate_icons(output_dir: Path = ROOT_DIR / "icons") -> None:
    """Render the SVG master, then export the launcher sizes."""
    output_dir.mkdir(parents=True, exist_ok=True)
    master_png = output_dir / "icon-1024.png"

    rasterize_master(SOURCE_SVG, master_png)

    with Image.open(master_png) as master:
        master_rgba = master.convert("RGBA")
        if master_rgba.size != (MASTER_SIZE, MASTER_SIZE):
            raise SystemExit(f"Master PNG is {master_rgba.size}, expected {MASTER_SIZE}x{MASTER_SIZE}")
        for filename, target_size in EXPORT_TARGETS.items():
            if target_size == MASTER_SIZE:
                continue
            resized = master_rgba.resize(
                (target_size, target_size),
                resample=Image.Resampling.LANCZOS,
            )
            resized.save(output_dir / filename, format="PNG", optimize=True)


if __name__ == "__main__":
    generate_icons()
