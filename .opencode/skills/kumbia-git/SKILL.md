---
name: KumbiaTag Git
description: Úsala para preparar commits, verificaciones previas y publicación en KumbiaTag con Conventional Commits en español y push inmediato a main.
---

# Flujo Git de KumbiaTag

## Antes de commitear

Ejecuta y confirma **0 errores**:

```powershell
npm run build
npm test
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml
```

No commitees si falla TypeScript, Vite, Vitest, Rust o las pruebas de `cargo test`.

## Convención

```text
<tipo>(<alcance>): <descripción en minúsculas, sin punto final>
```

Tipos: `feat`, `fix`, `docs`, `refactor`, `perf`, `test`, `chore`.

## Ciclo

1. `git status` y `git diff` para auditar exactamente lo que entra.
2. Staging selectivo: un commit por cambio terminado; no mezcles refactor con features o docs.
3. `git commit -m "..."`.
4. `git push origin main` inmediatamente.
5. Reporta en el chat: hash corto, mensaje, rama `main` y confirmación del push.

## Prohibiciones

- `--force` o `-f` sobre `main`.
- Commitear `.env*`, `.pem` o credenciales.
- Acumular requerimientos heterogéneos en un solo commit.
- Omitir la verificación previa.

## Referencia

`docs/07-gestion/git.md` es la fuente principal del flujo.
