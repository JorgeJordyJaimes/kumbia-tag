# Guía Canónica de Reglas Git y Flujo de Trabajo Continuo

> **Propósito:** Definir el estándar de versionado, convención semántica de commits y flujo operativo de Git para desarrolladores y agentes de IA en KumbiaTag.  
> **Responde a:** ¿Cómo se gestionan los commits y ramas? ¿Cuál es el formato obligatorio de los mensajes? ¿Qué verificaciones deben pasar antes de publicar código?  
> **Fuente principal de:** Reglas operativas Git, convención de Conventional Commits en español y protocolo de publicación a `main`.  
> **No contiene (ver):** Directivas globales del asistente → [AGENTS.md](../../AGENTS.md); Entorno de compilación → [05-entorno-y-operacion/instalacion-y-entorno.md](../05-entorno-y-operacion/instalacion-y-entorno.md).  
> **Depende de:** Ninguno.  
> **Entregar a otra IA para:** Configurar el flujo de trabajo con Git, auditar el historial de commits o automatizar pipelines de integración continua.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.13.0

---

## 1. 🔄 Flujo de Trabajo Continuo y Atómico

En KumbiaTag cada cambio puntual debe cerrarse de forma inmediata con su respectivo commit y push antes de iniciar la siguiente tarea:

```mermaid
flowchart LR
    A["1. Modificación y Verificación\n(npm run build & cargo check)"] --> B["2. git status / git diff\n(Auditoría de cambios)"]
    B --> C["3. git add <archivos>\n(Staging selectivo)"]
    C --> D["4. git commit -m\n(Conventional Commit en español)"]
    D --> E["5. git push origin main\n(Publicación inmediata)"]
```

### Reglas Absolutas del Ciclo Git:
1. **Un commit por cambio terminado:** Prohibido acumular múltiples tareas o refactorizaciones heterogéneas en un solo commit masivo.
2. **Verificación previa obligatoria:** Antes de ejecutar `git commit`, es mandatorio comprobar que el proyecto compila y pasa las pruebas:
   - Frontend: `npm run build` (0 errores de TypeScript y Vite).
   - Pruebas frontend: `npm test` (Vitest, 0 fallos).
   - Backend: `cargo check --manifest-path src-tauri/Cargo.toml` (0 errores de Rust).
   - Pruebas backend: `cargo test --manifest-path src-tauri/Cargo.toml` (0 fallos).
3. **Publicación remota inmediata:** Tras cada commit, ejecutar de inmediato `git push origin main`.
4. **Protección de ramas y secretos:** Prohibido el uso de flags destructivos (`--force`, `-f`) sobre `main`. Prohibido commitear archivos de credenciales, secretos o variables de entorno (`.env*`, `.pem`).
5. **📢 Reporte Mandatorio de Git en Cada Respuesta:** Al finalizar cada cambio, el asistente DEBE presentar de forma visible en su respuesta de chat el commit efectuado (hash corto, mensaje en Conventional Commits, rama `main` y confirmación de `git push origin main`).

---

## 2. 📝 Convención de Conventional Commits en Español

Todos los mensajes de commit deben redactarse en **español**, en modo indicativo presente o infinitivo, en minúsculas y sin punto final:

```text
<tipo>(<alcance_opcional>): <descripción concisa sin punto final>
```

| Prefijo | Cuándo Usarlo | Ejemplo Real en KumbiaTag |
| :--- | :--- | :--- |
| **`feat:`** | Nueva funcionalidad o módulo para el usuario. | `feat(audio): ecualizador grafico de 20 bandas estilo aimp con filtros biquad web audio` |
| **`fix:`** | Corrección de un fallo funcional o visual. | `fix(build): configurar default-run en Cargo.toml para kumbia-tag` |
| **`docs:`** | Cambios exclusivos en documentación y manuales. | `docs(rules): establecer regla obligatoria de reporte con guia de comprobacion visual directa` |
| **`refactor:`**| Reestructuración de código sin alterar funcionalidad. | `refactor(ui): remover boton flotante de rendimiento y documentar auto-deteccion` |
| **`perf:`** | Mejoras de velocidad, FPS o memoria RAM. | `perf(player): optimizar selectores css y carga binaria de audio` |
| **`test:`** | Adición o corrección de pruebas unitarias o scripts. | `test(export): script de validacion de comillas rfc 4180 para kumbia sound` |
| **`chore:`** | Tareas de dependencias, configuración o linter. | `chore: actualizar dependencias y limpiar ramas remotas` |

---

## 3. 🏷️ Versionado Semántico del Producto

KumbiaTag usa el esquema `MAYOR.MENOR.PARCHE` de SemVer. Mientras el producto permanezca en la etapa `0.x`, el criterio es:

| Componente | Cuándo sube | Referencia en KumbiaTag |
| :--- | :--- | :--- |
| **MAYOR** | Solo al declarar la primera versión estable `1.0.0` (contrato de datos e IPC consolidado, instalador y flujo de actualización definidos). | Aún no alcanzado. |
| **MENOR** (`0.x.0`) | Conjunto de funcionalidades visibles nuevas o un cambio de comportamiento planificado que el usuario percibe. | `0.3.0` karaoke; `0.4.0` formatos, seguridad y pruebas; `0.5.0` estrofa fija y Explorador; `0.6.0` filtros, marcadores y metadatos multivalor; `0.7.0` calibración, estadísticas y afinidad; `0.8.0` estudio de calibración de letras con inicio/final; `0.9.0` reorganización del Karaoke y retiro del analizador de BPM; `0.10.0` monogramas, contexto de la canción activa, coincidencias de letras atómicas, calificación persistente y álbumes completos por entidad; `0.11.0` rediseño del Inspector de metadatos, exportación preservada, afinidad con portadas y explicación, cobertura de letras/imágenes en cabecera y navegación de búsqueda estable; `0.12.0` medias estrellas en la clasificación (0.5–5), analizador de discrepancias con análisis manual e ignorados persistentes y rediseño claro/oscuro, divisores de columna siempre visibles y notas de actualización en texto plano; `0.13.0` rediseño visual de la tabla del Editor, fijación opcional de columnas, columnas avanzadas de metadatos y Formato/Extensión, reproducción WMA/ASF, filtro por año/intervalo y mejoras del Explorador y del Analizador de discrepancias. |
| **PARCHE** (`0.x.y`) | Correcciones de fallos, mejoras de rendimiento y cambios internos que no añaden funcionalidad nueva. | Correcciones puntuales entre releases. |

Reglas de coherencia:
1. La versión es única y debe coincidir en `package.json` (y `package-lock.json`), `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `src-tauri/tauri.conf.json` y el valor de respaldo de `src/components/SettingsMenu.tsx`; `Cargo.lock` se actualiza con `cargo check`.
2. **Subida exclusivamente a petición explícita del usuario:** aunque se hagan varios cambios, funcionalidades nuevas, un commit grande o una tanda completa, la versión permanece intacta y no se publica ninguna Release hasta que el propietario lo ordene expresamente («sube la versión», «publica la versión X», etc.). Está prohibido subir la versión por iniciativa del asistente.
3. **Registro continuo de cambios pequeños:** todo cambio funcional, corrección, ajuste visual, regla o cambio técnico se registra de inmediato en `docs/07-gestion/changelog.md` dentro de `## [Unreleased]`, en su sección temática y con viñetas concretas, en el mismo commit del cambio o en un `docs:` inmediato posterior. Los cambios no se acumulan sin documentar esperando a subir la versión.
4. Al **subir la versión** (solo cuando el usuario lo pide): el bloque `## [Unreleased]` se renombra a `## [X.Y.Z] — AAAA-MM-DD`, se deja `## [Unreleased]` con `_Sin cambios._` (o vacío) para los siguientes cambios, y se actualizan las cabeceras «Describe la versión» de los documentos del proyecto. En etapa `0.x`, un cambio incompatible se documenta y puede justificar un salto `MENOR`; el salto `MAYOR` se reserva para `1.0.0`.
5. **Publicación obligatoria al subir versión:** cuando el usuario ordene subir la versión, el flujo completo es obligatorio: sincronizar la versión en los manifiestos/lockfiles/cabeceras y el changelog, verificar (`npm run build`, `npm test`, `cargo check`, `cargo test`), commit `chore(release): subir version a X.Y.Z`, `git push origin main`, compilar el instalador firmado (`npm run tauri build` con `TAURI_SIGNING_PRIVATE_KEY`), generar `latest.json` (`node scripts/generar-latest.mjs --notas ...`), crear la **GitHub Release** `vX.Y.Z` con el instalador, su `.sig` y `latest.json` (`gh release create ... --latest`) y verificar la Release y `releases/latest/download/latest.json`. El detalle operativo está en [`../05-entorno-y-operacion/despliegue.md`](../05-entorno-y-operacion/despliegue.md) §4. La tarea no termina hasta que la Release esté publicada y comprobada.

---

## 4. Actualizar cuando

- Se incorpore una nueva rama protegida o estrategia de ramas (ej. GitFlow).
- Se adopte un linter automatizado de mensajes de commit (commitlint).
- Cambie la política de pull requests o CI/CD.
