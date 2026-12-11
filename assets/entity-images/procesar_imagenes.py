#!/usr/bin/env python3
"""Procesa las imágenes precargadas de KumbiaTag (sellos, vocalistas y grupos).

Lee los originales que el propietario deja en ``inbox/publishers/``,
``inbox/singers/`` e ``inbox/groups/`` (un archivo por entidad, nombrado con
el nombre exacto; vocalista y grupo son entidades distintas con su foto),
los centra en cuadrado, los reduce a 512 px y los guarda como WebP en
``processed/`` con el mismo esquema de nombres que usa la app en Rust
(``slug-hashFNV1a.webp``). Al final escribe ``manifest.json`` con la clave
exacta, el tipo, el archivo, su sha256 y su tamaño.

Uso:
    python procesar_imagenes.py
    python procesar_imagenes.py --fuente "escaneos propios"
"""

import argparse
import csv
import hashlib
import json
import sys
import unicodedata
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
INBOX = ROOT / "inbox"
PROCESSED = ROOT / "processed"
SIZE = 512
QUALITY = 78
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}


def normalize_key(value: str) -> str:
    """Clave de comparación: sin acentos, en minúsculas y sin puntuación."""
    decomposed = unicodedata.normalize("NFD", value)
    without_marks = "".join(c for c in decomposed if unicodedata.category(c) != "Mn")
    lowered = without_marks.lower()
    cleaned = "".join(c if c.isalnum() else " " for c in lowered)
    return " ".join(cleaned.split())


def fnv1a64(value: str) -> int:
    """Réplica del FNV-1a de 64 bits de ``commands/artists.rs``."""
    result = 0xCBF29CE484222325
    for byte in value.encode("utf-8"):
        result ^= byte
        result = (result * 0x100000001B3) & 0xFFFFFFFFFFFFFFFF
    return result


def artist_slug(name: str) -> str:
    """Réplica del slug de ``commands/artists.rs``."""
    slug = ""
    for ch in name:
        if ch.isascii() and ch.isalnum():
            slug += ch.lower()
        elif slug and not slug.endswith("-"):
            slug += "-"
        if len(slug) >= 40:
            break
    trimmed = slug.strip("-")
    return trimmed or "artist"


def load_keys(csv_name: str) -> list[str]:
    path = ROOT / csv_name
    if not path.exists():
        return []
    with path.open(encoding="utf-8", newline="") as fh:
        return [row["key"] for row in csv.DictReader(fh) if row.get("key")]


def center_square(image: Image.Image) -> Image.Image:
    width, height = image.size
    side = min(width, height)
    left = (width - side) // 2
    top = (height - side) // 2
    return image.crop((left, top, left + side, top + side))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--fuente",
        default="aportada por el propietario",
        help="Texto de origen que quedará en el manifiesto (source).",
    )
    args = parser.parse_args()

    # Vocalista (singer) y grupo (group) son entidades distintas: cada una
    # con su inventario, su carpeta y su foto. Nunca comparten imagen,
    # ni siquiera cuando el nombre coincide.
    groups = {
        "publisher": ("sellos.csv", INBOX / "publishers"),
        "singer": ("cantantes.csv", INBOX / "singers"),
        "group": ("grupos.csv", INBOX / "groups"),
    }

    entries: list[dict] = []
    problems: list[str] = []

    for kind, (csv_name, inbox_dir) in groups.items():
        keys = load_keys(csv_name)
        by_normalized: dict[str, str] = {}
        for key in keys:
            by_normalized.setdefault(normalize_key(key), key)

        out_dir = PROCESSED / kind
        out_dir.mkdir(parents=True, exist_ok=True)

        files = (
            [p for p in inbox_dir.iterdir() if p.suffix.lower() in EXTENSIONS]
            if inbox_dir.exists()
            else []
        )
        matched_keys: set[str] = set()

        for src in sorted(files):
            exact_key = by_normalized.get(normalize_key(src.stem))
            if exact_key is None:
                problems.append(f"sin coincidencia en inventario: {src.name}")
                continue
            if exact_key in matched_keys:
                problems.append(f"duplicado, se conserva el primero: {src.name}")
                continue
            matched_keys.add(exact_key)

            try:
                with Image.open(src) as image:
                    square = center_square(image.convert("RGB")).resize(
                        (SIZE, SIZE), Image.LANCZOS
                    )
                    filename = f"{artist_slug(exact_key)}-{fnv1a64(exact_key):016x}.webp"
                    dest = out_dir / filename
                    square.save(dest, "WEBP", quality=QUALITY, method=6)
            except Exception as exc:  # noqa: BLE001 - se reporta y se sigue
                problems.append(f"no se pudo procesar {src.name}: {exc}")
                continue

            data = dest.read_bytes()
            entries.append(
                {
                    "key": exact_key,
                    "type": kind,
                    "file": f"{kind}/{filename}",
                    "sha256": hashlib.sha256(data).hexdigest(),
                    "bytes": len(data),
                    "source": args.fuente,
                    "license": "por confirmar",
                }
            )

        missing = [k for k in keys if k not in matched_keys]
        print(f"[{kind}] {len(matched_keys)}/{len(keys)} imágenes procesadas")
        if missing:
            print(f"[{kind}] faltan {len(missing)} (p. ej.: {', '.join(missing[:5])})")

    manifest_path = PROCESSED / "manifest.json"
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(
        json.dumps(
            {"version": 1, "size": SIZE, "quality": QUALITY, "images": entries},
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    total = sum(e["bytes"] for e in entries)
    print(f"manifiesto: {manifest_path} ({len(entries)} imágenes, {total / 1024:.0f} KB)")

    if problems:
        print("\nAvisos:", file=sys.stderr)
        for problem in problems:
            print(f"  - {problem}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
