# 🎵 KumbiaTag (Modern Audio Tagger & DJ Analyzer - MATA)

> **Suite nativa de escritorio de alto rendimiento para la preservación fonográfica, catalogación masiva, análisis armónico para DJs (BPM & Camelot Wheel) y reproducción de audio de alta fidelidad.**  
> Especializada en cumbia peruana, chicha, música tropical y discografías en soporte físico (1968–2005 y contemporáneo).

---

## ⚡ Stack Tecnológico

* **Backend / Núcleo Nativo:** [Rust](https://www.rust-lang.org/) + [Tauri v2](https://v2.tauri.app/) (Concurrencia multihilo con Tokio y Rayon).
* **Lectura de audio:** `symphonia` (metadatos y decodificación de soporte).
* **Etiquetado Universal:** `id3`, `metaflac`, `mp4ameta`, compatibilidad ASF/WMA.
* **Frontend:** [React 18.3](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Tailwind CSS](https://tailwindcss.com/) + [Zustand](https://zustand-demo.pmnd.rs/).
* **Virtualización UI:** `@tanstack/react-virtual` (soporte de más de 50.000 pistas a 60 FPS sin congelamientos).
* **Motor Web Audio:** Ecualizador gráfico de 20 bandas AIMP con filtros biquad IIR a 64 bits.

---

## 🚀 Inicio Rápido

### Requisitos Previos
* **Windows 10/11 (64-bit)** con **Visual Studio Build Tools (C++ / VCTools)** instalado.
* **Rust Toolchain** estable (`cargo`, `rustc` en target `x86_64-pc-windows-msvc`).
* **Node.js** v18+ (recomendado LTS v20 o v22).

Consulta la guía detallada de instalación en [**`docs/05-entorno-y-operacion/instalacion-y-entorno.md`**](./docs/05-entorno-y-operacion/instalacion-y-entorno.md).

### Instalación y Compilación
```powershell
# 1. Instalar dependencias del frontend
npm install

# 2. Validar compilación de TypeScript y empaquetado Vite
npm run build

# 3. Ejecutar pruebas unitarias del frontend
npm test

# 4. Validar compilación nativa de Rust en el backend
cargo check --manifest-path src-tauri/Cargo.toml

# 5. Ejecutar pruebas unitarias del dominio Rust
cargo test --manifest-path src-tauri/Cargo.toml
```

### Ejecución
```powershell
# Modo Aplicación de Escritorio Nativa (Tauri v2 + Rust)
npm run tauri dev

# Modo Previsualización Web Rápida (Vite Dev Server)
npm run dev
```

### Instalador de Windows
```powershell
npm run tauri build
```
Genera el instalador NSIS en `src-tauri/target/release/bundle/nsis/` (por ejemplo, `KumbiaTag_0.9.0_x64-setup.exe`). Es una instalación **por usuario**, en español y **sin firma de código**: Windows SmartScreen puede mostrar el aviso de «editor desconocido» la primera vez.

---

## 📚 Documentación Canónica del Proyecto

Toda la especificación técnica, arquitectura, diseño y manuales de KumbiaTag se gestionan bajo el sistema documental maestro en [`docs/`](./docs/README.md):

* 🗺️ **[Mapa de Consulta Rápida ("Si buscas X, abre Y")](./docs/README.md#1-🗺️-mapa-de-consulta-rápida-si-buscas-x-abre-y)**
* 🎯 **[Presentación y Visión del Proyecto](./docs/01-proyecto/presentacion.md)**
* 💽 **[Glosario de Términos del Dominio](./docs/01-proyecto/glosario.md)**
* 🏛️ **[Arquitectura Técnica Tokio/Rayon y Audio](./docs/03-arquitectura/arquitectura.md)**
* 🏷️ **[Modelo de Datos y Mapeo de Tags Físicos](./docs/03-arquitectura/modelo-de-datos.md)**
* 🎨 **[Sistema de Diseño Visual Obsidian Glass](./docs/04-diseno/sistema-visual.md)**
* 📊 **[Protocolo de Rendimiento y Benchmarking](./docs/06-calidad/rendimiento.md)**
* 🔄 **[Reglas de Git y Flujo de Trabajo Continuo](./docs/07-gestion/git.md)**
* 🧠 **[Catálogo de Skills de OpenCode](./docs/07-gestion/catalogo-skills.md)**
* 🤖 **[Directivas para Agentes de IA](./AGENTS.md)**
