# Plan: Fin de Línea Configurable para el Barrido

**Spec:** `docs/superpowers/specs/2026-11-28-karaoke-fin-de-linea-diseno.md`

> **Estado:** EJECUTADO en `main` · 2026-11-28

## Tarea 1 — Utilidades de fin de línea

- [x] Añadir `LINE_END_MARGIN`, `LineEndInfo`, `findEndAnchorIndex` y `getLineEndInfos` a `karaokeUtils.ts`.
- [x] Extraer `parseTimestampInput` y usarlo también en el inicio.
- [x] Quitar el tope de 10 s de `getWipeProgress` cuando hay fin válido.
- [x] Extender `karaokeUtils.test.ts`.

## Tarea 2 — Integración en el karaoke

- [x] Calcular `lineEndInfos` en `KaraokeStage` con `duration`.
- [x] Pasar el fin resuelto a `LyricWipeText` a través de `StanzaLyricsView` y `StanzaView`.

## Tarea 3 — Edición del fin

- [x] Chip **Fin Auto / Fin MM:SS.cc** en la fila de edición.
- [x] Campo manual con Enter/Escape y acotación al rango válido.
- [x] Botón para fijar el fin al tiempo actual.
- [x] × para eliminar el ancla y volver a automático.
- [x] Etiquetar el ancla asociada como **Fin de la línea anterior**.

## Tarea 4 — Documentación y cierre

- [x] Actualizar `pantallas.md`, `decisiones.md` (`DEC-042`), `modelo-de-datos.md`, `requisitos.md`, `pruebas.md`, `changelog.md` y `roadmap.md`.
- [x] Corregir la spec del barrido (el tope de 10 s ya no aplica a silencios intermedios).
- [x] Ejecutar `npm run build`, `npm test`, `cargo check`, `cargo test`, verificador de enlaces y `git diff --check`.
- [x] Commit `feat(karaoke): fin de línea configurable` y commit `docs(karaoke): documentar el fin de línea`.
- [x] Publicar en `main` y reportar.
