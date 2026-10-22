# Arquitectura de Software: Kumbia Tag (MATA)
> **Modern Audio Tagger & DJ Analyzer (MATA)**  
> Sistema de edición masiva de metadatos de audio con análisis DSP de BPM y Tonalidad Camelot integrado.

---

## 1. Visión General de la Arquitectura

La aplicación adopta los principios de **Clean Architecture** y **Domain-Driven Design (DDD)**, dividiéndose en dos entornos comunicados a través del canal asíncrono IPC de Tauri v2:

```
┌────────────────────────────────────────────────────────────────────────┐
│                          FRONTEND (UI Layer)                           │
│        React 18 + TypeScript + TanStack Virtual + Tailwind + Zustand   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │  IPC (Commands & Events)
┌───────────────────────────────────▼────────────────────────────────────┐
│                      TAURI BRIDGE / API HANDLERS                       │
│        src-tauri/src/commands/ (library, tags, dsp, renamer)           │
├────────────────────────────────────────────────────────────────────────┤
│                   APPLICATION LAYER (Casos de Uso)                     │
│        src-tauri/src/app/ (LibraryScanner, BatchTagger, DspJobRunner)  │
├───────────────────────────────────┬────────────────────────────────────┤
│           CORE / DOMINIO          │     INFRASTRUCTURE (Adaptadores)   │
│   src-tauri/src/domain/           │   src-tauri/src/infrastructure/    │
│   - Value Objects: Bpm, Key       │   - DSP: Symphonia, Tempo, Key     │
│   - Entidades: Track, Metadata    │   - Tags: id3, metaflac, mp4ameta  │
│   - Traits: TagRepository,        │   - FS: FileRenamer (Transaccional)│
│     AudioAnalyzer                 │   - Network: AcoustID, MusicBrainz │
└───────────────────────────────────┴────────────────────────────────────┘
```

---

## 2. Desacoplamiento de Cómputo (CPU-bound vs. I/O-bound)

Uno de los mayores retos técnicos en aplicaciones de audio es evitar el congelamiento de la interfaz de usuario durante el procesamiento numérico intensivo. Kumbia Tag desacopla estrictamente los tipos de carga de trabajo:

```mermaid
sequenceDiagram
    participant UI as Frontend (React + Zustand)
    participant Tokio as Tokio Async Runtime (I/O)
    participant Rayon as Rayon Thread Pool (CPU DSP)
    participant Chan as Crossbeam Channel

    UI->>Tokio: invoke("analyze_batch", paths)
    Tokio->>Rayon: DspJobRunner::run_analysis_stream(paths)
    loop Parallel Audio Decoding & FFT
        Rayon->>Chan: send(AnalysisProgress)
        Chan-->>Tokio: recv()
        Tokio-->>UI: emit("dsp-progress", payload)
        UI->>UI: Update Virtual Table & Progress Bar (60 FPS)
    end
    Tokio-->>UI: emit("dsp-complete")
```

1. **Hilos de Entrada/Salida (Tokio Async Runtime):**
   - Escaneo recursivo de directorios en disco.
   - Lectura rápida de cabeceras de metadatos.
   - Peticiones HTTP externas a APIs remotas (AcoustID, MusicBrainz).
   - Manejo no bloqueante de eventos IPC de Tauri.
2. **Hilos de Procesamiento Numérico (Rayon Job Queue):**
   - Decodificación a PCM normalizado en memoria con `symphonia`.
   - Cálculo de STFT y Flujo Espectral con `rustfft` para estimar BPM.
   - Cálculo de Cromagramas armónicos (HPCP) y correlación de Pearson con perfiles de Krumhansl-Schmuckler para estimar la tonalidad Camelot.
   - Comunicación de progreso a Tokio mediante un canal `crossbeam-channel` sin contención ni pausas en el hilo principal.

---

## 3. Patrones de Diseño Implementados

### A. Patrón Estrategia (Strategy Pattern) en Metadatos
El dominio define el trait:
```rust
pub trait TagRepository: Send + Sync {
    fn can_handle(&self, extension: &str) -> bool;
    fn read(&self, path: &Path) -> Result<AudioMetadata, String>;
    fn write(&self, path: &Path, update: &MetadataUpdate) -> Result<(), String>;
}
```
La capa de aplicación interactúa exclusivamente con `TagRepositoryRegistry`. Cuando se solicita leer o guardar una pista, el registro selecciona en tiempo de ejecución el adaptador adecuado:
- `Id3Adapter`: Archivos `.mp3` (marcos ID3v2.4 `TBPM`, `TKEY`, carátulas `APIC`).
- `FlacAdapter`: Archivos `.flac` (bloques Vorbis `BPM`, `INITIALKEY`, `PICTURE`).
- `Mp4Adapter`: Archivos `.m4a`, `.mp4`, `.aac` (átomos iTunes y carátulas `covr`).

### B. Transaccionalidad en Renombrado (Two-Phase Commit)
Para garantizar la integridad del sistema de archivos y evitar sobreescritura accidental:
1. **Fase 1 (Generación y Dry-run):** `FileRenamer::generate_preview_plan` procesa la plantilla (`%artist% - %title% [%bpm% BPM] [%key%]`), valida la sintaxis y detecta:
   - Colisiones entre pistas del mismo lote (*intra-batch collisions*).
   - Conflictos con archivos ya existentes en disco.
2. **Fase 2 (Ejecución Atómica):** `FileRenamer::execute_transaction` realiza un *pre-flight check*. Si existe aunque sea un solo conflicto no resuelto, la operación se aborta de forma preventiva antes de modificar cualquier archivo en el disco.

### C. Estado Global Reactivo y Puente Tipado
- **Zustand Stores:**
  - `useLibraryStore`: Administra la colección de pistas, filtros de búsqueda, selección simple/rango/múltiple y modificaciones en memoria.
  - `useTaskQueueStore`: Controla el progreso porcentual, las rutas activas en procesamiento DSP y los indicadores visuales.
- **Tipado Fuerte:** Contratos compartidos sincronizados entre `src-tauri/src/domain/` y `src/types/bindings.ts`.

---

## 4. Estructura de Directorios

```
kumbia-tag/
├── Cargo.toml                       # Workspace de Cargo
├── package.json                     # Dependencias de React, Vite, Tailwind, Zustand
├── tsconfig.json                    # Configuración estricta de TypeScript
├── vite.config.ts                   # Bundler Vite configurado para Tauri v2
├── tailwind.config.js               # Paleta dark studio estilo Obsidian/Linear
│
├── src-tauri/                       # ================= BACKEND (RUST) =================
│   ├── Cargo.toml                   # symphonia, rustfft, id3, metaflac, mp4ameta, rayon
│   ├── build.rs
│   ├── tauri.conf.json              # Configuración y permisos de Tauri v2
│   ├── capabilities/default.json
│   └── src/
│       ├── main.rs                  # Entrada principal nativa
│       ├── lib.rs                   # Inicialización y registro de IPC handlers
│       │
│       ├── commands/                # Capa de Entrada IPC (Tauri Handlers)
│       │   ├── mod.rs
│       │   ├── library.rs           # scan_directory
│       │   ├── tags.rs              # read_tracks_metadata, save_tracks_metadata
│       │   ├── dsp.rs               # analyze_batch, analyze_audio_features
│       │   └── renamer.rs           # preview_rename, execute_rename
│       │
│       ├── app/                     # Casos de Uso / Orquestación
│       │   ├── mod.rs
│       │   ├── library_scanner.rs   # Escaneo recursivo de biblioteca
│       │   ├── batch_tagger.rs      # Coordinador transaccional de escritura
│       │   └── job_runner.rs        # Cola de trabajo concurrente (Rayon + Crossbeam)
│       │
│       ├── domain/                  # Lógica de Dominio Pura (Agnóstica a Tauri)
│       │   ├── mod.rs
│       │   ├── track.rs             # Entidad Track, TrackSummary, Reportes
│       │   ├── metadata.rs          # Modelos de etiquetas normalizadas
│       │   ├── bpm.rs               # Value Object Bpm con validación y redondeo
│       │   ├── musical_key.rs       # Conversiones bidireccionales Clásica <-> Camelot
│       │   └── traits/              # Puertos / Interfaces
│       │       ├── mod.rs
│       │       ├── tag_repository.rs
│       │       └── audio_analyzer.rs
│       │
│       └── infrastructure/          # Adaptadores Concretos
│           ├── mod.rs
│           ├── tags/                # Implementaciones de repositorios de tags
│           │   ├── mod.rs           # Registry / Strategy Factory
│           │   ├── id3_adapter.rs   # MP3
│           │   ├── flac_adapter.rs  # FLAC
│           │   └── mp4_adapter.rs   # M4A/AAC
│           ├── dsp/                 # Motor DSP de Señales de Audio
│           │   ├── mod.rs           # SymphoniaAudioAnalyzer
│           │   ├── decoder.rs       # Decodificación PCM a buffers mono normalizados
│           │   ├── tempo.rs         # Spectral Flux + Autocorrelación + Corrección de octava
│           │   └── key.rs           # Cromagrama HPCP + Perfiles Krumhansl-Schmuckler
│           ├── fs/                  # Sistema de archivos
│           │   ├── mod.rs
│           │   └── file_renamer.rs  # Motor transaccional de renombrado
│           └── network/             # Clientes de APIs Externas
│               ├── mod.rs
│               ├── acoustid.rs      # Lookup de huellas acústicas
│               └── musicbrainz.rs   # Metadatos de catálogo oficial
│
└── src/                             # ================= FRONTEND (REACT) ===============
    ├── index.html                   # HTML Bootstrap
    ├── main.tsx                     # React DOM Entrypoint
    ├── index.css                    # Estilos globales y scrollbars de estudio
    │
    ├── components/                  # UI Kit Reutilizable
    │   ├── Button.tsx               # Botón con variantes (primary, secondary, danger, ghost)
    │   ├── Input.tsx                # Campo de texto tipado con labels y validación
    │   ├── Modal.tsx                # Ventana modal accesible con backdrop blur
    │   ├── ProgressBar.tsx          # Barra de progreso porcentual fluida
    │   ├── NavigationSidebar.tsx    # Navegador lateral de carpetas y filtros
    │   └── FooterBar.tsx            # Barra inferior de acciones y estado
    │
    ├── features/                    # Módulos Funcionales por Dominio
    │   ├── track-table/
    │   │   ├── TrackTable.tsx       # Grilla virtualizada (@tanstack/react-virtual)
    │   │   ├── TableColumns.tsx     # Definición de celdas (BPM neón, Camelot sky)
    │   │   └── useTableHotkeys.ts   # Atajos de teclado (Ctrl+A, Esc)
    │   ├── inspector/
    │   │   ├── MetadataEditor.tsx   # Edición simple o en lote
    │   │   └── CoverArtDropzone.tsx # Drag & Drop de carátulas
    │   ├── dsp-analyzer/
    │   │   ├── AnalyzerModal.tsx    # Configuración de rangos de tempo y key
    │   │   └── StatusIndicator.tsx  # Indicador reactivo de actividad DSP
    │   └── batch-renamer/
    │       ├── BatchRenamerModal.tsx# Modal orquestador de renombrado
    │       ├── PatternInput.tsx     # Inserción rápida de tokens y funciones
    │       └── DiffPreview.tsx      # Previsualización "Nombre viejo -> Nombre nuevo"
    │
    ├── stores/                      # Gestión de Estado Global (Zustand)
    │   ├── useLibraryStore.ts       # Colección de pistas, ruta activa, selección
    │   └── useTaskQueueStore.ts     # Seguimiento de tareas de cómputo en segundo plano
    │
    ├── hooks/                       # Hooks Transversales
    │   ├── useTauriEvent.ts         # Listener reactivo tipado para eventos Tauri
    │   └── useFileSystem.ts         # Diálogos nativos y carga de directorios
    │
    └── types/                       # Definiciones TypeScript
        ├── bindings.ts              # Contratos compartidos con el backend Rust
        ├── ui.ts                    # Tipos de interfaz de usuario
        └── index.ts                 # Exportador unificado
```
