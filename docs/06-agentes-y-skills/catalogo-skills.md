# 🧰 Catálogo de Skills y Capacidades para Agentes (KumbiaTag)
> **Inventario de Skills, Directivas de Ingeniería y Registro de Capacidades del Entorno**  
> *Referencia operativa para que tanto los agentes de IA (Antigravity, Cursor, Claude Code, Codex) como los desarrolladores conozcan las pautas activas en el proyecto KumbiaTag.*

---

## 1. 📌 ¿Cómo se gestionan las Capacidades y Skills en KumbiaTag?

Las skills son conjuntos de instrucciones, metodologías de trabajo y herramientas especializadas que guían el comportamiento de los agentes autónomos en el repositorio:

1. **Directivas de Proyecto (`docs/` organizadas en 6 subcarpetas):**
   * [`docs/01-gobernanza-y-manuales/lineamientos.md`](../01-gobernanza-y-manuales/lineamientos.md): Lineamientos maestros y 12 reglas canónicas del proyecto.
   * [`docs/01-gobernanza-y-manuales/manual-proyecto.md`](../01-gobernanza-y-manuales/manual-proyecto.md): Manual maestro de características y flujo de trabajo.
   * [`docs/01-gobernanza-y-manuales/git-rules.md`](../01-gobernanza-y-manuales/git-rules.md): Reglas operativas Git y ciclo continuo atómico.
   * [`docs/01-gobernanza-y-manuales/requisitos.md`](../01-gobernanza-y-manuales/requisitos.md): Dependencias, compilación e instalación.
   * [`docs/02-arquitectura-tecnica/arquitectura-tecnica.md`](../02-arquitectura-tecnica/arquitectura-tecnica.md): Especificación del motor Rust, IPC Tauri v2 y DSP.
   * [`docs/03-diseno-uiux/diseño-estilo-logica-visual.md`](../03-diseno-uiux/diseño-estilo-logica-visual.md): Compendio canónico de diseño visual, identidad, tokens y modo claro/oscuro.
   * [`docs/04-musicologia-y-catalogacion/manifiesto-arquitectura.md`](../04-musicologia-y-catalogacion/manifiesto-arquitectura.md): Manifiesto histórico, patrimonial y musical.
   * [`docs/04-musicologia-y-catalogacion/manual-catalogacion-e-ingesta.md`](../04-musicologia-y-catalogacion/manual-catalogacion-e-ingesta.md): Metodología de metadatos, tags y plantillas de renombrado.
   * [`docs/05-letras-y-karaoke/karaoke.md`](../05-letras-y-karaoke/karaoke.md): Bitácora técnica y gestión de letras incrustadas.
2. **Reglas Operativas Git ([`docs/01-gobernanza-y-manuales/git-rules.md`](../01-gobernanza-y-manuales/git-rules.md)):**
   * Verificación obligatoria de compilación antes de cada commit (`npm run build` y `cargo check`).
   * Convención semántica de mensajes en español.
   * Subida inmediata a `origin main`.
   * Manejo de ramas para experimentación UI/UX (`prueba-uiux`, `prueba-uiux2`, `prueba-uiux3`, `prueba-uiux4`).

---

## 2. 📊 Catálogo de Skills y Ámbitos de Aplicación

| Skill / Capacidad | Propósito y Cuándo Utilizarla en KumbiaTag |
| :--- | :--- |
| **`design-taste-frontend` / `stitch-design-taste`** | Aplicación de la estética "Hardware Maquinado & Obsidian Glass", evitando plantillas genéricas o bordes inflados ("anti-slop"). Calibra contrastes OLED, biseles dobles y animaciones sutiles. |
| **`vercel-react-best-practices`** | Optimización de rendimiento en React 19: virtualización de tablas masivas, selectores atómicos en Zustand, memoización con `useMemo`/`useCallback` y prevención de cascadas de re-renders. |
| **`systematic-debugging`** | Protocolo riguroso de diagnóstico para resolver fallos de audio, errores en el puente IPC de Tauri o cuellos de botella en la lectura de etiquetas. |
| **`brainstorming`** | Metodología de diseño estructurado antes de introducir nuevas vistas, paneles de inspector o atajos de teclado. |
| **`full-output-enforcement`** | Garantiza la entrega de código fuente completo sin marcadores de posición (*placeholders*) ni código truncado en modificaciones críticas. |
| **`agy-customizations`** | Referencia para la configuración de extensiones, hooks y perfiles del entorno de desarrollo. |

---

## 3. 🎯 Matriz de Competencias Técnicas del Repositorio

```mermaid
flowchart TD
    subgraph Frontend["Frontend React 19"]
        F1["@tanstack/react-virtual\n(Virtualización masiva a 60 FPS)"]
        F2["Zustand\n(Estado global desacoplado)"]
        F3["Tailwind CSS\n(Tokens Obsidian Glass & Double-Bezel)"]
        F4["HTML5 Audio Nativo\n(Streaming directo sin Web Audio Taint)"]
    end

    subgraph Backend["Backend Rust & Tauri v2"]
        B1["Tokio Runtime\n(I/O no bloqueante de disco y red)"]
        B2["Rayon ThreadPool\n(Análisis numérico DSP multihilo)"]
        B3["Symphonia & RustFFT\n(Decodificación PCM y detección de BPM)"]
        B4["HPCP & Camelot\n(Matriz de correlación Krumhansl-Schmuckler)"]
        B5["Lofty & ID3\n(Lectura y escritura atómica de metadatos)"]
    end

    Frontend <-->|"Tauri v2 IPC (Invoke & Channel Streaming)"| Backend
```
