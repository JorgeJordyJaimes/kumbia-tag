# 🎵 KumbiaTag (Modern Audio Tagger & DJ Analyzer - MATA)

> **Suite nativa de escritorio de alto rendimiento para la preservación fonográfica, catalogación masiva, análisis armónico para DJs (BPM & Camelot Wheel) y reproducción de audio de alta fidelidad.**  
> Especializada en cumbia peruana, chicha, música tropical y discografías en soporte físico (1968–2005 y contemporáneo).

---

## ⚡ Stack Tecnológico

* **Backend / Núcleo Nativo:** [Rust](https://www.rust-lang.org/) + [Tauri v2](https://v2.tauri.app/) (Concurrencia multihilo con Tokio y Rayon).
* **Decodificación & DSP:** `symphonia` (PCM f32), `rustfft` (Spectral Flux y autocorrelación de BPM).
* **Etiquetado Universal:** `id3`, `metaflac`, `mp4ameta`, compatibilidad ASF/WMA.
* **Frontend:** [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Tailwind CSS](https://tailwindcss.com/) + [Zustand](https://zustand-demo.pmnd.rs/).
* **Virtualización UI:** `@tanstack/react-virtual` (soporte de más de 50.000 pistas a 60 FPS sin congelamientos).

---

## 🚀 Inicio Rápido

### Requisitos Previos
* **Windows 10/11** con **Visual Studio Build Tools (C++ / VCTools)** instalado.
* **Rust Toolchain** estable (`cargo`, `rustc`).
* **Node.js** v18+ (recomendado LTS v20 o v24).

Consulta la guía completa paso a paso en [**`docs/01-gobernanza-y-manuales/requisitos.md`**](./docs/01-gobernanza-y-manuales/requisitos.md).

### Instalación y Compilación
```powershell
# 1. Instalar dependencias del frontend
npm install

# 2. Validar compilación de TypeScript y empaquetado Vite
npm run build

# 3. Validar compilación nativa de Rust en el backend
cargo check --manifest-path src-tauri/Cargo.toml
```

### Ejecución
```powershell
# Modo Aplicación de Escritorio Nativa (Tauri v2 + Rust)
npm run tauri dev

# Modo Previsualización Web Rápida (Vite Dev Server)
npm run dev
```

---

## 📚 Índice Canónico de Documentación (`docs/`)

Toda la documentación técnica, manuales, bitácoras y especificaciones del proyecto residen centralizadas y vivas en la carpeta [`docs/`](./docs/), organizada en **6 categorías temáticas**:

### 1. 🏛️ Gobernanza, Reglas y Manuales Generales (`docs/01-gobernanza-y-manuales/`)
| Documento | Descripción y Propósito |
| :--- | :--- |
| [**`lineamientos.md`**](./docs/01-gobernanza-y-manuales/lineamientos.md) | **Lineamientos Maestros y Reglas del Proyecto:** Regla de documentación viva, estándares de código, gobernanza de carátulas, BPM, letras, búsqueda, modales y resumen ejecutivo. |
| [**`manual-proyecto.md`**](./docs/01-gobernanza-y-manuales/manual-proyecto.md) | **Manual Maestro de KumbiaTag:** Guía de uso de las tres vistas (Editor, Explorador, Reproductor), inspector unificado, analizador de discrepancias y controles de selección. |
| [**`git-rules.md`**](./docs/01-gobernanza-y-manuales/git-rules.md) | **Guía Canónica de Flujo Git:** Ciclo continuo atómico, Conventional Commits en español y reglas de ramas. |
| [**`requisitos.md`**](./docs/01-gobernanza-y-manuales/requisitos.md) | **Guía de Requisitos e Instalación:** SDKs de Windows, C++ Build Tools, dependencias, resolución de problemas y modos de compilación. |

### 2. ⚡ Arquitectura Técnica e Infraestructura (`docs/02-arquitectura-tecnica/`)
| Documento | Descripción y Propósito |
| :--- | :--- |
| [**`arquitectura-tecnica.md`**](./docs/02-arquitectura-tecnica/arquitectura-tecnica.md) | **Arquitectura Técnica y Motor DSP:** Desacoplamiento Tokio/Rayon, adaptadores de tags, optimizador de imágenes y streaming IPC. |

### 3. 🎨 Diseño Visual, UI/UX y Sistema de Diseño (`docs/03-diseno-uiux/`)
| Documento | Descripción y Propósito |
| :--- | :--- |
| [**`diseño-estilo-logica-visual.md`**](./docs/03-diseno-uiux/diseño-estilo-logica-visual.md) | **Manual Canónico de Diseño Visual & UI/UX:** Identidad *Hardware Maquinado & Obsidian Glass*, tokens CSS, física CNC, paleta de formatos, modo claro/oscuro armonizado, barra fluorescente y recetario Tailwind. |

### 4. 🪗 Musicología, Curaduría y Catalogación (`docs/04-musicologia-y-catalogacion/`)
| Documento | Descripción y Propósito |
| :--- | :--- |
| [**`manifiesto-arquitectura.md`**](./docs/04-musicologia-y-catalogacion/manifiesto-arquitectura.md) | **Manifiesto KumbiaTag:** Rescate patrimonial, las 5 vertientes de la cumbia peruana y desambiguación orquestal. |
| [**`manual-catalogacion-e-ingesta.md`**](./docs/04-musicologia-y-catalogacion/manual-catalogacion-e-ingesta.md) | **Manual de Catalogación Fonográfica:** Estructura de carpetas en disco, preservación de soporte físico y normalización. |

### 5. 🎤 Letras, Sincronización y Karaoke (`docs/05-letras-y-karaoke/`)
| Documento | Descripción y Propósito |
| :--- | :--- |
| [**`karaoke.md`**](./docs/05-letras-y-karaoke/karaoke.md) | **Bitácora Técnica de Auditoría de Letras:** Diagnóstico de rendimiento del visor en tiempo real y arquitectura de soporte estático de letras incrustadas. |

### 6. 🤖 Agentes Inteligentes y Skills (`docs/06-agentes-y-skills/`)
| Documento | Descripción y Propósito |
| :--- | :--- |
| [**`catalogo-skills.md`**](./docs/06-agentes-y-skills/catalogo-skills.md) | **Catálogo de Skills y Capacidades:** Inventario operativo de pautas y directivas de ingeniería para agentes de IA. |
