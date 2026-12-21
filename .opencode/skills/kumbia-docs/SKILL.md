---
name: KumbiaTag Docs
description: Úsala para auditar, sincronizar o redactar la documentación de KumbiaTag siguiendo el sistema documental maestro, la regla de una fuente principal por dato y la verificación contra el código real.
---

# Documentación de KumbiaTag

## Cuándo usarla

- Vas a crear, mover, fusionar o reescribir documentos en `docs/`.
- Detectas que un documento cita versiones, comandos, campos o capacidades que no coinciden con el código.
- Necesitas preparar un informe documental para el propietario.

## Lectura obligatoria

1. `docs/_sistema/00-INSTRUCCION-MAESTRA.md` (solo lectura; nunca se edita).
2. `docs/_sistema/01-estandares-transversales.md`.
3. `docs/README.md` para localizar la fuente principal de cada dato.
4. `AGENTS.md` para las reglas de interacción y reporte.

## Flujo

1. **Inventario:** lee manifiestos, código y documentos implicados. Extrae hechos con su archivo de origen.
2. **Contradicciones:** compara versiones, comandos IPC, campos, rutas, colores y estados contra el código.
3. **Plan:** presenta el árbol propuesto y la tabla “archivo actual → acción → destino → motivo”. En modo EXISTENTE espera aprobación antes de reescribir.
4. **Redacción:** escribe en orden de dependencia (glosario → presentación → dominio → requisitos → arquitectura → diseño → entorno → calidad → gestión → README).
5. **Verificación:** enlaces relativos, sin `TODO`, sin duplicar fuentes, versiones alineadas con `package.json`/`Cargo.toml`/`tauri.conf.json`.
6. **Cierre:** registra todo cambio (también los pequeños) de inmediato en `docs/07-gestion/changelog.md` dentro de `## [Unreleased]` y entrega el informe de la sección 7 de la Instrucción Maestra.

## Reglas específicas del proyecto

- **Versión:** consulta siempre `package.json`/`src-tauri/tauri.conf.json` (actualmente `0.10.0`). No subas versión ni cabeceras si el usuario no lo pide expresamente; cuando lo pida, actualiza las cabeceras «Describe la versión» de los documentos y sigue el flujo de release de `docs/07-gestion/git.md`.
- El contrato IPC canónico es `docs/03-arquitectura/interfaces.md`; la implementación tipada vive en `src/lib/ipc.ts`.
- La matriz real de formatos es `docs/03-arquitectura/formatos-soportados.md`; no prometas escritura para OGG/Opus.
- Las mediciones de `docs/06-calidad/registro-mediciones/` son evidencia inmutable: no se reescriben.
- No edites nada dentro de `docs/_sistema/`.
