#!/usr/bin/env python3
"""Package KaiSalah into ../kaisalah.zip with app files at the archive root."""

from __future__ import annotations

import argparse
import os
import shutil
import tempfile
import zipfile
from pathlib import Path

EXCLUDED_NAMES = {
    "build.py",
    "Thumbs.db",
    "__pycache__",
}


def should_exclude(rel_path: Path) -> bool:
    """Return True for build metadata, hidden files, and zip archives."""
    for part in rel_path.parts:
        if part.startswith(".") or part in EXCLUDED_NAMES:
            return True
    if rel_path.suffix.lower() in {".zip", ".pyc"}:
        return True
    return False


def collect_files(root: Path) -> list[Path]:
    """Collect sorted app files relative to the KaiSalah root directory."""
    files: list[Path] = []
    for path in sorted(root.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(root)
        if not should_exclude(rel):
            files.append(rel)
    return files


def build_zip(root: Path, destination: Path) -> list[Path]:
    """Zip app files inside root (at zip root) and move the archive to destination."""
    files = collect_files(root)
    if not files:
        raise RuntimeError(f"No app files found to package in {root}")

    destination.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(dir=root, prefix=".kaisalah-build-", suffix=".zip")
    os.close(fd)
    tmp_path = Path(tmp_name)

    try:
        with zipfile.ZipFile(tmp_path, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
            for rel in files:
                zf.write(root / rel, arcname=rel.as_posix())
        shutil.move(str(tmp_path), str(destination))
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink()
        raise

    return files


def main() -> None:
    root = Path(__file__).resolve().parent
    default_dest = root.parent / "kaisalah.zip"

    parser = argparse.ArgumentParser(
        description="Zip KaiSalah app files at archive root and move to ../kaisalah.zip."
    )
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        default=default_dest,
        help=f"Output zip path (default: {default_dest})",
    )
    args = parser.parse_args()

    dest = args.output.resolve()
    files = build_zip(root, dest)
    size_kb = dest.stat().st_size / 1024
    print(f"Built {dest} ({len(files)} files, {size_kb:.1f} KiB):")
    for rel in files:
        print(f"  - {rel.as_posix()}")


if __name__ == "__main__":
    main()
