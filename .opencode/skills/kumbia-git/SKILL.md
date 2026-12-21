---
name: KumbiaTag Git
description: Úsala para preparar commits, registrar cambios pequeños en el changelog, verificar y publicar en main; subir la versión solo si el usuario lo pide y entonces publicar obligatoriamente la GitHub Release.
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
2. **Registra el cambio en `docs/07-gestion/changelog.md` bajo `## [Unreleased]`** (sección temática y viñetas concretas) en el mismo commit o en un `docs:` inmediato. Ningún cambio pequeño queda sin registrar.
3. Staging selectivo: un commit por cambio terminado; no mezcles refactor con features o docs.
4. `git commit -m "..."`.
5. `git push origin main` inmediatamente.
6. Reporta en el chat: hash corto, mensaje, rama `main` y confirmación del push.

## Versión (regla estricta)

- **NO subas la versión** (ni `package.json`, `package-lock.json`, `Cargo.toml`, `Cargo.lock`, `tauri.conf.json`, `SettingsMenu.tsx`, cabeceras de docs ni bloque del changelog) si el usuario no lo pide expresamente. Da igual cuántos cambios o funcionalidades se acumulen: la versión actual permanece.
- Cada cambio se sigue registrando en `[Unreleased]` para que, cuando el usuario pida subir la versión, el changelog ya contenga todo lo nuevo.

## Subir versión (solo cuando el usuario lo pide expresamente)

El flujo es **obligatorio y completo**; no termina en el commit:

1. Sincroniza la versión en `package.json`, `package-lock.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json` y el respaldo de `src/components/SettingsMenu.tsx`; actualiza `Cargo.lock` con `cargo check`.
2. Renombra `## [Unreleased]` a `## [X.Y.Z] — AAAA-MM-DD`, deja un `[Unreleased]` nuevo con `_Sin cambios._` y actualiza las cabeceras «Describe la versión» de `docs/`.
3. Ejecuta las cuatro verificaciones y commitea `chore(release): subir version a X.Y.Z`; haz `git push origin main`.
4. Compila el instalador firmado:
   ```powershell
   $env:TAURI_SIGNING_PRIVATE_KEY='C:\Users\CACTU\Documents\KumbiaTag\updater.key'
   $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD=''
   npm run tauri build
   node scripts/generar-latest.mjs --notas "..."
   ```
5. Publica la GitHub Release con los tres assets y métela como última versión:
   ```powershell
   gh release create vX.Y.Z `
     "src-tauri\target\release\bundle\nsis\KumbiaTag_X.Y.Z_x64-setup.exe" `
     "src-tauri\target\release\bundle\nsis\KumbiaTag_X.Y.Z_x64-setup.exe.sig" `
     "src-tauri\target\release\bundle\nsis\latest.json" `
     --title "KumbiaTag vX.Y.Z" --notes "..." --latest
   ```
6. Verifica la Release en GitHub (`gh release view` o API) y que `https://github.com/JorgeJordyJaimes/kumbia-tag/releases/latest/download/latest.json` devuelva la nueva versión; entrega el enlace en el reporte final.

## Prohibiciones

- `--force` o `-f` sobre `main`.
- Commitear `.env*`, `.pem` o credenciales (incluida la llave privada del updater).
- Acumular requerimientos heterogéneos en un solo commit.
- Omitir la verificación previa.
- Subir la versión sin petición explícita del usuario.
- Pedir subir versión y omitir la compilación firmada o la GitHub Release: si falta la llave o falla la publicación, detente, informa el bloqueo y no des la tarea por terminada.

## Referencia

`docs/07-gestion/git.md` es la fuente principal del flujo; el procedimiento de release está en `docs/05-entorno-y-operacion/despliegue.md` §4.
