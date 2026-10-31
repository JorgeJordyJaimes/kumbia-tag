# Contrato de Interfaces y Puente IPC Tauri v2

> **Propósito:** Especificar el contrato de comunicación asíncrono entre el frontend de React y el backend de Rust en KumbiaTag.  
> **Responde a:** ¿Qué comandos IPC puede invocar la interfaz? ¿Cuáles son los argumentos y tipos de retorno? ¿Qué eventos se emiten en streaming y con qué frecuencia?  
> **Fuente principal de:** Catálogo oficial de comandos IPC (`invoke`) y eventos en tiempo real (`emit`).  
> **No contiene (ver):** Arquitectura técnica de capas → [03-arquitectura/arquitectura.md](./arquitectura.md); Modelo de datos de entidades → [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md).  
> **Depende de:** [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md).  
> **Entregar a otra IA para:** Agregar nuevos comandos IPC, crear wrappers en TypeScript o integrar clientes de automatización.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## 1. 🔌 Comandos Invocables desde Frontend (`invoke`)

Todos los comandos en Rust retornan estrictamente `Result<T, String>` para garantizar que ningún fallo de archivo o E/S aborte el proceso (*Cero panics*):

| Comando | Parámetros de Entrada | Tipo de Retorno | Descripción |
| :--- | :--- | :--- | :--- |
| **`scan_folder`** | `path: String` | `Result<(), String>` | Inicia el escaneo recursivo en segundo plano; el resultado se entrega vía eventos en streaming. |
| **`cancel_scan`** | Ninguno | `Result<(), String>` | Cancela de forma inmediata el escaneo de biblioteca activo. |
| **`read_audio_file`** | `path: String` | `Result<Vec<u8>, String>` | Respaldo binario de lectura cuando el protocolo directo de Tauri no tiene acceso a la unidad. |
| **`read_track_cover`** | `path: String` | `Result<Option<String>, String>` | Extrae la carátula incrustada y la devuelve como string base64 (`image/jpeg` o `png`). |
| **`save_track_tags`** | `path: String`, `tags: Object` | `Result<(), String>` | Escribe físicamente en disco los metadatos editados (ID3v2, Vorbis, MP4 o WMA). |
| **`save_track_cover`** | `path: String`, `coverBase64: String` | `Result<(), String>` | Guarda exclusivamente la carátula optimizada en el archivo sin modificar otros tags. |
| **`analyze_bpm_task`** | `paths: Vec<String>` | `Result<(), String>` | Despacha en Rayon la tarea de análisis de tempo para las pistas especificadas. |
| **`cancel_analysis`** | Ninguno | `Result<(), String>` | Detiene de forma segura el análisis DSP en curso. |
| **`preview_renames`** | `paths: Vec<String>`, `pattern: String` | `Result<Vec<RenamePreview>, String>` | Genera la simulación de renombrado sin alterar archivos en disco. |
| **`apply_renames`** | `renames: Vec<RenameOp>` | `Result<Vec<RenameResult>, String>` | Aplica el renombrado transaccional en dos fases en disco físico. |
| **`parse_virtualdj_database`** | `xmlPath: String`, `currentPaths: Vec<String>` | `Result<VdjScanResult, String>` | Parsea `database.xml` de VirtualDJ y cruza rutas normalizando letras de volumen. |
| **`apply_virtualdj_sync`** | `matches: Vec<VdjMatch>` | `Result<usize, String>` | Sincroniza en memoria y disco el BPM y tono Camelot de las canciones coincidentes. |

---

## 2. 📡 Eventos en Streaming Emitidos por el Backend (`emit`)

| Evento | Payload | Frecuencia / Cuándo se Dispara |
| :--- | :--- | :--- |
| **`library-load-started`** | `total: number` | Al detectar el inicio del escaneo con la estimación preliminar de archivos. |
| **`library-load-batch`** | `{ tracks: AudioMetadata[], current: number, total: number }` | Cada vez que se acumula un lote de pistas leídas (lotes de 250 a 500 pistas). |
| **`library-folder-stats`** | `Record<string, FolderStats>` | Actualización periódica de conteo de pistas, fotos y letras por carpeta. |
| **`library-load-finished`** | Ninguno | Al concluir el escaneo recursivo completo de la ruta. |
| **`library-drive-status`** | `{ connected: boolean, message: string }` | Si el monitor de unidades detecta desconexión de un disco USB/externo. |
| **`library-path-remapped`** | `newPath: string` | Si una colección cambia de letra de volumen (`F:` a `D:`) y es reasignada. |
| **`dsp-progress`** | `AnalysisProgressPayload` (`current`, `total`, `percentage`, `path`, `bpm`) | Al finalizar el análisis rítmico de cada canción individual. |
| **`dsp-complete`** | Ninguno | Al completarse la cola de análisis de audio por Rayon. |

---

## 3. Actualizar cuando

- Se exponga una nueva función nativa de Rust al frontend.
- Cambie la firma de parámetros o el tipo de retorno de un comando IPC.
- Se agregue o modifique un evento de streaming en el canal Tauri.
