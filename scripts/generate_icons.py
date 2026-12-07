"""
Generate KaiOS launcher icons for Saad from the supplied master PNG.

The master artwork lives at icons/logo.png. It is exported at the two launcher
sizes used by the app: 56x56 and 112x112. The source keeps its transparent
margins, flat fills, and safe-area composition; no vector source is generated.
"""

from pathlib import Path

from PIL import Image

ROOT_DIR = Path(__file__).resolve().parent.parent
SOURCE_IMAGE = ROOT_DIR / "icons" / "logo.png"

EXPORT_TARGETS: dict[str, int] = {
    "icon-56.png": 56,
    "icon-112.png": 112,
}


def generate_icons(output_dir: Path = ROOT_DIR / "icons") -> None:
    """Resize the master PNG into the KaiOS launcher assets."""
    if not SOURCE_IMAGE.is_file():
        raise SystemExit(f"Missing master logo: {SOURCE_IMAGE}")

    output_dir.mkdir(parents=True, exist_ok=True)

    with Image.open(SOURCE_IMAGE) as source:
        master_rgba = source.convert("RGBA")
        for filename, target_size in EXPORT_TARGETS.items():
            resized = master_rgba.resize(
                (target_size, target_size),
                resample=Image.Resampling.LANCZOS,
            )
            resized.save(output_dir / filename, format="PNG", optimize=True)


if __name__ == "__main__":
    generate_icons()
