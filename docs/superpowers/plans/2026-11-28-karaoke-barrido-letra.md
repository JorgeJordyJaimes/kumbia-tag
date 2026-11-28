# Plan: Barrido Progresivo de la Letra en Karaoke

**Spec:** `docs/superpowers/specs/2026-11-28-karaoke-barrido-letra-diseno.md`

> **Estado:** EJECUTADO en `main` · 2026-11-28

## Tarea 1 — Utilidades puras del barrido

- [x] Añadir `KaraokeLyricStyle` y la preferencia persistida en `useSettingsStore`.
- [x] Añadir `splitWipeSegments`, `getWipeProgress` y `getSegmentFill` a `karaokeUtils.ts`.
- [x] Extender `karaokeUtils.test.ts` con índices, topes y fracciones.
- [x] Verificar con `npm test -- karaokeUtils`.

## Tarea 2 — Componente de barrido

- [x] Crear `LyricWipeText.tsx` con dos capas y bucle rAF anclado al reloj de audio.
- [x] Respetar `prefers-reduced-motion`.
- [x] Verificar build.

## Tarea 3 — Integración en el verso

- [x] Calcular `lineEndTimes` en `KaraokeStage`.
- [x] Propagar `lineEndTimes` y `lyricStyle` por `StanzaLyricsView` y `StanzaView`.
- [x] Renderizar el barrido en `LyricRow` solo en el verso activo sincronizado.

## Tarea 4 — Controles

- [x] Selector **Animación de la Letra** en los ajustes del Reproductor.
- [x] Botón rápido de alternancia en la barra del escenario.

## Tarea 5 — Documentación y cierre

- [x] Actualizar `pantallas.md`, `decisiones.md` (`DEC-041`), `arquitectura.md`, `pruebas.md` y `changelog.md`.
- [x] Ejecutar `npm run build`, `npm test`, `cargo check`, `cargo test`, verificador de enlaces y `git diff --check`.
- [x] Commit `feat(karaoke): barrido progresivo de la letra` y commit `docs(karaoke): documentar el estilo de barrido`.
- [x] Publicar en `main` y reportar.
