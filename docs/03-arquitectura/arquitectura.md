# Arquitectura Técnica y Motor de Procesamiento: KumbiaTag

> **Propósito:** Describir la arquitectura de software, el modelo de concurrencia multihilo, el flujo de datos y los subsistemas de KumbiaTag.  
> **Responde a:** ¿Cómo interactúan el frontend de React y el backend de Rust? ¿Cómo se desacoplan las tareas de E/S y cómputo matemático? ¿Cómo funciona el motor de audio y la cadena de ecualización?  
> **Fuente principal de:** Diagramas de arquitectura, modelo de concurrencia (Tokio vs. Rayon), estructura modular del código y flujo de reproducción.  
> **No contiene (ver):** Mapeo de campos y etiquetas → [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md); Contrato de comandos IPC → [03-arquitectura/interfaces.md](./interfaces.md); Decisiones técnicas → [03-arquitectura/decisiones.md](./decisiones.md).  
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md).  
> **Entregar a otra IA para:** Modificar el backend de Rust, agregar nuevos comandos IPC, optimizar el rendimiento del motor o implementar nuevos procesadores de audio.  
> **Estado:** VIGENTE · **Última revisión:** 2026-12-06 · **Describe la versión:** v0.13.0

---

## 1. 🌐 Visión Global del Sistema

KumbiaTag se implementa bajo los principios de **Clean Architecture** y **Domain-Driven Design (DDD)**, delimitando estrictamente las responsabilidades entre el proceso nativo del sistema operativo (Rust) y el proceso de renderizado web (Tauri Webview / React 18):

```mermaid
flowchart TD
    subgraph Frontend["1. Capa de Presentación (React 18 + TypeScript)"]
        UI["Interfaz Gráfica Virtualizada\n(TrackTable @tanstack/react-virtual)"]
        Stores["Zustand Stores\n(Library, Player, Equalizer, TaskQueue)"]
        AudioPipeline["Motor Web Audio\n(Preamp Gain -> 20 BiquadFilters -> Analyser FFT)"]
    end

    subgraph IPCBridge["2. Puente Asíncrono Tauri v2 IPC"]
        Commands["Comandos IPC invocables (invoke)"]
        Events["Emisión de eventos en streaming (emit)"]
    end

    subgraph Backend["3. Núcleo Nativo en Rust (src-tauri)"]
        Tokio["Runtime Asíncrono Tokio\n(E/S, Escaneo recursivo de directorios, Lectura/Escritura)"]
        Rayon["ThreadPool Paralelo Rayon\n(Lectura/guardado de etiquetas y lotes)"]
        Adapters["Adaptadores de Etiquetas Físicas\n(id3, metaflac, mp4ameta, wma)"]
    end

    UI --> Stores
    Stores --> Commands
    Commands --> Tokio
    Tokio --> Rayon
    Tokio --> Adapters
    Tokio -.-> Events
    Events -.-> Stores
```

---

## 2. ⚡ Modelo de Concurrencia y Desacoplamiento de Hilos

Para garantizar que la interfaz gráfica permanezca inmune a bloqueos con bibliotecas de más de 50.000 pistas, el backend divide sus operaciones en dos dominios de ejecución estancos:

1. **Tokio Async Runtime (E/S No Bloqueante):**
   - **Responsabilidad:** Escaneo recursivo del sistema de archivos (`walkdir`), lectura de cabeceras de metadatos, streaming de lotes de pistas hacia la UI y persistencia física de tags.
   - **Ventaja:** Evita el consumo de hilos nativos del sistema durante esperas de disco, permitiendo pausar o cancelar operaciones de lectura al instante.
2. **Rayon ThreadPool (Lectura y guardado paralelo):**
   - **Responsabilidad:** Lectura de metadatos y guardado por lotes en paralelo, con un pool acotado para no competir con el hilo principal.
   - **Ventaja:** Aprovecha los núcleos lógicos de la CPU sin bloquear la interfaz.
3. **Canales de progreso:**
   - El escaneo y el guardado emiten lotes y progreso a la UI mediante eventos de Tauri, sin bloquear el hilo principal.

---

## 3. 📂 Estructura Modular del Código Fuente

### 3.1. Núcleo nativo (`src-tauri/src/`)

```text
src-tauri/src/
├── app/                    # Casos de uso de aplicación
│   ├── library_scanner.rs  # Escaneo recursivo y agrupación de carpetas
│   ├── library_index.rs    # Índice persistente, validación delta y remapeo de volumen
│   └── batch_tagger.rs     # Escritor concurrente de etiquetas y progreso
├── commands/               # Controladores de entrada IPC expuestos al frontend
│   ├── library.rs          # scan_directory, load_library_stream, reindex_library, decode_wma_to_wav
│   ├── tags.rs             # read_tracks_metadata, save_tracks_metadata, read_track_cover
│   ├── artists.rs          # read/save/delete_artist_portrait (WebP en AppData)
│   ├── renamer.rs          # preview_rename, execute_rename, rename_single_file
│   ├── perf.rs             # perf_export_backend y registro de métricas
│   ├── lyrics.rs           # parse_lyrics (parser LRC nativo)
│   ├── window.rs           # sesión y ventana independiente de calibración
│   └── virtualdj.rs        # detect_virtualdj_databases, parse_virtualdj_database
├── domain/                 # Entidades y objetos de valor puros
│   ├── metadata.rs         # AudioMetadata, MetadataUpdate, FolderStats
│   ├── track.rs            # TrackSummary, RenamePreview, BatchOperationReport
│   ├── bpm.rs              # Rango y normalización de tempo (metadato)
│   ├── musical_key.rs      # Clave musical y conversión Camelot
│   ├── lyrics.rs           # LyricLine, ParsedLyrics y parse_lrc
│   └── traits/             # TagRepository
└── infrastructure/         # Adaptadores de integración con librerías nativas
    ├── tags/               # id3, flac, mp4, wma y registro de adaptadores
    ├── audio/              # Decodificador WMA/ASF a WAV PCM 16 bits con Windows Media Foundation
    ├── cover_thumb.rs      # miniaturas JPEG 256 px cacheadas por hash
    └── fs/                 # security.rs (validación/límites), allowlist.rs (raíces) y file_renamer.rs
```

### 3.2. Capa de presentación (`src/`)

```text
src/
├── lib/
│   ├── ipc.ts               # Puente IPC tipado: comandos, eventos y payloads
│   ├── constants.ts         # Marcadores compartidos (VARIOS_SIN_CAMBIAR)
│   ├── perf.ts              # Telemetría de frames, long tasks y flags A/B
│   ├── format.ts            # Formateo de duración compartido
│   ├── timeFormat.ts        # Formateo MM:SS.cc para calibración de letras
│   ├── multiValue.ts        # Separación de metadatos multivalor por `;`
│   ├── libraryMetadataStats.ts # Cobertura de letras (género principal, exclusiones), imágenes por grupo/álbum y formatos
│   ├── fileEncoding.ts      # Detección de codificación para letras .lrc/.txt
│   └── useScrollingClass.ts # Estado de scroll para la tabla virtual
├── components/              # Componentes transversales
│   ├── HeaderToolbar.tsx    # Navegación, filtros y acciones globales
│   ├── LibraryMetadataSummary.tsx # Chips, hover rápido y apertura del modal de cobertura
│   ├── LibraryMetadataStatsModal.tsx # Estadísticas ampliadas de letras, imágenes y formatos
│   ├── SettingsMenu.tsx     # Popover de perfiles Laptop/Monitor
│   ├── MusicBeeBottomPlayer.tsx
│   ├── Modal.tsx, Input.tsx, Button.tsx, FormatBadge.tsx
│   └── SpectrumVisualizer.tsx, PerfDebugPanel.tsx
├── features/                # Módulos por dominio funcional
│   ├── explorer/            # ExplorerView, grouping, facets, YearRangeFilter, libraryStats, entityAffinity, affinityPresentation, DominantCoverThumb, sessionState, CoverArtImage, ArtistPortrait, ImagePreviewModal, ArtistAvatar, EntityMonogram, entityMonogramUtils, lyricsReference, trackContext, lyricMatching, useLyricReferenceMatches, LyricMatchesView
│   ├── track-table/         # TrackTable, grouping, navigationAnchor, TableColumns, FolderQuickScrubber, FolderRatingSummary
│   ├── inspector/           # MetadataEditor, fieldUtils, CoverArtDropzone, ExpandedTextModal
│   ├── player/              # PlayerView, KaraokeStage (solo reproducción), karaokeUtils, stanzaUtils, noteAnimation, KaraokeNote, LyricWipeText, KaraokeAuroraBackground
│   ├── lyrics-calibration/  # LyricsCalibrationHost, LyricsCalibrationWindow, LyricsCalibrationWorkspace, CalibrationHeader, CalibrationLineRow, CalibrationTransport, CalibrationQueuePanel, useCalibrationAudio, openCalibration, calibrationWindow, calibrationQueue, calibrationKeyboard, calibrationUtils, calibrationEvents, types
│   ├── equalizer/           # EqualizerModal
│   ├── discrepancy-analyzer/# Modal + discrepancyService
│   ├── batch-renamer/       # Modal, PatternInput, DiffPreview
│   ├── virtualdj/           # VirtualDjModal
│   └── export/              # ExportMetadataModal
├── services/                # Lógica de infraestructura del frontend
│   ├── coverCache.ts        # Caché LRU con presupuesto de bytes (carátulas y miniaturas)
│   ├── dominantCover.ts     # Miniatura de la carátula más repetida de un álbum (IPC + caché)
│   ├── byteLruCache.ts      # LRU genérico medido en bytes
│   ├── artistPortrait.ts    # Caché en memoria de retratos de artista
│   ├── equalizerService.ts  # Grafo Web Audio de 20 bandas
│   ├── lyricsService.ts     # Respaldo de parseo LRC y cliente LRCLIB
│   ├── lyricsPersistence.ts # Guardado LRC en el tag sin depender del reproductor
│   ├── audioSource.ts       # Resolución de la fuente de audio (protocolo asset o Blob)
│   ├── kumbiaSoundExport.ts # CSV RFC 4180 de 31 columnas
│   ├── imageOptimizer.ts    # Carátulas JPEG 2048 y retratos WebP 512
│   └── virtualDjService.ts  # Orquestación de importación VirtualDJ
├── stores/                  # 9 stores Zustand por dominio (incluye useLyricsCalibrationStore)
├── hooks/                   # useTauriEvent, useFileSystem
└── types/                   # bindings.ts (espejo de Rust), explorer.ts (GroupByField) y ui.ts
```

### 3.3. Reglas de dependencia

1. **Un único puente IPC:** solo [`src/lib/ipc.ts`](../../src/lib/ipc.ts) importa `@tauri-apps/api/core` para `invoke`. Los componentes y stores consumen `ipc.*`; los eventos se nombran con `IPC_EVENTS`.
2. **Lógica pura separada de React:** `explorer/grouping.ts`, `explorer/facets.ts`, `explorer/libraryStats.ts`, `lib/libraryMetadataStats.ts`, `track-table/grouping.ts`, `inspector/fieldUtils.ts`, `player/karaokeUtils.ts`, `explorer/entityMonogramUtils.ts`, `explorer/lyricsReference.ts`, `explorer/trackContext.ts`, `explorer/lyricMatching.ts`, `lyrics-calibration/calibrationUtils.ts`, `lyrics-calibration/calibrationQueue.ts` y `lyrics-calibration/calibrationKeyboard.ts` no importan React ni stores. Pueden probarse o reutilizarse de forma aislada.
3. **Estado de sesión explícito:** la navegación del Explorador vive en `explorer/sessionState.ts`, no en variables sueltas del módulo.
4. **Dirección de dependencias:** `features` y `components` → `stores`, `services`, `lib`, `types`. Nunca al revés.
5. **Espejo de tipos:** todo tipo que cruce el IPC se declara primero en Rust y se replica en `src/types/bindings.ts`; `interfaces.md` es el contrato canónico.
6. **Componentes grandes:** cuando un archivo supera ~800 líneas se extraen subcomponentes o helpers puros, conservando el marcado y las clases para no alterar el comportamiento visual.


---

## 4. 📻 Flujo de Audio y Motor de Ecualización Web Audio

La reproducción en KumbiaTag implementa una estrategia de transporte híbrida y un pipeline de ecualización de alta fidelidad:

1. **Estrategia de Carga en Dos Fases:**
   - **Fase A (Protocolo de Recursos Directo):** Intenta reproducir mediante `convertFileSrc(path)`, transmitiendo directamente el flujo de audio local al elemento HTML5 Audio.
   - **Fase B (Respaldo Binario Rápido):** Si el sistema de archivos del sistema operativo restringe la letra de unidad, se activa de forma automática una lectura binaria directa mediante `@tauri-apps/plugin-fs`, creando un `Blob URL` en memoria instantáneo.
2. **Pipeline de Procesamiento Web Audio:**
   ```text
   [MediaElementSource] 
          │
          ▼
   [GainNode (Preamp -15dB a +15dB)]
          │
          ▼
   [Filtro 0: LowShelf 31Hz]
          │
          ▼
   [Filtros 1 al 18: Peaking 43Hz a 16kHz (Q=1.4)]
          │
          ▼
   [Filtro 19: HighShelf 22kHz]
          │
          ▼
   [AnalyserNode (FFT 256 bins para Visualizador de Espectro)]
          │
          ▼
   [AudioDestinationNode (Altavoces / Salida de Audio)]
   ```
3. **Suavizado de Ganancia (De-Clicking):** Todas las modificaciones de ganancia se aplican mediante `linearRampToValueAtTime` con ventana de 20 ms para eliminar clics o chasquidos durante la sintonización en vivo.

---

## 5. ⚡ Sistema de Indexación Persistente y Caché Delta (`LibraryIndex`)

Para resolver el problema del cuello de botella en discos externos mecánicos USB (`5400 RPM`), donde leer cabeceras ID3 dispersas para 10.000 pistas toma más de 60 segundos debido a la latencia de búsqueda física ($12\text{ a }18\text{ ms}$ por seek), KumbiaTag implementa una arquitectura de indexación en dos niveles:

```mermaid
flowchart TD
    Start(["Apertura de Carpeta / Ingesta"]) --> CheckIndex{"¿Existe índice en SSD local?\n(%LOCALAPPDATA%\\KumbiaTag\\indices)"}
    
    CheckIndex -- Sí --> ReadSSD["1. Lectura binaria instantánea desde SSD NVMe (< 800 ms)"]
    ReadSSD --> Remap{"¿Cambió la letra de unidad?\n(Win32 GetVolumeInformationW)"}
    Remap -- Sí --> AutoRemap["Auto-remapeo transparente de rutas\n(library-path-remapped)"]
    Remap -- No --> StreamBatches
    AutoRemap --> StreamBatches["2. Streaming progresivo hacia React\n(Lotes de 500 pistas vía library-load-batch)"]
    
    StreamBatches --> ImmediateReady(["UI interactiva al 100% (60/240 FPS)"])
    
    ImmediateReady --> BackgroundDelta["3. Verificación Delta en segundo plano (Background Delta)"]
    BackgroundDelta --> CompareStats{"Comparar mtime y file_size\nen disco físico"}
    CompareStats -- Sin cambios --> DoneDelta(["Índice validado en 200 ms (0 lecturas ID3)"])
    CompareStats -- Modificados --> PartialRead["Lectura exclusiva de pistas alteradas o nuevas"]
    PartialRead --> UpdateIndex["Guardado atómico de índice (.json + .bak)"]
    
    CheckIndex -- No --> FullScan["Escaneo inicial completo con paralelismo adaptativo"]
    FullScan --> SaveNewIndex["Serialización de nuevo índice en SSD"]
    SaveNewIndex --> ImmediateReady
```

### 5.1. Componentes Técnicos del Sistema de Caché

1. **Persistencia en Almacenamiento NVMe Local:**
   - **Ruta física:** `%LOCALAPPDATA%\KumbiaTag\indices\index_vol_<serial_hex>_<slug>.json`.
   - **Mecanismo:** Serialización optimizada con `serde_json` y respaldo redundante automático `.json.bak` para tolerar cortes eléctricos sin corrupción.
2. **Detección de Hardware por Número de Serie de Volumen (Win32):**
   - Extrae el número de serie físico del disco mediante `GetVolumeInformationW`.
   - Permite que una misma fonoteca en un disco USB portátil funcione de forma idéntica si se monta en `F:\` (PC de escritorio) o en `D:\` (laptop), recalculando las rutas relativas sin reescanear.
3. **Rescan Diferencial en Segundo Plano (*Background Delta Check*):**
   - Valida la frescura de la biblioteca comparando únicamente dos campos de bajo costo del sistema de archivos: el tamaño del archivo (`file_size_bytes`) y la fecha de última modificación (`mtime_secs`).
   - Evita decodificar o parsear cabeceras de audio si el archivo no ha cambiado físicamente.
4. **Streaming Asíncrono por Lotes (Chunk Streaming):**
   - Transmisión continua en bloques de 500 pistas (`LibraryBatchPayload`) desde Rust hacia el store de Zustand en React, evitando la retención de memoria y la congelación del event-loop de JavaScript.
5. **Carga Diferida de Portadas (*Lazy Cover Loading*):**
   - Desacople estricto entre los metadatos alfanuméricos y los flujos binarios de carátula (`cover_bytes`), almacenando únicamente una bandera de presencia (`has_cover: bool`) para prevenir el consumo desmedido de memoria RAM en el sistema operativo.

---

## 6. Actualizar cuando

- Se incorpore un nuevo adaptador de formato en la capa de infraestructura.
- Se agregue un nuevo subsistema nativo o controlador IPC.
- Se modifique la topología del pipeline de audio o ecualización.
