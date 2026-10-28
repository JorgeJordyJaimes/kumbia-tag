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

Consulta la guía completa paso a paso en [**`docs/requisitos.md`**](./docs/requisitos.md).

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

Toda la documentación técnica, manuales, bitácoras y especificaciones del proyecto residen centralizadas y vivas en la carpeta [`docs/`](./docs/):

| Documento | Descripción y Propósito |
| :--- | :--- |
| [**`docs/lineamientos.md`**](./docs/lineamientos.md) | **Lineamientos Maestros y Reglas del Proyecto:** Regla de documentación viva, estándares de código, gobernanza de carátulas, BPM, letras, búsqueda, modales y resumen ejecutivo. |
| [**`docs/manual-proyecto.md`**](./docs/manual-proyecto.md) | **Manual Maestro de KumbiaTag:** Guía de uso de las tres vistas (Editor, Explorador, Reproductor), inspector unificado, analizador de discrepancias y controles de selección. |
| [**`docs/arquitectura-tecnica.md`**](./docs/arquitectura-tecnica.md) | **Arquitectura Técnica y Motor DSP:** Desacoplamiento Tokio/Rayon, adaptadores de tags, optimizador de imágenes y streaming IPC. |
| [**`docs/requisitos.md`**](./docs/requisitos.md) | **Guía de Requisitos e Instalación:** SDKs de Windows, C++ Build Tools, dependencias, resolución de problemas y modos de compilación. |
| [**`docs/git-rules.md`**](./docs/git-rules.md) | **Guía Canónica de Flujo Git:** Ciclo continuo atómico, Conventional Commits en español y ramas de prueba UI/UX. |
| [**`docs/estilo-uiux.md`**](./docs/estilo-uiux.md) | **Sistema de Diseño Canónico:** Identidad visual *Hardware Maquinado & Obsidian Glass*, tokens CSS y microinteracciones. |
| [**`docs/diseño-visual.md`**](./docs/diseño-visual.md) | **Bitácora Exhaustiva de Diseño Visual:** Especificación detallada de tokens, geometría, componentes y físicas de interfaz. |
| [**`docs/pruebas-uiux.md`**](./docs/pruebas-uiux.md) | **Arquetipos Visuales y Ramas de Prueba:** Especificación de las 4 opciones de diseño y reglas de ramificación en Git. |
| [**`docs/anexo-optimizacion-uiux.md`**](./docs/anexo-optimizacion-uiux.md) | **Anexo de Física CNC y GPU:** Corrección de micro-háptica mecánica, optimización de desenfoques y radios de curvatura. |
| [**`docs/manual-catalogacion-e-ingesta.md`**](./docs/manual-catalogacion-e-ingesta.md) | **Manual de Catalogación Fonográfica:** Estructura de carpetas en disco, preservación de soporte físico y normalización. |
| [**`docs/manifiesto-arquitectura.md`**](./docs/manifiesto-arquitectura.md) | **Manifiesto KumbiaTag:** Rescate patrimonial, las 5 vertientes de la cumbia peruana y desambiguación orquestal. |
| [**`docs/catalogo-skills.md`**](./docs/catalogo-skills.md) | **Catálogo de Skills y Capacidades:** Inventario operativo de pautas y directivas de ingeniería para agentes de IA. |
| [**`docs/karaoke.md`**](./docs/karaoke.md) | **Bitácora Técnica de Auditoría de Letras:** Diagnóstico de rendimiento del visor en tiempo real y razones de su desactivación. |
| [**`docs/arquitectura_y_soluciones_para_karaoke_local_en_kumbiatag.md`**](./docs/arquitectura_y_soluciones_para_karaoke_local_en_kumbiatag.md) | **Arquitectura de Referencia para Karaoke Local:** Blueprint de ingeniería nativa futura para letras sincronizadas offline. |
