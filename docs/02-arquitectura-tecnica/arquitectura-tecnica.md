# 🏛️ Arquitectura Técnica y Motor de Audio: KumbiaTag (MATA)
> **Modern Audio Tagger & DJ Analyzer (MATA) // Especificación de Ingeniería de Software**  
> *Flujo de Datos Asíncrono, Desacoplamiento de Cómputo Tokio/Rayon, Puente IPC en Tauri v2, Adaptadores de Audio y Optimización de Medios*

---

## 1. 🌐 Visión Global de la Arquitectura

**KumbiaTag** está diseñado bajo los principios de **Clean Architecture** y **Domain-Driven Design (DDD)**, estructurándose en capas claramente delimitadas que se comunican a través del canal asíncrono y tipado de **Tauri v2 IPC**:

```
┌────────────────────────────────────────────────────────────────────────┐
│                          FRONTEND (UI Layer)                           │
│        React 19 + TypeScript + TanStack Virtual + Tailwind + Zustand   │
│   (TrackTable, MetadataEditor, ExplorerView, PlayerView, Modales)      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │  IPC (Commands & Streaming Events)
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
│   - Entidades: Track, Metadata    │   - Tags: id3, metaflac, mp4, wma  │
│   - Traits: TagRepository,        │   - FS: FileRenamer (Two-Phase)    │
│     AudioAnalyzer                 │   - Protocol: asset.localhost      │
└───────────────────────────────────┴────────────────────────────────────┘
```

```mermaid
flowchart TD
    subgraph FrontendLayer["1. Capa de Presentación (React 19 + TypeScript)"]
        UI["Interfaz Virtualizada a 60 FPS\n(TrackTable @tanstack/react-virtual)"]
        Stores["Zustand State Stores\n(useLibraryStore, usePlayerStore, useStatsStore)"]
        AudioEngine["Motor de Reproducción HTML5 Directo\n(convertFileSrc + loadViaBlob fallback)"]
        ImageOptimizer["Optimizador de Carátulas\n(imageOptimizer: Resize & Compress)"]
        DiscrepancyEngine["Servicio de Discrepancias\n(Levenshtein + Normalización Tipográfica)"]
        
        UI <--> Stores
        Stores --> AudioEngine
        UI --> ImageOptimizer
        UI --> DiscrepancyEngine
    end

    subgraph IPCLayer["2. Capa de Puente IPC (Tauri v2 Inter-Process Communication)"]
        Commands["Comandos Invoke Asíncronos\n(scan_folder, save_tracks_metadata, analyze_batch)"]
        EventStream["Streaming Unidireccional de Eventos\n(library-track-chunk, dsp-progress, dsp-complete)"]
        AssetProtocol["Tauri Custom Protocol (asset.localhost)\n(Streaming local de audio y cover art)"]
    end

    subgraph RustBackend["3. Capa de Dominio e Infraestructura (Rust Core)"]
        subgraph IORuntime["Runtime I/O Asíncrono (Tokio)"]
            Scanner["LibraryScanner\n(Recorrido recursivo no bloqueante de directorios)"]
            TagRegistry["TagRepositoryRegistry\n(Id3Adapter, FlacAdapter, Mp4Adapter, WmaAdapter)"]
            Renamer["FileRenamer Engine\n(Two-Phase Commit: Pre-flight check y ejecución atómica)"]
        end

        subgraph CPUPool["Threadpool de Cómputo DSP Paralelo (Rayon)"]
            Decoder["Symphonia Audio Decoder\n(Conversión a muestras PCM normalizadas f32)"]
            BpmEngine["BpmDetector (STFT + Spectral Flux + Autocorrelación)\n(Estimación de Tempo de alta precisión)"]
        end
    end

    Stores <--> Commands
    EventStream --> Stores
    AudioEngine <--> AssetProtocol

    Commands <--> IORuntime
    Commands <--> CPUPool
    IORuntime <--> AssetProtocol
    CPUPool -- "crossbeam-channel" --> IORuntime
```

---

## 2. ⚡ Desacoplamiento de Cómputo: I/O Asíncrono vs. CPU-bound DSP

El mayor desafío en las suites de audio es procesar colecciones masivas de decenas de miles de archivos sin degradar la capacidad de respuesta de la interfaz de usuario:

```mermaid
sequenceDiagram
    autonumber
    participant UI as Frontend (React + Zustand)
    participant Tokio as Tokio Async Runtime (I/O)
    participant Rayon as Rayon ThreadPool (CPU DSP)
    participant Chan as Crossbeam Channel

    UI->>Tokio: invoke("analyze_batch", { paths })
    Tokio->>Rayon: DspJobRunner::run_stream(paths)
    
    par Paralelismo en Rayon (Todos los Cores)
        loop Por cada archivo de audio
            Rayon->>Rayon: Symphonia::decode_pcm_f32()
            Rayon->>Rayon: BpmDetector::calculate_flux_peaks()
            Rayon->>Chan: send(ProgressChunk)
        end
    and Transmisión en Streaming a Tokio
        loop Consumo no bloqueante
            Chan-->>Tokio: recv()
            Tokio-->>UI: emit("dsp-progress", { current, total, bpm })
            UI->>UI: Actualiza Tabla Virtual y Stores (Sin UI Freeze)
        end
    end

    Tokio-->>UI: emit("dsp-complete")
```

### Justificación Técnica:
* **Hilos de Entrada/Salida (Tokio):** Atienden lecturas de cabeceras de archivos, recorridos recursivos en streaming y comandos IPC instantáneamente sin bloquear la interfaz.
* **Hilos de Procesamiento Numérico (Rayon):** Utilizan la totalidad de núcleos disponibles del procesador para decodificar PCM y calcular Transformadas Rápidas de Fourier (FFT) para la estimación de BPM.
* **Canal Crossbeam Sin Contención:** La comunicación de progreso entre Rayon y Tokio se realiza mediante canales `crossbeam_channel::unbounded()`, evitando el bloqueo del bucle principal del sistema operativo.

---

## 3. 🧩 Patrones de Diseño y Motores Especializados

### A. Patrón Estrategia (Strategy Pattern) en Metadatos de Audio
Para soportar archivos `.mp3`, `.flac`, `.wav`, `.m4a`, `.aac`, `.ogg`, `.aiff`, `.wma` y `.opus` sin código acoplado, el dominio define el trait unificado `TagRepository`:

```rust
pub trait TagRepository: Send + Sync {
    fn can_handle(&self, extension: &str) -> bool;
    fn read(&self, path: &Path) -> Result<AudioMetadata, String>;
    fn write(&self, path: &Path, update: &MetadataUpdate) -> Result<(), String>;
    fn extract_cover(&self, path: &Path) -> Result<Option<CoverArt>, String>;
}
```

El registro `TagRepositoryRegistry` evalúa la extensión del archivo y delega la operación al adaptador de bajo nivel correspondiente:
* **Id3Adapter (`id3`):** Para MP3 y AIFF (marcos `TIT2`, `TPE1`, `TALB`, `TBPM`, `TKEY`, `COMM`, `USLT`, `TCAT` y carátulas `APIC`).
* **FlacAdapter (`metaflac`):** Para FLAC (bloques Vorbis Comments `TITLE`, `ARTIST`, `BPM`, `INITIALKEY`, `COMMENT`, `LYRICS` y bloques `PICTURE`).
* **Mp4Adapter (`mp4ameta`):** Para M4A/AAC (átomos `©nam`, `©ART`, `tmpo`, `covr`, `©lyr`).
* **WmaAdapter:** Para WMA con compatibilidad nativa ASF y cabeceras ID3 embebidas (escritura de `TBPM`, `TKEY`, `COMM`, `USLT`, `TCAT` e imágenes frontales).

---

### B. Motor de Optimización de Carátulas e Imágenes (`imageOptimizer.ts`)
Para evitar el colapso de memoria y los bloqueos en el Explorador de Windows provocados por carátulas de 2048×2048 px de más de 3 MB:
1. **Detección Automática de Carga:** Si la imagen supera un umbral de resolución o peso, se procesa en el cliente mediante un canvas acelerado por GPU antes de enviarse al backend.
2. **Re-escalado y Compresión Inteligente:** Normaliza la imagen a un máximo de 1000×1000 px en JPEG de alta calidad con compresión de crominancia 4:2:0, reduciendo el peso de ~3 MB a ~250-400 KB sin pérdida apreciable de nitidez en pantallas Retina o 4K.
3. **Pipeline de Guardado Exclusivo (`handleSaveCoverOnly`):** Permite persistir de forma atómica únicamente los bytes de la carátula sin alterar ni sobreescribir las etiquetas de metadatos de texto.

---

### C. Motor del Analizador de Discrepancias (`discrepancyService.ts`)
Módulo algorítmico diseñado para auditar colecciones fonográficas y resolver inconsistencias tipográficas:
1. **Normalización Fonética y Tipográfica:** Elimina dobles espacios invisibles, recorta extremos (`trim`), y remueve diacríticos/tildes en una cadena sombra de comparación.
2. **Clustering por Distancia de Levenshtein:** Agrupa variantes textuales cuya distancia de edición sea menor o igual al umbral configurado ($1$ o $2$ caracteres de diferencia).
3. **Sugerencia Canónica:** Selecciona automáticamente la variante más frecuente dentro de la biblioteca como candidata a destino.
4. **Pila Transaccional de Deshacer (Undo Stack):** Almacena el snapshot previo de las pistas modificadas permitiendo revertir los cambios en disco con un solo clic.

---

### D. Transaccionalidad en Renombrado Masivo (Two-Phase Commit)
Para prevenir la pérdida de archivos o la corrupción por rutas colisionantes, el renombrador por lotes opera bajo un patrón transaccional de dos fases:

1. **Fase 1: Pre-flight Check y Plan de Simulación (Dry-Run):**
   * El usuario define una plantilla (ej. `%track% - %artist% - %title% [%bpm% BPM]`).
   * `FileRenamer::generate_preview_plan` analiza la sintaxis y valida si la nueva ruta proyectada colisiona con otro archivo del lote o un archivo preexistente en disco.
   * Si se detecta un conflicto, se bloquea la ejecución y se resalta la fila en rojo.
2. **Fase 2: Ejecución Atómica:**
   * La operación se confirma únicamente si todas las rutas están validadas.
   * Se ejecuta la transacción física en disco, actualizando de inmediato las rutas en el store de la biblioteca.

---

### E. Motor de Reproducción Nativo en Frontend (Sin Web Audio Taint)
KumbiaTag utiliza **reproducción directa HTML5** alimentada mediante:
1. **Protocolo de Recursos de Tauri (`convertFileSrc(track.path)`):** Carga los bytes de forma instantánea a través del protocolo nativo local `http://asset.localhost/`.
2. **Respaldo Asíncrono por Blobs (`loadViaBlob`):** Si un códec o ruta no es admitida directamente por el protocolo del webview, el backend lee los bytes mediante el comando `read_audio_file` y genera un `Blob` en memoria local (`URL.createObjectURL(blob)`).
3. **Garantía Anti-Silencio:** Al no estar supeditado a restricciones de CORS de la Web Audio API, el audio se envía sin interrupciones ni desincronización directamente a la tarjeta de sonido del sistema operativo.

---

## 4. 🗃️ Modelo de Datos y Tipos Compartidos (TypeScript & Rust)

El contrato de datos entre Rust (`src-tauri/src/domain/metadata.rs`) y TypeScript (`src/types/bindings.ts`) se sincroniza estrictamente:

```typescript
export interface AudioMetadata {
  path: string;
  filename: string;
  format: string;            // flac, mp3, wav, m4a, ogg, wma, aiff, opus
  title?: string;            // Nombre de la canción / tema
  artist?: string;           // Grupo / Orquesta / Intérprete principal
  album_artist?: string;     // Cantante solista / Artista del álbum
  album?: string;            // Nombre de la producción o LP
  year?: number;             // Año de lanzamiento original
  genre?: string;            // Género musical (Cumbia Peruana, Chicha, etc.)
  track_number?: number;     // Número de pista
  total_tracks?: number;     // Total de pistas del álbum
  disc_number?: number;      // Número de disco (1 o 2)
  publisher?: string;        // Sello discográfico (Infopesa, Horóscopo, Sono Radio)
  catalog_number?: string;   // Código de matriz / catálogo comercial
  comment?: string;          // Comentarios o anotaciones
  
  // Métricas Técnicas y DJ
  bpm?: number;              // Tempo numérico exacto (ej. 96.0)
  initial_key?: string;      // Tonalidad estándar / Camelot (ej. "8A" / "Am")
  duration_secs?: number;    // Duración total calculada en segundos
  bitrate_kbps?: number;     // Tasa de bits
  sample_rate?: number;      // Frecuencia de muestreo (44100, 96000)
  channels?: number;         // Canales (1: Mono, 2: Stereo)
  
  // Recursos Multimedia
  has_cover: boolean;        // Indicador de carátula incrustada
  cover_mime?: string;       // image/jpeg, image/png
  lyrics?: string;           // Letras incrustadas (formato LRC o texto plano)
  has_lyrics: boolean;       // Indicador booleano de letra incrustada
}
```

---

## 5. 📊 Algoritmos de Análisis Acústico Digital (DSP)

### Detección de Tempo (BPM)
1. **Decodificación a 22.050 Hz Mono:** La pista se remuestrea a un canal mono de 22.050 Hz para optimizar la ventana de análisis.
2. **Short-Time Fourier Transform (STFT):** Se divide la señal en ventanas Hanning de 1024 muestras con solapamiento del 50%.
3. **Flujo Espectral (Spectral Flux):** Se calcula la primera derivada positiva de la energía en bandas de frecuencia bajas y medias (bombo, congas, timbales, bajo).
4. **Autocorrelación Periódica:** Se identifican los intervalos de picos rítmicos más probables dentro del rango de 70 a 180 BPM, aplicando corrección de octava (mitad o doble de tempo).
5. **Aislamiento de Armonía (Camelot):** El análisis automático se concentra exclusivamente en BPM, permitiendo la asignación manual de Camelot Key con paleta de color oficial de Virtual DJ.

---

## 6. 📂 Estructura de Directorios del Código Fuente

```text
editor-etiquetas/
├── docs/                                # Documentación canónica viva en 6 subcarpetas
│   ├── 01-gobernanza-y-manuales/        # Reglas del proyecto, estándares, manual y requisitos
│   │   ├── lineamientos.md              # 12 reglas maestras, lineamientos y doc viva
│   │   ├── manual-proyecto.md           # Manual maestro de características de KumbiaTag
│   │   ├── git-rules.md                 # Convenciones de Git y flujo continuo
│   │   └── requisitos.md                # Dependencias, SDKs y compilación en Windows
│   ├── 02-arquitectura-tecnica/         # Especificación técnica profunda de la aplicación
│   │   └── arquitectura-tecnica.md      # Arquitectura Tokio/Rayon, IPC, streaming y DSP
│   ├── 03-diseno-uiux/                  # Sistema de diseño unificado y tokens visuales
│   │   └── diseño-estilo-logica-visual.md # Compendio de identidad, tokens, modos y componentes
│   ├── 04-musicologia-y-catalogacion/   # Fundamentos musicológicos e ingesta fonográfica
│   │   ├── manifiesto-arquitectura.md   # Manifiesto histórico y musicológico de cumbia
│   │   └── manual-catalogacion-e-ingesta.md # Metodología de carpetas y normalización
│   ├── 05-letras-y-karaoke/             # Estado y arquitectura del subsistema de letras
│   │   └── karaoke.md                   # Bitácora técnica y soporte estático de letras
│   └── 06-agentes-y-skills/             # Directivas de IA y catálogo de capacidades
│       └── catalogo-skills.md           # Inventario operativo de capacidades para agentes
├── src/                                 # Frontend de la aplicación (React 19 + TypeScript)
│   ├── components/                      # Primitivas y componentes transversales
│   │   ├── Button.tsx, Input.tsx, Modal.tsx, ConfirmModal.tsx
│   │   ├── FormatBadge.tsx              # Insignias cromáticas universales de formato
│   │   ├── HeaderToolbar.tsx            # Barra superior con búsqueda, filtros y acciones
│   │   ├── MusicBeeBottomPlayer.tsx     # Consola horizontal inferior de audio
│   │   └── SpectrumVisualizer.tsx       # Vúmetro reactivo de frecuencias
│   ├── features/                        # Módulos de dominio aislados
│   │   ├── batch-renamer/               # Renombrado masivo transaccional
│   │   ├── discrepancy-analyzer/        # Auditoría ortográfica y corrector fonográfico
│   │   ├── dsp-analyzer/                # Configuración y ejecución de análisis BPM
│   │   ├── explorer/                    # Vista Explorador facetado por Grupos y Cantantes
│   │   ├── inspector/                   # MetadataEditor unificado y CoverArtDropzone
│   │   ├── player/                      # Vista Reproductor inmersivo
│   │   └── track-table/                 # Tabla virtualizada de alto rendimiento
│   ├── services/                        # Servicios auxiliares (imageOptimizer, coverCache)
│   ├── stores/                          # Stores reactivos de Zustand
│   └── types/                           # Contratos tipados TypeScript / Rust
└── src-tauri/                           # Backend nativo de alto rendimiento (Rust)
    ├── src/
    │   ├── app/                         # Casos de uso (LibraryScanner, BatchTagger, DspJobRunner)
    │   ├── commands/                    # Handlers IPC de Tauri (library, tags, dsp, renamer)
    │   ├── domain/                      # Entidades puras y Value Objects (Bpm, Key, Metadata)
    │   └── infrastructure/              # Adaptadores de Tags (id3, metaflac, mp4, wma) y DSP
    └── Cargo.toml                       # Dependencias nativas de Rust
```
