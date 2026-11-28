# Contrato de Interfaces y Puente IPC Tauri v2

> **Propósito:** Especificar el contrato de comunicación asíncrono entre el frontend de React y el backend de Rust en KumbiaTag.  
> **Responde a:** ¿Qué comandos IPC puede invocar la interfaz? ¿Cuáles son los argumentos y tipos de retorno? ¿Qué eventos se emiten en streaming y con qué carga útil?  
> **Fuente principal de:** Catálogo oficial de comandos IPC (`invoke`) y eventos en tiempo real (`emit`).  
> **No contiene (ver):** Arquitectura técnica de capas → [03-arquitectura/arquitectura.md](./arquitectura.md); Modelo de datos de entidades → [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md).  
> **Depende de:** [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md).  
> **Entregar a otra IA para:** Agregar nuevos comandos IPC, crear wrappers en TypeScript o integrar clientes de automatización.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.6.0

---

## 1. 🔌 Comandos Invocables desde el Frontend (`invoke`)

Todos los comandos se registran en `src-tauri/src/lib.rs` y devuelven `Result<T, String>` (o un valor serializable directo), garantizando que un fallo de archivo o E/S no aborte el proceso.

El frontend no llama a `invoke` de forma dispersa: **toda** la comunicación pasa por el envoltorio tipado [`src/lib/ipc.ts`](../../src/lib/ipc.ts), que centraliza los nombres de comando y la forma exacta de los argumentos.

> **Convención de argumentos:** el objeto JS viaja en `camelCase` (`precisionMode`, `xmlPath`, `targetPaths`, `oldPath`, `newName`) y Tauri los convierte a `snake_case` en Rust (`precision_mode`, `xml_path`, etc.). El nombre del comando en Rust conserva `snake_case`.

| Comando | Parámetros | Retorno | Descripción |
| :--- | :--- | :--- | :--- |
| **`scan_directory`** | `path: String` | `Vec<TrackSummary>` | Escaneo recursivo síncrono (en `spawn_blocking`) que devuelve el resumen de pistas encontradas. |
| **`load_library_stream`** | `path: String` | `()` | Carga la biblioteca con índice persistente en SSD y emite lotes progresivos por eventos. Es el comando que usa la UI al abrir una carpeta. |
| **`reindex_library`** | `path: String` | `()` | Invalida el índice persistente y fuerza un escaneo completo volviendo a transmitir por lotes. |
| **`cancel_library_scan`** | Ninguno | `()` | Marca la bandera atómica de cancelación del escaneo activo. |
| **`read_tracks_metadata`** | `paths: String[]` | `AudioMetadata[]` | Lee metadatos de pistas concretas, en paralelo con Rayon. Omite pistas inexistentes o no soportadas sin abortar el lote. |
| **`save_tracks_metadata`** | `updates: MetadataUpdate[]` | `BatchOperationReport` | Escribe físicamente los metadatos y emite `save-metadata-progress` por archivo. |
| **`parse_lyrics`** | `content: String`, `trackDuration?: f64` | `ParsedLyrics` | Parsea LRC o letra plana en Rust con la misma semántica que `parseLrc`; el frontend lo usa al cargar, buscar y guardar letras, con respaldo TypeScript. |
| **`read_track_cover`** | `path: String` | `Option<String>` | Extrae la carátula incrustada y la devuelve como base64 (`image/jpeg`, `image/png`, etc.). |
| **`read_track_cover_thumbnail`** | `path: String` | `Option<String>` | Genera o devuelve una miniatura JPEG de 256 px, cacheada por hash en `AppData/covers`. |
| **`read_artist_portrait`** | `name: String` | `Option<String>` | Devuelve el retrato local del artista como base64 WebP, o `null` si no existe. |
| **`save_artist_portrait`** | `name: String`, `dataBase64: String` | `()` | Guarda el retrato WebP de hasta 512 px en `AppData/artists`. No toca el audio. |
| **`delete_artist_portrait`** | `name: String` | `()` | Elimina el retrato local; la cabecera vuelve a la portada del primer disco. |
| **`read_audio_file`** | `path: String` | `Vec<u8>` | Respaldo binario de lectura cuando el protocolo directo de Tauri no tiene acceso a la unidad. Límite: 350 MB. |
| **`analyze_batch`** | `paths: String[]`, `precisionMode?: String` | `()` | Despacha el análisis DSP en Rayon y emite `dsp-progress`, `audio-analyzed` y `dsp-complete`. |
| **`analyze_audio_features`** | `paths: String[]`, `precisionMode?: String` | `()` | Alias retrocompatible de `analyze_batch`. |
| **`cancel_analysis`** | Ninguno | `()` | Detiene de forma segura el análisis DSP en curso. |
| **`preview_rename`** | `paths: String[]`, `pattern: String` | `RenamePreview[]` | Genera la simulación de renombrado sin alterar archivos en disco. |
| **`execute_rename`** | `previews: RenamePreview[]` | `BatchOperationReport` | Aplica el renombrado transaccional en dos fases. |
| **`rename_single_file`** | `oldPath: String`, `newName: String` | `SingleRenameResult` | Renombra un único archivo validando que permanezca en su mismo directorio. |
| **`detect_virtualdj_databases`** | Ninguno | `VirtualDjDatabaseInfo[]` | Busca `database.xml` en las unidades montadas y rutas habituales de VirtualDJ. |
| **`parse_virtualdj_database`** | `xmlPath: String`, `targetPaths: String[]` | `VirtualDjParseResult` | Parsea la base de VirtualDJ y cruza rutas normalizando letras de volumen. Límite: 250 MB. |
| **`perf_export_backend`** | Ninguno | `BackendPerfReport` | Exporta las últimas métricas internas de escaneo, guardado y DSP para telemetría. |

### 1.1. Tipos de retorno relevantes

- `TrackSummary`: `path`, `filename`, `extension`, `file_size_bytes`.
- `AudioMetadata`: entidad completa descrita en [`modelo-de-datos.md`](./modelo-de-datos.md).
- `MetadataUpdate`: subconjunto de campos editables; los campos ausentes (`None`) no se tocan.
- `BatchOperationReport`: `total`, `succeeded`, `failed`, `errors[]` con `{ path, error }`.
- `ParsedLyrics`: `synced`, `lines[]` con `{ time, text, isStanzaStart, kind }` y `raw`; `time = -1` identifica una línea sin sincronizar; `kind` es `lyric`, `instrumental`, `note` o `anchor`.
- `RenamePreview`: `original_path`, `current_filename`, `new_filename`, `new_path`, `has_conflict`, `error?`.
- `SingleRenameResult`: `new_path`, `new_filename`.
- `VirtualDjParseResult`: contadores, `matches[]` y `unmatched_tracks[]`.
- `BackendPerfReport`: `last_scan?`, `last_save?`, `last_dsp?`.

---

## 2. 📡 Eventos en Streaming Emitidos por el Backend (`emit`)

Los nombres canónicos viven en `IPC_EVENTS` dentro de [`src/lib/ipc.ts`](../../src/lib/ipc.ts).

| Evento | Payload | Cuándo se dispara |
| :--- | :--- | :--- |
| **`library-load-started`** | `total: number` | Al iniciar la entrega de la biblioteca (desde índice o escaneo completo). |
| **`library-load-batch`** | `{ tracks: AudioMetadata[], current: number, total: number }` | Cada lote de 500 pistas transmitido a la UI. |
| **`library-folder-stats`** | `Record<string, FolderStats>` | Al cargar el índice y durante el escaneo, con conteos por carpeta. |
| **`library-load-finished`** | `null` | Al concluir la entrega completa o una cancelación. |
| **`library-drive-status`** | `{ connected: boolean, message: string }` | Cuando se detecta que la unidad externa no está disponible (modo solo lectura). |
| **`library-path-remapped`** | `newPath: string` | Si la colección cambia de letra de volumen (`F:` a `D:`) y se reasigna por número de serie. |
| **`dsp-progress`** | `{ current, total, path, result: { path, bpm?, key_camelot?, key_musical?, error? } }` | Al finalizar el análisis de cada pista. **No incluye `percentage`**: la UI lo calcula con `current / total`. |
| **`audio-analyzed`** | Igual que `dsp-progress` | Evento heredado que emite el mismo payload para compatibilidad. |
| **`dsp-complete`** | `null` | Al vaciarse la cola de análisis DSP. |
| **`save-metadata-progress`** | `{ current: number, total: number, path: string }` | Por cada archivo escrito durante un guardado masivo. |

---

## 3. 🧱 Reglas de Evolución del Contrato

1. **Un solo punto de entrada:** cualquier comando nuevo se declara en Rust, se registra en `lib.rs` y se expone en `src/lib/ipc.ts`. No se permiten `invoke` sueltos en componentes.
2. **Nombres de eventos:** se añaden a `IPC_EVENTS`; los componentes consumen la constante, nunca el literal.
3. **Compatibilidad:** si un comando debe cambiar de firma, se crea un alias temporal (como `analyze_audio_features`) y se documenta aquí antes de retirar el anterior.
4. **Errores:** los comandos devuelven `Err(String)` con un mensaje accionable en español; el frontend lo muestra o lo registra sin romper el flujo.
5. **Límites de memoria:** toda entrada binaria o XML declara su cota en `infrastructure/fs/security.rs` y se refleja en esta tabla.

---

## 4. Actualizar cuando

- Se exponga una nueva función nativa de Rust al frontend.
- Cambie la firma de parámetros, el tipo de retorno o el nombre de un comando IPC.
- Se agregue o modifique un evento de streaming en el canal Tauri.
- Cambie un límite de tamaño o una política de validación del puente IPC.
