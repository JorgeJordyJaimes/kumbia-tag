# ARCHIVO DE ESPECIFICACIÓN TÉCNICA: MODERN AUDIO TAGGER & DJ ANALYZER (MATA)

## 1. ROL Y MISIÓN DEL AGENTE
Eres un ingeniero de software senior especializado en sistemas de alto rendimiento con Rust, procesamiento digital de señales de audio (DSP) y arquitecturas desktop modernas (Tauri). Tu misión es construir desde cero una aplicación nativa de edición masiva de metadatos de audio con análisis de BPM/Tonalidad integrado, reemplazando la funcionalidad clásica de TagScanner pero adoptando un diseño y arquitectura de última generación.

---

## 2. ARQUITECTURA TECNOLÓGICA

* **Núcleo (Backend):** Rust (última edición estable).
* **Capa de Aplicación Desktop:** Tauri v2 (garantiza huella mínima de RAM y binario ligero).
* **Frontend / UI:** React 18+ (o Svelte) + TypeScript + Tailwind CSS + Lucide Icons + TanStack Table (para visualización masiva virtualizada).
* **Procesamiento Concurrente:** `rayon` para análisis intensivo de CPU (DSP en lote) y `tokio` para operaciones de I/O de archivos y llamadas a APIs de red.

### Crates y Dependencias de Rust Seleccionadas
* **Metadatos:**
  * `id3`: Lectura y escritura exhaustiva de marcos ID3v2.3 y ID3v2.4.
  * `metaflac`: Manipulación de bloques Vorbis en archivos FLAC.
  * `mp4ameta`: Gestión de átomos de metadatos en archivos MP4 / M4A / AAC.
* **Decodificación de Audio y DSP:**
  * `symphonia`: Decodificación agnóstica de audio a streams PCM sin dependencias externas del sistema.
  * `rustfft`: Cálculo ultra-rápido de Transformadas Rápidas de Fourier para espectrogramas y CQT.
  * Alternativa DSP directa: Enlaces C de `aubio-rs` o implementación nativa modular de detección de inicios y cromagramas.
* **Huella acústica y APIs:**
  * `reqwest` (con TLS nativo) y `serde`/`serde_json` para consumo de APIs (AcoustID, MusicBrainz).

---

## 3. MÓDULOS DEL SISTEMA

### Módulo A: Motor de Metadatos Universal (`core::tags`)
1. Implementar un trait unificado `AudioTagHandler`:
   * `read_tags(path: &Path) -> Result<AudioMetadata, TagError>`
   * `write_tags(path: &Path, metadata: &AudioMetadata) -> Result<(), TagError>`
2. Mapeo estandarizado de etiquetas:
   * Título, Artista, Álbum, Año, Género, Número de pista, Comentarios, Carátula (APIC).
   * **Tags específicos de DJ:**
     * `BPM`: Escribir en marco `TBPM` en MP3 y campo `BPM` en FLAC/Vorbis.
     * `Initial Key`: Escribir en marco `TKEY` en notación musical (ej. `8A` o `Am`).

### Módulo B: Motor DSP de Análisis de Audio (`core::dsp`)
1. **Decodificador:** Cargar muestras PCM a través de `symphonia`, submuestrear a 22050 Hz o 44100 Hz mono en memoria.
2. **Estimación de BPM:**
   * Calcular la función de detección de inicios (Onset Detection Function - ODF) usando flujo espectral (Spectral Flux) con `rustfft`.
   * Aplicar autocorrelación (ACF) en la señal ODF para identificar la periodicidad dominante dentro de un rango configurable (ej. 70 - 180 BPM).
   * Implementar detección/corrección de sesgo de octava (mitad/doble de tempo).
3. **Estimación de Tonalidad (Key):**
   * Computar el cromagrama armónico (Harmonic Pitch Class Profile - HPCP) de 12 clases de notas.
   * Correlacionar el vector cromático medio de la canción con los perfiles tonales de referencia de **Krumhansl-Schmuckler**.
   * Identificar el tono con mayor coeficiente de correlación y exportar tanto en escala clásica (ej. "C Minor") como en notación Camelot ("5A").

### Módulo C: Motor de Renombrado y Expresiones (`core::rename`)
1. Parser de patrones por tokens con sintaxis intuitiva:
   * `%artist%`, `%title%`, `%album%`, `%track%`, `%year%`, `%bpm%`, `%key%`.
2. Soporte de formateadores de texto:
   * `$upper()`, `$lower()`, `$caps()`, `$num(x, 2)`.
3. Previsualización en tiempo real (`dry-run`) antes de aplicar cambios físicos en el disco, detectando colisiones de nombres o rutas inválidas.

### Módulo D: Identificación Acústica (`core::identify`)
1. Extracción de huella acústica (Chromaprint) sobre los primeros 120 segundos del archivo.
2. Consulta asíncrona a la API de AcoustID (`/v2/lookup`).
3. Recuperación del `recording_id` de MusicBrainz para descarga automática de metadatos oficiales y carátulas en alta resolución.

---

## 4. CONTRATOS DE IPC (TAURI COMMANDS)

Definir los siguientes comandos en Rust para ser invocados por el frontend:

```rust
// Carga recursiva de archivos en una carpeta
#[tauri::command]
async fn scan_directory(path: String) -> Result<Vec<TrackSummary>, String>;

// Lectura de etiquetas detalladas de una lista de archivos
#[tauri::command]
async fn read_tracks_metadata(paths: Vec<String>) -> Result<Vec<AudioMetadata>, String>;

// Escritura en bloque de cambios
#[tauri::command]
async fn save_tracks_metadata(updates: Vec<MetadataUpdate>) -> Result<BatchOperationReport, String>;

// Lanzar análisis DSP en segundo plano reportando progreso vía eventos Tauri
#[tauri::command]
async fn analyze_audio_features(paths: Vec<String>, window: tauri::Window) -> Result<(), String>;

// Generar previsualización de nombres según plantilla
#[tauri::command]
fn preview_rename(paths: Vec<String>, pattern: String) -> Result<Vec<RenamePreview>, String>;

// Aplicar renombrado en sistema de archivos
#[tauri::command]
async fn execute_rename(previews: Vec<RenamePreview>) -> Result<BatchOperationReport, String>;

5. DISEÑO DE LA INTERFAZ DE USUARIO (UI / UX)
Layout Principal:

Sidebar Izquierda: Navegador de carpetas/árbol del sistema de archivos y accesos directos a playlists o unidades externas.

Panel Central (Data Grid): Tabla de alto rendimiento (virtualizada con @tanstack/react-virtual) capaz de mostrar miles de pistas fluidamente. Columnas ordenables, redimensionables y con filtros rápidos. Indicadores visuales de estado (etiquetas guardadas, analizando audio, error).

Panel Derecho (Inspector / Editor): Formulario de edición rápida para la pista seleccionada o edición en lote si se seleccionan múltiples filas. Vista previa de carátula con capacidad de soltar imágenes (drag & drop).

Barra Inferior: Controles de lote (Analizar BPM/Key, Renombrar archivos, Auto-etiquetar con MusicBrainz) y barra de progreso de operaciones asíncronas.

Estilo Visual:

Interfaz moderna tipo panel de control de estudio de audio (tonos oscuros estilo Obsidian/Linear, tipografía monoespaciada para datos numéricos como BPM y Key).

6. FASES DE IMPLEMENTACIÓN
Fase 1: Infraestructura y Tags Básicos: Configuración del proyecto Tauri + Rust, estructura de comandos IPC, y lectura/escritura de metadatos básicos en MP3 y FLAC.

Fase 2: Interfaz Virtualizada: Conexión de la tabla del frontend con el backend en Rust para listar y editar carpetas con más de 5.000 archivos sin caída de frames.

Fase 3: Motor DSP (BPM & Key): Implementación del worker thread de decodificación y cálculo de tempo/tonalidad. Verificación de precisión contra archivos de prueba conocidos.

Fase 4: Motor de Renombrado y Utilidades: Implementación del parser de tokens, previsualización de nombres de archivo y ejecución segura en disco.

Fase 5: Conexión Online y Pulido: Integración de AcoustID/MusicBrainz, gestión de carátulas y optimización de rendimiento en memoria.