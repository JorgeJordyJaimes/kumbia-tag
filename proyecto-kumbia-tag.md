# 🎵 Kumbia Tag (Modern Audio Tagger & DJ Analyzer - MATA)
> **Documentación Técnica Integral del Proyecto, Arquitectura, Funcionalidades y Stack Tecnológico**

---

## 1. 🎯 Finalidad del Proyecto

**Kumbia Tag** es una suite de escritorio de alto rendimiento diseñada para la **gestión, catalogación, etiquetado masivo, análisis acústico para DJs y reproducción musical avanzada de colecciones de audio masivas**.

### 1.1. El Problema que Resuelve
* **Limitaciones del software clásico:** Herramientas tradicionales como *Mp3tag*, *Tag&Rename* o *Foobar2000* cuentan con interfaces desactualizadas, carecen de análisis armónico y rítmico automático (BPM y Clave Camelot) y no ofrecen una experiencia visual moderna para el usuario.
* **Congelamiento de bibliotecas masivas:** Reproductores como *MusicBee* o *iTunes* consumen excesiva memoria o sufren bloqueos (*hangs*) cuando se cargan colecciones de más de 10.000 pistas distribuidas en unidades de disco secundarias (`D:`, `F:`, etc.).
* **Propuesta de valor:** Kumbia Tag combina la **velocidad extrema y el procesamiento multihilo de Rust** en el backend con una **interfaz gráfica moderna, fluida y virtualizada en React / TypeScript** que nunca se bloquea, incluso ante decenas de miles de temas.

---

## 2. 🎛️ Uso y Flujo de Trabajo (Workflow)

La interfaz se estructura en **tres pestañas principales de trabajo**, una **barra superior de operaciones en dos renglones** y un **reproductor inferior persistente estilo MusicBee**:

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│  KumbiaTag     [ 📝 Editor ]       [ 🧭 Explorador ]       [ 🎧 Reproductor ]            │ <- Renglón 1: Navegación & Estado
├──────────────────────────────────────────────────────────────────────────────────────────┤
│  [📁 Examinar...]  [🔄]  Ruta: F:\Musica\...  | Audio: [ TODOS (12) ] [ FLAC ]  Fotos... │ <- Renglón 2: Operaciones & Filtros
├──────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                          │
│                               ÁREA DE CONTENIDO ACTIVO                                   │
│                     (Tabla Virtualizada / Agrupaciones / Vinilo)                         │
│                                                                                          │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│  [▶] [⏮] [⏭]  "Cariñito" - Los Hijos del Sol  [========●========]  🔊 [===●]  ⭐⭐⭐⭐   │ <- Reproductor MusicBee Permanente
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

### 2.1. Carga y Escaneo Recursivo en Streaming
1. El usuario pulsa **Examinar...** o escribe la ruta de una carpeta (soporta cualquier disco local, ej. `F:\Musica\Cumbia Peruana`).
2. El motor en Rust escanea el árbol de directorios de manera asíncrona y emite paquetes de metadatos en *streaming* (`load_library_stream`).
3. El frontend recibe los datos en tiempo real y actualiza un contador en vivo sin congelar la ventana del sistema.

### 2.2. Pestaña [ 📝 Editor ] (Tag Editor & Inspector)
* **Tabla Virtualizada:** Capaz de mostrar más de 10.000 pistas a 60 FPS sin degradación de memoria gracias a `@tanstack/react-virtual`.
* **Selección Múltiple Precisa:** Soporta selección individual, selecciones acumuladas con `Ctrl` y selecciones en bloque por rangos con `Shift` (con conteo estricto del número de pistas seleccionadas).
* **Filtros Rápidos en Cabecera:**
  * Filtro de formatos de audio presentes (`TODOS`, `FLAC`, `MP3`, `WAV`, `M4A`, etc.).
  * Filtro de imágenes (`Todo`, `Con Fotos`, `Sin Foto`).
* **Panel Inspector Lateral:** Edición simultánea de pistas seleccionadas:
  * Título, Artista, Álbum, Artista del Álbum (Grupo/Banda).
  * Año, Género, Número de Pista / Disco, Sello Discográfico, Catálogo, Comentarios.
* **Gestor de Carátulas:** Extracción bajo demanda de imágenes incrustadas, previsualización de alta resolución y reemplazo masivo.
* **Renombrador Masivo:** Motor de renombrado físico de archivos en disco mediante patrones configurables (ej. `%track% - %artist% - %title%`) con previsualización en tiempo real.
* **Análisis DSP para DJs:** Cálculo automático y guardado de **BPM** (tempo) y **Tonalidad Musical** (Camelot Wheel / OpenKey, ej. `8A`, `Am`) directamente en los metadatos.

### 2.3. Pestaña [ 🧭 Explorador ] (Library Explorer)
* **Agrupación Multidimensional:** Agrupa la biblioteca instantáneamente por:
  * *Cantantes (Solistas)* (`track.artist`)
  * *Grupos / Bandas / Orquestas* (`track.album_artist`)
  * *Álbumes* (`track.album`)
  * *Géneros* (`track.genre`)
  * *Años* (`track.year`)
  * *Disqueras / Sellos* (`track.publisher`)
  * *Catálogos* (`track.catalog_number`)
  * *Tonalidad Musical (Key)* (`track.initial_key`)
* **Búsqueda Instantánea de Grupos:** Evita el scroll infinito permitiendo filtrar artistas o sellos mediante una caja de texto reactiva.
* **Acciones Rápidas:** Botones para reproducir una agrupación entera, mandarla a la cola o abrir sus pistas en el Editor de etiquetas.

### 2.4. Pestaña [ 🎧 Reproductor ] (Now Playing View)
* **Disco de Vinilo a 45 RPM:** Visualizador inmersivo con animación de giro analógico y la portada del álbum incrustada en la galleta central.
* **Letras Sincronizadas (Estilo Spotify):**
  * Lee letras integradas en el archivo de audio o archivos `.lrc` asociados.
  * Respaldo automático mediante consulta online a la base de datos abierta **LRCLIB**.
  * Desplazamiento automático suave (*smooth auto-scroll*) centrando el verso activo según el tiempo actual de la canción.
  * Salto interactivo: al hacer clic sobre cualquier línea de la letra, el reproductor avanza o retrocede a ese segundo exacto.
* **Visualizador de Espectro:** Ecualizador gráfico reactivo en tiempo real con degradados esmeralda.

### 2.5. Barra Inferior Global (MusicBee Bottom Player)
* Barra persistente en la parte inferior visible en todas las pestañas de la aplicación.
* Controles: Play/Pausa, Pista Anterior, Pista Siguiente, Barra de progreso interactiva (seek), Control de volumen y mute, Modo aleatorio (Shuffle), Modo repetición (Off, All, One) y Sistema de calificación por estrellas (Rating de 1 a 5).
* Cola de reproducción emergente para consultar y reordenar las canciones en lista.

---

## 3. 🏗️ Arquitectura del Sistema y Contenido del Código

El proyecto está diseñado bajo una **Arquitectura Limpia (Clean Architecture)** separada en dos subsistemas comunicados por el protocolo IPC de Tauri:

```mermaid
flowchart TD
    subgraph Frontend["Frontend (React 18 + TypeScript + Vite)"]
        UI["Interfaz de Usuario (Header, Editor, Explorador, Reproductor)"]
        Stores["Zustand Stores (useLibraryStore, usePlayerStore, useNavigationStore)"]
        VirtualTable["Tabla Virtualizada (@tanstack/react-virtual)"]
        UI --> Stores
        UI --> VirtualTable
    end

    subgraph TauriIPC["Puente Tauri IPC & Protocolo Asset"]
        IPC["Comandos Tauri (Invoke) & Eventos de Streaming"]
        AssetProto["Protocolo Asset (asset.localhost) + Respaldo Binario"]
    end

    subgraph Backend["Backend Nativo (Rust 2021)"]
        Commands["Módulo Commands (library, tags, dsp, renamer)"]
        AppLayer["Capa de Aplicación (library_scanner, batch_tagger)"]
        TagAdapters["Adaptadores de Etiquetas (id3, metaflac, mp4ameta)"]
        DSP["Motor DSP (Symphonia + RustFFT)"]
        FS["Gestión de Archivos Segura (file_renamer)"]
        Commands --> AppLayer
        AppLayer --> TagAdapters
        AppLayer --> DSP
        AppLayer --> FS
    end

    Stores <--> IPC
    UI <--> AssetProto
    IPC <--> Commands
```

### 3.1. Estructura de Directorios del Frontend (`src/`)
* **`src/components/`**:
  * `HeaderToolbar.tsx`: Barra superior dividida en dos renglones limpios.
  * `MusicBeeBottomPlayer.tsx`: Reproductor inferior permanente.
  * `SpectrumVisualizer.tsx`: Visualizador de espectro sobre HTML5 Canvas.
  * `ConfirmModal.tsx`: Modales de confirmación accesibles para detener escaneos o recargar carpetas.
  * `ErrorBoundary.tsx`: Captura de errores para evitar pantallas blancas.
* **`src/features/`**:
  * `track-table/`: Tabla virtualizada con `@tanstack/react-virtual` y `@tanstack/react-table`.
  * `inspector/`: Panel lateral de metadatos y carátulas.
  * `batch-renamer/`: Modal de renombrado de archivos por patrones.
  * `dsp-analyzer/`: Modal de análisis de BPM y Key musical.
  * `explorer/`: `ExplorerView.tsx` (agrupaciones y búsqueda de biblioteca).
  * `player/`: `PlayerView.tsx` (vinilo analógico y letras sincronizadas).
* **`src/stores/`** (Zustand):
  * `useLibraryStore.ts`: Almacén de pistas, selección, filtros y escaneo.
  * `usePlayerStore.ts`: Motor de audio dual (protocolo asset + fallback Blob URL con Rust), cola de reproducción y sincronización de letras.
  * `useNavigationStore.ts`: Control de pestañas activas.
* **`src/services/`**:
  * `lyricsService.ts`: Parser de formato LRC y cliente para la API abierta LRCLIB.

### 3.2. Estructura de Directorios del Backend (`src-tauri/`)
* **`src-tauri/src/domain/`**:
  * `metadata.rs`, `track.rs`, `bpm.rs`, `musical_key.rs`: Modelos y entidades de dominio puro.
* **`src-tauri/src/infrastructure/tags/`**:
  * `id3_adapter.rs`: Lectura y escritura de etiquetas ID3v2.3 e ID3v2.4 (MP3, WAV, AIFF, letras USLT/SYLT).
  * `flac_adapter.rs`: Manejo de bloques Vorbis Comment en archivos `.flac`.
  * `mp4_adapter.rs`: Manejo de átomos ilst en archivos MPEG-4 (`.m4a`, `.aac`).
* **`src-tauri/src/infrastructure/dsp/`**:
  * `decoder.rs`: Decodificación PCM multiformato con `symphonia`.
  * `tempo.rs`: Algoritmo de detección de picos rítmicos para cálculo de BPM.
  * `key.rs`: Análisis cromático FFT con `rustfft` para clasificar tonalidad armónica.
* **`src-tauri/src/infrastructure/fs/`**:
  * `file_renamer.rs`: Renombrado seguro con prevención de sobreescritura y colisiones.
* **`src-tauri/src/commands/`**:
  * `library.rs`: `load_library_stream` y `read_audio_file`.
  * `tags.rs`: `save_tags` y `read_track_cover`.
  * `dsp.rs`: `analyze_dsp`.
  * `renamer.rs`: `execute_rename` y `rename_single_file`.

---

## 4. 🛠️ Tecnologías, Lenguajes y Versiones Usadas

### 4.1. Lenguajes y Runtimes
| Entorno / Lenguaje | Versión | Rol |
| :--- | :--- | :--- |
| **Rust** | Edición `2021` (rustc estable) | Motor de backend, análisis acústico DSP, acceso a archivos y lectura de tags |
| **TypeScript** | `^5.7.3` | Tipado estático estricto del frontend |
| **Node.js** | `v18+` (recomendado v20 / v24 LTS) | Entorno de compilación y empaquetado frontend |
| **Microsoft Edge WebView2** | Evergreen Runtime | Motor de renderizado embebido en Windows para la interfaz de usuario |

### 4.2. Dependencias del Frontend (`package.json`)
| Paquete | Versión | Propósito |
| :--- | :--- | :--- |
| **`@tauri-apps/api`** | `^2.2.0` | API del cliente Tauri v2 (IPC, llamadas a comandos nativos) |
| **`@tauri-apps/plugin-dialog`**| `^2.2.0` | Diálogos nativos del sistema operativo (selector de carpetas) |
| **`@tauri-apps/plugin-fs`** | `^2.2.0` | Utilidades de sistema de archivos |
| **`react`** | `^18.3.1` | Librería principal de componentes de interfaz |
| **`react-dom`** | `^18.3.1` | Renderizador para la web y WebView2 |
| **`zustand`** | `^5.0.16` | Gestión de estado global ligera y reactiva |
| **`@tanstack/react-virtual`** | `^3.13.0` | Virtualización de elementos de tabla para alto rendimiento |
| **`@tanstack/react-table`** | `^8.21.2` | Motor de ordenación, selección y filtrado de tablas |
| **`lucide-react`** | `^0.475.0` | Iconografía vectorial moderna |
| **`tailwindcss`** | `^3.4.17` | Framework de diseño CSS basado en utilidades |
| **`clsx`** & **`tailwind-merge`**| `^2.1.1` / `^3.0.1` | Combinación dinámica de clases CSS |
| **`vite`** | `^6.1.0` | Servidor de desarrollo ultrarrápido y empaquetador |

### 4.3. Dependencias de Rust (`Cargo.toml`)
| Crate | Versión | Propósito |
| :--- | :--- | :--- |
| **`tauri`** | `2` (`protocol-asset`) | Núcleo de Tauri v2 con protocolo de streaming de medios |
| **`symphonia`** | `0.5` (`features = ["all"]`) | Decodificación nativa de formatos de audio (MP3, FLAC, WAV, AAC, etc.) |
| **`rustfft`** | `6.2` | Transformada Rápida de Fourier para análisis espectral (Key detection) |
| **`id3`** | `1.16` | Lectura y escritura de etiquetas ID3v2.3 e ID3v2.4 |
| **`metaflac`** | `0.2` | Soporte nativo para metadatos y carátulas en FLAC |
| **`mp4ameta`** | `0.12` | Soporte para etiquetas en contenedores MPEG-4 (M4A / AAC) |
| **`tokio`** | `1` (`features = ["full"]`) | Runtime asíncrono para operaciones concurrentes no bloqueantes |
| **`rayon`** | `1.10` | Procesamiento en paralelo multinúcleo para análisis masivo |
| **`walkdir`** | `2.5` | Recorrido recursivo ultra rápido de directorios |
| **`regex`** | `1.11` | Motor de expresiones regulares para renombrado de archivos |
| **`serde`** / **`serde_json`** | `1.0` | Serialización y deserialización de datos entre Rust y TypeScript |
| **`reqwest`** | `0.12` (`rustls-tls`) | Cliente HTTP nativo para servicios web |

---

## 5. 🚀 Comandos de Inicialización y Compilación

### Instalación de Dependencias
```powershell
npm install
```

### Ejecución en Modo Desarrollo (Nativo de Escritorio)
```powershell
npm run tauri dev
```

### Verificación de Compilación Frontend
```powershell
npm run build
```

### Verificación de Compilación Backend (Rust)
```powershell
cargo check --manifest-path src-tauri/Cargo.toml
```

### Generación de Binario / Instalador Final (.exe)
```powershell
npm run tauri build
```

---

## 6. 📜 Estándares y Flujo de Trabajo Git
El repositorio sigue estrictamente las directrices establecidas en el archivo [`GIT_RULES.md`](file:///c:/Users/CACTU/Downloads/Proyectos/editor-etiquetas/GIT_RULES.md):
* **Atomicidad:** Cada cambio terminado, fix o funcionalidad se cierra de inmediato con su respectivo commit y push.
* **Verificación previa:** Ningún commit se realiza sin antes validar `npm run build` y `cargo check`.
* **Convención:** Mensajes en formato *Conventional Commits* en español (ej. `feat(...)`, `fix(...)`, `perf(...)`).
* **Staging Selectivo:** Uso explícito de `git add <archivos>` evitando `git add .` masivo.
