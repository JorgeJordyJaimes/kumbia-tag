"""Interfaz de línea de comandos del compañero de transcripción de letras."""

from __future__ import annotations

import argparse
from pathlib import Path

from .audio_prep import AudioPrepError
from . import config
from .pipeline import Options, run_batch
from .state import EstadoError, EstadoStore


def build_parser() -> argparse.ArgumentParser:
    """Construye el parser de opciones de la CLI."""
    parser = argparse.ArgumentParser(
        prog="companion.cli",
        description=(
            "Genera borradores .lrc sincronizados para los audios de una carpeta "
            "sin modificar el audio ni sus etiquetas."
        ),
    )
    parser.add_argument(
        "carpeta",
        help="Carpeta raíz que se recorrerá buscando archivos de audio.",
    )
    parser.add_argument(
        "--forzar",
        action="store_true",
        help="Reprocesa pistas ya registradas y sobrescribe solo los .lrc propios.",
    )
    parser.add_argument(
        "--sobrescribir",
        action="store_true",
        help="Permite reemplazar un .lrc que no fue creado por el compañero.",
    )
    parser.add_argument(
        "--sin-separar",
        dest="sin_separar",
        action="store_true",
        help="Omite la separación de voz con Demucs (más rápido, menos preciso).",
    )
    parser.add_argument(
        "--limite",
        type=int,
        default=None,
        metavar="N",
        help="Procesa como máximo las primeras N pistas encontradas.",
    )
    parser.add_argument(
        "--modelo",
        default=config.DEFAULT_MODEL,
        help=f"Modelo de Whisper a usar (por defecto: {config.DEFAULT_MODEL}).",
    )
    parser.add_argument(
        "--sin-vad",
        dest="sin_vad",
        action="store_true",
        help="Desactiva el filtro VAD de Whisper (conserva más pasajes cantados).",
    )
    parser.add_argument(
        "--solo-listar",
        dest="solo_listar",
        action="store_true",
        help="Muestra qué haría con cada pista sin procesar ni escribir nada.",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    """Ejecuta la CLI y devuelve el código de salida (0 éxito, 2 carpeta inválida)."""
    args = build_parser().parse_args(argv)
    carpeta = Path(args.carpeta)
    if not carpeta.is_dir():
        print(f"Error: la carpeta no existe o no es un directorio: {carpeta}")
        return 2

    try:
        store = EstadoStore(config.state_dir() / "estado.json")
    except EstadoError as exc:
        print(f"Error: {exc}")
        return 1
    opts = Options(
        separar=not args.sin_separar,
        modelo=args.modelo,
        forzar=args.forzar,
        sobrescribir=args.sobrescribir,
        vad=not args.sin_vad,
    )
    if args.solo_listar:
        print("Modo solo-listar: no se escribirá ningún archivo ni estado.")

    try:
        try:
            rep = run_batch(
                carpeta,
                store,
                opts,
                limit=args.limite,
                solo_listar=args.solo_listar,
                progress=print,
            )
        except AudioPrepError as exc:
            print(f"Error: {exc}")
            return 1
    finally:
        store.close()

    counts = rep.counts()
    total = len(rep.results)
    if counts:
        detalle = ", ".join(f"{estado}: {n}" for estado, n in counts.items())
    else:
        detalle = "sin pistas de audio"
    print(f"Resumen: {total} pista(s) — {detalle}")
    sep_failures = rep.separation_failures()
    if sep_failures:
        print(
            f"Aviso: {sep_failures} pista(s) se transcribieron sin separación "
            "de voz por fallo de Demucs."
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
