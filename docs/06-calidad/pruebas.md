# Estrategia de Pruebas y Validación: KumbiaTag

> **Propósito:** Definir el plan de pruebas automatizadas, pruebas de integración y protocolos de verificación manual para asegurar la estabilidad de KumbiaTag.  
> **Responde a:** ¿Cómo se prueba el software? ¿Qué comandos se ejecutan antes de hacer commit? ¿Cómo se valida que la escritura física de tags y la exportación a CSV no contengan regresiones?  
> **Fuente principal de:** Estrategia de pruebas unitarias, recetas de prueba manual y comandos de verificación de compilación.  
> **No contiene (ver):** Protocolo de medición de FPS y benchmarking → [06-calidad/rendimiento.md](./rendimiento.md); Seguridad e integridad de archivos → [06-calidad/seguridad-y-datos.md](./seguridad-y-datos.md).  
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md).  
> **Entregar a otra IA para:** Escribir nuevos tests unitarios, diseñar casos de prueba automatizados o validar un hito de entrega.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-22 · **Describe la versión:** v0.7.0

---

## 1. 🧪 Estrategia de Pruebas por Niveles

KumbiaTag implementa tres capas de verificación continua:

```mermaid
flowchart TD
    N1["1. Verificación de Compilación Estática\n(0 errores en TypeScript y Rust)"] --> N2["2. Pruebas Unitarias de Lógica Pura\n(Vitest + cargo test)"]
    N2 --> N3["3. Recetas de Verificación Manual\n(validación visual y escucha de audio)"]
```

### 1.1. Nivel 1: Verificación Estática Obligatoria
Antes de cada commit, es mandatorio ejecutar:
```powershell
# Verificación de tipos en TypeScript y bundle Vite
npm run build

# Verificación del analizador estático y préstamo de Rust
cargo check --manifest-path src-tauri/Cargo.toml
```

### 1.2. Nivel 2: Pruebas Unitarias de Lógica Pura
- **Frontend (Vitest):**
  ```powershell
  npm test          # ejecución única
  npm run test:watch
  ```
  Cubre `lib/multiValue`, `lib/pathMatch`, `explorer/grouping`, `explorer/facets`, `explorer/libraryStats`, `explorer/entityAffinity`, `track-table/grouping`, `inspector/fieldUtils`, `player/karaokeUtils`, `player/stanzaUtils`, `player/noteAnimation`, `player/auroraEnergy`, `lib/format`, `services/artistPortrait`, `services/byteLruCache`, `services/lyricsService`, `discrepancy-analyzer/mikCommentCleaner`, `tag-clipboard/tagClipboardUtils`, `tag-clipboard/clipboardLimits`, `stores/usePlayerStore.security` y `services/kumbiaSoundExport`.
  **Estado actual:** 21 archivos, 161 casos.
- **Backend (Rust):**
  ```powershell
  cargo test --manifest-path src-tauri/Cargo.toml
  ```
  Cubre `Bpm`, `MusicalKey`, la allowlist/validación de `security.rs` y el parser LRC nativo (`domain/lyrics.rs`), incluidos anclas, `♪` y `♫`.
  **Estado actual:** 35 casos.
- **No hay pruebas de componentes React ni E2E**; eso requeriría una decisión adicional.

### 1.3. Nivel 3: Verificación Manual
Las recetas de la sección 2 siguen siendo obligatorias para todo cambio visual, de audio o de flujo de usuario.

---

## 2. 📋 Recetas de Verificación Manual Crítica

| Componente | Qué Probar | Resultado Esperado |
| :--- | :--- | :--- |
| **Tabla Virtualizada** | Scroll vertical rápido a través de miles de canciones. | Desplazamiento suave continuo sin parpadeos blancos ni micro-pausas. |
| **Inspector de Tags** | Modificar Título, Sello y Catálogo; presionar `Ctrl+S`. | Los cambios se persisten en disco; al recargar la carpeta, los valores se mantienen intactos. |
| **Ecualizador AIMP** | Subir bandas de graves (31, 63 Hz) y hacer clic derecho sobre una banda. | El cambio tímbrico es audible al instante; el clic derecho devuelve la banda a $0.0\text{ dB}$. |
| **Sincronizador VirtualDJ** | Abrir `database.xml` con temas de la sesión. | Los valores de BPM y clave Camelot se completan en la tabla con sus colores distintivos. |
| **Carátulas HD** | Abrir modal de carátula en el inspector (icono de ojo). | Se abre el modal con zoom HD sin bloquear el hilo de la música. |
| **Escenario de Karaoke y Telemetría** | Reproducir tema con letra sincronizada en Modo Laptop; abrir Profiler con `Ctrl+Shift+P` o desde *Herramientas*. | El teleprompter se desplaza a 60 FPS fijos sin micro-tirones; el profiler registra métricas estables con 0 tareas largas. |

---

## 3. Actualizar cuando

- Se incorpore un framework de pruebas E2E automatizado (ej. Playwright o WebDriver).
- Se agreguen nuevos tests unitarios en crates de Rust.
- Cambie el protocolo de verificación previa a los commits.
