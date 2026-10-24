# 🏛️ Arquitectura Técnica y Motor de Audio: KumbiaTag (MATA)
> **Modern Audio Tagger & DJ Analyzer (MATA) // Especificación de Ingeniería de Software**  
> *Flujo de Datos Asíncrono, Desacoplamiento de Cómputo Tokio/Rayon, Puente IPC en Tauri v2 y Adaptadores de Audio*

---

## 1. 🌐 Visión Global de la Arquitectura

**KumbiaTag** está diseñado bajo los principios de **Clean Architecture** y **Domain-Driven Design (DDD)**, estructurándose en tres capas fundamentales interconectadas a través del canal asíncrono y tipado de **Tauri v2 IPC**:

```mermaid
flowchart TD
    subgraph FrontendLayer["1. Capa de Presentación (React 19 + TypeScript)"]
        UI["Interfaz Virtualizada a 60 FPS\n(TrackTable @tanstack/react-virtual)"]
        Stores["Zustand State Stores\n(useLibraryStore, usePlayerStore, useStatsStore)"]
        AudioEngine["Motor de Reproducción HTML5 Directo\n(convertFileSrc + loadViaBlob fallback)"]
        LyricsModule["Servicio de Letras Sincronizadas\n(Parser LRC + LRCLIB REST API)"]
        
        UI <--> Stores
        Stores --> AudioEngine
        Stores --> LyricsModule
    end

    subgraph IPCLayer["2. Capa de Puente IPC (Tauri v2 Inter-Process Communication)"]
        Commands["Comandos Invoke Asíncronos\n(scan_folder, write_metadata, analyze_batch)"]
        EventStream["Streaming Unidireccional de Eventos\n(library-track-chunk, dsp-progress, dsp-complete)"]
        AssetProtocol["Tauri Custom Protocol (asset.localhost)\n(Streaming de bytes de audio y cover art)"]
    end

    subgraph RustBackend["3. Capa de Dominio e Infraestructura (Rust Core)"]
        subgraph IORuntime["Runtime I/O Asíncrono (Tokio)"]
            Scanner["LibraryScanner\n(Recorrido recursivo no bloqueante de directorios)"]
            TagRegistry["TagRepositoryRegistry\n(Id3Adapter, FlacAdapter, Mp4Adapter, Lofty)"]
            Renamer["FileRenamer Engine\n(Two-Phase Commit: Pre-flight check y ejecución atómica)"]
        end

        subgraph CPUPool["Threadpool de Cómputo DSP Paralelo (Rayon)"]
            Decoder["Symphonia Audio Decoder\n(Conversión a muestras PCM normalizadas f32)"]
            BpmEngine["BpmDetector (STFT + Spectral Flux)\n(Detección rítmica y tempo de alta precisión)"]
            KeyEngine["KeyDetector (HPCP + Krumhansl-Schmuckler)\n(Cromagrama armónico y mapeo a Rueda Camelot)"]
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

El mayor desafío en las suites de audio es procesar lotes masivos de gigabytes sin degradar la capacidad de respuesta de la interfaz de usuario. KumbiaTag implementa una separación arquitectónica estricta:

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
            Rayon->>Rayon: KeyDetector::correlate_camelot()
            Rayon->>Chan: send(ProgressChunk)
        end
    and Transmisión en Streaming a Tokio
        loop Consumo no bloqueante
            Chan-->>Tokio: recv()
            Tokio-->>UI: emit("dsp-progress", { current, total, bpm, key })
            UI->>UI: Actualiza Tabla Virtual y Stores (Sin UI Freeze)
        end
    end

    Tokio-->>UI: emit("dsp-complete")
```

### Justificación Técnica:
* **Hilos de Entrada/Salida (Tokio):** No realizan cálculos matemáticos pesados; atienden lecturas de cabeceras de archivos, eventos de ventana y peticiones IPC instantáneamente.
* **Hilos de Procesamiento Numérico (Rayon):** Utilizan la totalidad de núcleos disponibles del procesador para calcular Transformadas Rápidas de Fourier (FFT) y matrices cromáticas sin competir con el hilo principal del sistema operativo.

---

## 3. 🧩 Patrones de Diseño Implementados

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

El registro `TagRepositoryRegistry` evalúa la extensión del archivo y delega la operación al adaptador de bajo nivel especializado:
* **Id3Adapter (`id3`):** Para MP3 y AIFF (marcos `TIT2`, `TPE1`, `TALB`, `TBPM`, `TKEY`, carátulas `APIC`).
* **FlacAdapter (`metaflac`):** Para FLAC (bloques Vorbis Comments `TITLE`, `ARTIST`, `BPM`, `INITIALKEY`, bloques `PICTURE`).
* **Mp4Adapter (`mp4ameta`):** Para M4A/AAC de Apple (átomos `©nam`, `©ART`, `tmpo`, `covr`).
* **LoftyAdapter (`lofty`):** Adaptador universal para OGG, OPUS, WMA y WAV con soporte para RIFF INFO e ID3 embebido.

---

### B. Transaccionalidad en Renombrado Masivo (Two-Phase Commit)
Para prevenir la pérdida de archivos o la corrupción por rutas colisionantes, el renombrador por lotes opera bajo un patrón transaccional de dos fases:

1. **Fase 1: Pre-flight Check y Plan de Simulación (Dry-Run):**
   * El usuario define una plantilla (ej. `%track% - %artist% - %title% [%bpm% BPM] [%key%]`).
   * `FileRenamer::generate_preview_plan` analiza la sintaxis y valida si la nueva ruta proyectada colisiona con:
     * Otro archivo dentro del mismo lote de renombrado (*intra-batch collision*).
     * Un archivo preexistente en el disco físico.
   * Si se detecta un conflicto, se genera una advertencia roja y se bloquea la ejecución.
2. **Fase 2: Ejecución Atómica:**
   * La operación se confirma únicamente si todas las rutas están libres y verificadas.
   * La ejecución se realiza en una sola transacción en disco, actualizando de forma inmediata las rutas registradas en el store de la biblioteca.

---

### C. Motor de Reproducción Nativo en Frontend (Sin Web Audio Taint)
A diferencia de reproductores web convencionales que canalizan el elemento `<audio>` a través de un `AudioContext.createMediaElementSource()`, KumbiaTag utiliza **reproducción directa HTML5** alimentada mediante:

1. **Protocolo de Recursos de Tauri (`convertFileSrc(track.path)`):** Carga los bytes de forma instantánea a través del protocolo nativo local `http://asset.localhost/`.
2. **Respaldo Asíncrono por Blobs (`loadViaBlob`):** Si un códec o ruta de red no es admitida directamente por el protocolo del webview, el backend lee los bytes mediante el comando `read_audio_file` y genera un `Blob` en memoria local (`URL.createObjectURL(blob)`).
3. **Garantía Anti-Silencio:** Al no estar supeditado a restricciones de CORS de la Web Audio API, el audio se envía sin interrupciones ni desincronización directamente a la tarjeta de sonido del sistema operativo.

---

## 4. 🗃️ Modelo de Datos y Tipos Compartidos (TypeScript & Rust)

El contrato de datos entre Rust (`src-tauri/src/domain/metadata.rs`) y TypeScript (`src/types/bindings.ts`) se sincroniza estrictamente:

```typescript
export interface AudioMetadata {
  path: string;
  filename: string;
  format: string;            // flac, mp3, wav, m4a, ogg, etc.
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
  lyrics?: string;           // Letras incrustadas (formato LRC o texto)
}
```

---

## 5. 📊 Algoritmos de Análisis Acústico Digital (DSP)

### 5.1. Detección de Tempo (BPM)
1. **Decodificación a 22.050 Hz Mono:** La pista se remuestrea a un canal mono de 22.050 Hz para optimizar la ventana de análisis.
2. **Short-Time Fourier Transform (STFT):** Se divide la señal en ventanas Hanning de 1024 muestras con solapamiento del 50%.
3. **Flujo Espectral (Spectral Flux):** Se calcula la primera derivada positiva de la energía en bandas de frecuencia bajas y medias (bombo, congas, bajo).
4. **Autocorrelación Periódica:** Se identifican los intervalos de picos rítmicos más probables dentro del rango de 70 a 160 BPM, aplicando una curva de preferencia estadística típica de la cumbia y el sonido tropical (90–115 BPM).

### 5.2. Detección de Clave Armónica (Camelot Key)
1. **Harmonic Pitch Class Profile (HPCP):** Se genera un vector cromagrama de 12 clases de tono ($C, C\sharp, D, D\sharp, \dots, B$).
2. **Filtrado de Armónicos:** Se eliminan los sobretonos de instrumentos percusivos y armónicos no tonales.
3. **Correlación de Pearson:** El vector de energía cromática se correlaciona contra los 24 perfiles tonales canónicos de **Krumhansl-Schmuckler** (12 mayores y 12 menores).
4. **Mapeo Camelot:** La tonalidad con mayor coeficiente de correlación se traduce a la notación de la Rueda Camelot (ej. $C\text{ mayor} \rightarrow \text{8B}$, $A\text{ menor} \rightarrow \text{8A}$).
