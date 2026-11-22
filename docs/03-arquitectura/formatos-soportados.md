# Matriz de Formatos de Audio Soportados: KumbiaTag

> **Propósito:** Especificar las extensiones de archivo admitidas, capacidades reales de lectura/escritura, librerías nativas y limitaciones por formato.  
> **Responde a:** ¿Qué formatos de audio puede abrir KumbiaTag? ¿En cuáles puede guardar metadatos y carátulas? ¿Qué códecs y adaptadores se utilizan?  
> **Fuente principal de:** Matriz canónica de formatos de audio, adaptadores nativos y soporte de contenedores.  
> **No contiene (ver):** Mapeo de campos por etiqueta → [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md); Arquitectura del motor de audio → [03-arquitectura/arquitectura.md](./arquitectura.md).  
> **Depende de:** [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md).  
> **Entregar a otra IA para:** Evaluar la compatibilidad de una colección, agregar un nuevo códec o depurar errores de lectura de cabeceras.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.3.1

---

## 1. 🎵 Matriz Canónica de Formatos de Audio

La siguiente matriz describe el comportamiento **verificado en código** a través de `TagRepositoryRegistry` (`src-tauri/src/infrastructure/tags/mod.rs`) y de la allowlist de seguridad (`src-tauri/src/infrastructure/fs/security.rs`).

| Extensión | Contenedor | Lectura de tags | Escritura de tags | Carátula (lectura/escritura) | DSP (symphonia `all`) | Adaptador | Observaciones |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| **`.mp3`** | MPEG-1/2 Layer III | ✔ ID3v2 | ✔ ID3v2 | ✔ / ✔ (APIC) | ✔ | `id3` 1.16 | Formato de referencia. Letras en `USLT` + `SYLT`. |
| **`.flac`** | Free Lossless Audio Codec | ✔ Vorbis Comments | ✔ Vorbis Comments | ✔ / ✔ | ✔ | `metaflac` 0.2 | Letras en `LYRICS`. Preserva bloques de audio. |
| **`.wav` / `.wave`** | Waveform PCM | ✔ chunk ID3 | ✔ chunk ID3 | ✔ / ✔ | ✔ | `id3` 1.16 | El chunk ID3 se añade al RIFF. |
| **`.aiff` / `.aif`** | Audio Interchange File Format | ✔ chunk ID3 | ✔ chunk ID3 | ✔ / ✔ | ✔ | `id3` 1.16 | Mismo adaptador que MP3/WAV. |
| **`.m4a` / `.mp4` / `.aac`** | MPEG-4 Part 14 | ✔ átomos MP4 | ✔ átomos MP4 | ✔ / ✔ | ✔ | `mp4ameta` 0.12 | Campos fonográficos en `----:com.apple.iTunes:*`. |
| **`.wma` / `.asf`** | Windows Media / ASF | ✔ parcial | ⚠️ parcial | ✔ / ✔ (ID3 embebido) | ⚠️ no verificado | Adaptador ASF/WMA propio | Escribe solo campos básicos mediante ID3 de respaldo; **ignora campos fonográficos, discos y letras estructuradas**. `.asf` no está en la allowlist IPC. |
| **`.ogg`** | Ogg Vorbis | ⚠️ sin tags | ✖ no soportada | ✖ / ✖ | ✔ (Vorbis) | Ninguno | Aceptado por el escáner; la lectura cae en el fallback sin etiquetas y la escritura devuelve error. |
| **`.opus`** | Ogg Opus | ⚠️ sin tags | ✖ no soportada | ✖ / ✖ | ⚠️ no verificado | Ninguno | Aceptado por el escáner; sin adaptador de tags. Symphonia 0.5 no garantiza decodificación Opus. |

### 1.1. Leyenda

- **✔** Implementado y utilizado por la aplicación.
- **⚠️** Implementación parcial o no verificada con archivos reales; requiere prueba antes de prometer soporte completo.
- **✖** No implementado; el comando devuelve error o el escaneo omite la capacidad.

---

## 2. 🛡️ Resiliencia ante Archivos Dañados o No Soportados

1. **Aislamiento por pista:** si un archivo presenta cabeceras corruptas o un códec no reconocido, el adaptador captura el error con `Result` y omite la pista sin abortar el escaneo del resto del directorio.
2. **Validación de extensión:** los comandos IPC (`read_track_cover`, `read_tracks_metadata`, `save_tracks_metadata`, `read_audio_file`) solo aceptan las extensiones de la allowlist: `mp3, flac, m4a, mp4, aac, wav, wave, ogg, wma, aiff, aif, opus`.
3. **Archivos de sistema:** se ignoran `Thumbs.db`, `.DS_Store`, `desktop.ini` y archivos que empiezan con `._`.
4. **Imágenes sueltas:** `cover.jpg`, `folder.png`, `front.jpg`, etc. no entran a la tabla como canciones; se enlazan como carátula de soporte de la carpeta.
5. **Límites de memoria:** 350 MB por lectura de audio, 25 MB por cadena base64 de carátula y 250 MB para `database.xml` de VirtualDJ.

---

## 3. 🔎 Estado Real frente a la Promesa del Producto

La aplicación **escanea** ocho familias de formato, pero el soporte de **escritura de metadatos** solo está garantizado hoy para MP3, FLAC, WAV, AIFF y MP4/M4A/AAC. La deuda `TD-003` registra la ausencia de adaptadores de escritura para OGG y Opus.

Cualquier extensión nueva debe cumplir este orden antes de añadirse a la matriz:

1. Implementar un `TagRepository` en `infrastructure/tags/`.
2. Registrarlo en `TagRepositoryRegistry::new()`.
3. Añadirlo a `SUPPORTED_AUDIO_EXTENSIONS` en `security.rs`.
4. Verificar lectura, escritura, carátula y DSP con al menos tres archivos reales.
5. Actualizar esta matriz y `modelo-de-datos.md`.

---

## 4. Actualizar cuando

- Se agregue soporte nativo para un formato nuevo (DSF, DFF, APE, WV, etc.).
- Se implemente un adaptador de escritura para OGG/Opus.
- Se actualice la versión de una librería de tags (`id3`, `metaflac`, `mp4ameta`).
- Cambie el motor de decodificación PCM de `symphonia`.
