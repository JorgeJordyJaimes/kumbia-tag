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


---

## ⚡ Telemetría y Profiler en Tiempo Real (`Ctrl + Shift + P`)

KumbiaTag cuenta con un **panel de diagnóstico de rendimiento integrado** para monitorear la fluidez y aislar cuellos de botella en laptops o equipos con gráficos integrados:

* **Atajo Global:** Presiona `Ctrl + Shift + P` en cualquier momento para abrir el profiler flotante.
* **Métricas en Vivo:** FPS medidos con anillo de 600 fotogramas, percentiles de frame time ($p50$, $p95$, $p99$), memoria heap de JavaScript y conteo de tareas largas ($>50\text{ ms}$).
* **Interruptores A/B de Aislamiento:** Activa o desactiva con un solo clic sombras (`fx-off`), filtros (`filter-off`), desenfoques de fondo (`blur-off`), degradados (`grad-off`) o todo junto (`ALL-OFF`) para saber al instante si la lentitud proviene del fill-rate de la GPU o del hilo principal de React.
* **Diagnóstico de Almacenamiento:** Análisis desacoplado entre el tiempo de lectura/escritura física en discos mecánicos USB (`F:\Musica`) y la velocidad pura de renderizado en memoria RAM.

## 📚 Índice Canónico de Documentación (`docs/`)

Toda la documentación técnica, manuales, bitácoras y especificaciones del proyecto residen centralizadas y vivas en la carpeta [`docs/`](./docs/), organizada en **6 categorías temáticas**:

### 1. 🏛️ Gobernanza, Reglas y Manuales Generales (`docs/01-gobernanza-y-manuales/`)
| Documento | Descripción y Propósito |
| :--- | :--- |
| [**`lineamientos.md`**](./docs/01-gobernanza-y-manuales/lineamientos.md) | **Lineamientos Maestros y Reglas del Proyecto:** Regla de documentación viva, estándares de código, gobernanza de carátulas, BPM, letras, búsqueda, modales y resumen ejecutivo. |
| [**`manual-proyecto.md`**](./docs/01-gobernanza-y-manuales/manual-proyecto.md) | **Manual Maestro de KumbiaTag:** Guía de uso de las tres vistas (Editor, Explorador, Reproductor), inspector unificado, analizador de discrepancias y controles de selección. |
| [**`git-rules.md`**](./docs/01-gobernanza-y-manuales/git-rules.md) | **Guía Canónica de Flujo Git:** Ciclo continuo atómico, Conventional Commits en español y reglas de ramas. |
| [**`requisitos.md`**](./docs/01-gobernanza-y-manuales/requisitos.md) | **Guía de Requisitos e Instalación:** SDKs de Windows, C++ Build Tools, dependencias, resolución de problemas y modos de compilación. |
| [**`PERF-RUN.md`**](./docs/01-gobernanza-y-manuales/PERF-RUN.md) | **Manual Operativo de Rendimiento:** Guía de uso del profiler `Ctrl+Shift+P`, ejecución de los escenarios E1 a E16 y diagnóstico de cuellos de botella en laptop vs. PC. |

### 2. ⚡ Arquitectura Técnica e Infraestructura (`docs/02-arquitectura-tecnica/`)
| Documento | Descripción y Propósito |
| :--- | :--- |
| [**`arquitectura-tecnica.md`**](./docs/02-arquitectura-tecnica/arquitectura-tecnica.md) | **Arquitectura Técnica y Motor DSP:** Desacoplamiento Tokio/Rayon, adaptadores de tags, optimizador de imágenes y streaming IPC. |
| [**`protocolo-medicion-rendimiento.md`**](./docs/02-arquitectura-tecnica/protocolo-medicion-rendimiento.md) | **Protocolo Canónico de Medición de Rendimiento:** Escenarios de prueba, métricas de telemetría y matriz de experimentos A/B. |
| [**`resultados-rendimiento-PC.md`**](./docs/02-arquitectura-tecnica/resultados-rendimiento-PC.md) | **Línea Base en PC de Escritorio:** Ficha técnica explícita (Ryzen 5 5600X, RTX 3070, 32GB RAM, 240 Hz), 16 escenarios probados y comparativa SSD NVMe vs. Disco Extraíble USB mecánico `F:\`. |
| [**`resultados-rendimiento-laptop.md`**](./docs/02-arquitectura-tecnica/resultados-rendimiento-laptop.md) | **Línea Base en Laptop (Ryzen 5 7520U):** Diagnóstico en entorno portátil Lenovo (Radeon 610M, LPDDR5), doble medición (enchufada vs. batería), aislamiento de cuellos de botella con disco mecánico USB y perfil A/B recomendado. |
| [**`resultados-rendimiento-laptop-post-optimizacion.md`**](./docs/02-arquitectura-tecnica/resultados-rendimiento-laptop-post-optimizacion.md) | **Resultados Post-Optimización en Laptop:** Verificación empírica completa de las Fases A, B y C: 60 FPS estables en batería, arranque en 0.8 s desde SSD, análisis BPM $4\times$ más rápido y GPU desahogada. |
| [**`optimizacion-resultados.md`**](./docs/02-arquitectura-tecnica/optimizacion-resultados.md) | **Bitácora de Tareas de Optimización:** Registro técnico paso a paso de cada tarea ejecutada (A1–A8, B1–B5, C1–C2) y estado de verificación. |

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
