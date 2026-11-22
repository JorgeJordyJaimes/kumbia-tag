---
name: KumbiaTag Arquitectura
description: Úsala para modificar la estructura del código de KumbiaTag sin romper los límites entre capas, el puente IPC tipado ni el comportamiento visual.
---

# Arquitectura de KumbiaTag

## Reglas de dependencia

- `features/` y `components/` pueden importar de `stores/`, `services/`, `lib/` y `types/`. Nunca al revés.
- **Solo** `src/lib/ipc.ts` importa `@tauri-apps/api/core` para `invoke`. Prohibido llamar `invoke` en componentes o stores.
- Los nombres de eventos se consumen desde `IPC_EVENTS`, nunca como literales.
- La lógica pura va en módulos sin React: `explorer/grouping.ts`, `track-table/grouping.ts`, `inspector/fieldUtils.ts`, `player/karaokeUtils.ts`.
- El estado de sesión del Explorador vive en `explorer/sessionState.ts`.
- Todo tipo que cruza el IPC se declara en Rust y se replica en `src/types/bindings.ts`.

## Refactor seguro

1. No cambies comportamiento, estilos ni orden del marcado en un refactor.
2. Extrae primero helpers puros y subcomponentes con props explícitas.
3. Si un archivo supera ~800 líneas, divídelo por responsabilidad.
4. Después de cada extracción ejecuta `npm run build` y `cargo check --manifest-path src-tauri/Cargo.toml`.
5. Un commit `refactor(...)` no debe mezclar features ni cambios de diseño.

## Documentación

- Actualiza `docs/03-arquitectura/arquitectura.md` (árbol real y reglas) e `interfaces.md` si cambia el contrato IPC.
- Registra decisiones nuevas como `DEC-NNN` en `docs/03-arquitectura/decisiones.md`.
