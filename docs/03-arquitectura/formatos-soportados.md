# Matriz de Formatos de Audio Soportados: KumbiaTag

> **Propósito:** Especificar las extensiones de archivo admitidas, capacidades reales de lectura/escritura, librerías nativas y limitaciones por formato.  
> **Responde a:** ¿Qué formatos de audio puede abrir KumbiaTag? ¿En cuáles puede guardar metadatos y carátulas? ¿Qué códecs y adaptadores se utilizan?  
> **Fuente principal de:** Matriz canónica de formatos de audio, adaptadores nativos y soporte de contenedores.  
> **No contiene (ver):** Mapeo de campos por etiqueta → [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md); Arquitectura del motor de audio → [03-arquitectura/arquitectura.md](./arquitectura.md).  
> **Depende de:** [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md).  
> **Entregar a otra IA para:** Evaluar la compatibilidad de una colección, agregar un nuevo códec o depurar errores de lectura de cabeceras.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.13.0

---

## 1. 🎵 Matriz Canónica de Formatos de Audio

La siguiente matriz describe el comportamiento **verificado en código** a través de `TagRepositoryRegistry` (`src-tauri/src/infrastructure/tags/mod.rs`) y de la allowlist de seguridad (`src-tauri/src/infrastructure/fs/security.rs`).

| Extensión | Contenedor | Lectura de tags | Escritura de tags | Carátula (lectura/escritura) | Adaptador | Observaciones |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **`.mp3`** | MPEG-1/2 Layer III | ✔ ID3v2 | ✔ ID3v2 | ✔ / ✔ (APIC) | `id3` 1.16 | Formato de referencia. Letras en `USLT` + `SYLT`. |
| **`.flac`** | Free Lossless Audio Codec | ✔ Vorbis Comments | ✔ Vorbis Comments | ✔ / ✔ | `metaflac` 0.2 | Letras en `LYRICS`. Preserva bloques de audio. |
| **`.wav` / `.wave`** | Waveform PCM | ✔ chunk ID3 | ✔ chunk ID3 | ✔ / ✔ | `id3` 1.16 | El chunk ID3 se añade al RIFF. |
| **`.aiff` / `.aif`** | Audio Interchange File Format | ✔ chunk ID3 | ✔ chunk ID3 | ✔ / ✔ | `id3` 1.16 | Mismo adaptador que MP3/WAV. |
| **`.m4a` / `.mp4` / `.aac`** | MPEG-4 Part 14 | ✔ átomos MP4 | ✔ átomos MP4 | ✔ / ✔ | `mp4ameta` 0.12 | Campos fonográficos en `----:com.apple.iTunes:*`. |
| **`.wma` / `.asf`** | Windows Media / ASF | ✔ básico | ✔ básico | ✔ / ✔ (ID3 embebido) | Adaptador ASF/WMA propio | **Soporte básico oficial.** Escribe título, artista, álbum, artista del álbum, año, género, BPM, tono, comentario, letra, catálogo y carátula. No escribe campos fonográficos, discos ni letras estructuradas. El inspector deshabilita la pestaña **Avanzadas** para estos formatos. **Reproducción:** el WebView2 no decodifica WMA; el comando `decode_wma_to_wav` lo decodifica con **Windows Media Foundation** (incluido en Windows 10/11) a WAV PCM 16 bits en memoria y el frontend lo reproduce como blob temporal, sin modificar el archivo. |

### 1.1. Leyenda

- **✔** Implementado y utilizado por la aplicación.
- **⚠️** Implementación parcial o no verificada con archivos reales; requiere prueba antes de prometer soporte completo.

> **Control de coherencia (`PEND-013`):** no hay extensiones aceptadas sin adaptador. WAV/WAVE y AIFF/AIF usan el adaptador ID3 compartido con MP3; OGG y OPUS se retiraron en `DEC-014`. El escáner y los comandos IPC validan contra esta misma allowlist (`security.rs`), de modo que una extensión no puede entrar por una vía y fallar por la otra. Ver `DEC-029`.

---

## 2. 🚫 Formatos Retirados

| Extensión | Estado | Motivo | Decisión |
| :--- | :--- | :--- | :--- |
| **`.ogg`** | **RETIRADO en v0.4.0** | No existía adaptador de escritura; la UI podía prometer una edición que fallaba. | [`DEC-014`](./decisiones.md) |
| **`.opus`** | **RETIRADO en v0.4.0** | Sin adaptador de escritura y sin garantía de decodificación en Symphonia 0.5. | [`DEC-014`](./decisiones.md) |

Desde v0.4.0, los archivos `.ogg` y `.opus` **no se escanean, no se listan y no son aceptados por los comandos IPC**. Si en el futuro se implementa un `TagRepository` para ellos, deben volver a añadirse a `SUPPORTED_AUDIO_EXTENSIONS` y a esta matriz.

---

## 3. 🛡️ Resiliencia ante Archivos Dañados o No Soportados

1. **Aislamiento por pista:** si un archivo presenta cabeceras corruptas o un códec no reconocido, el adaptador captura el error con `Result` y omite la pista sin abortar el escaneo del resto del directorio.
2. **Reproducción WMA/ASF:** el backend decodifica el archivo a WAV PCM 16 bits en memoria mediante Windows Media Foundation (`decode_wma_to_wav`) y el frontend lo reproduce como Blob temporal. No requiere ffmpeg ni escribe archivos temporales; en ediciones Windows N sin Media Feature Pack la decodificación devuelve un error descriptivo y el resto de formatos sigue funcionando.
2. **Fuente única de extensiones:** el escáner y el rescan incremental usan `is_valid_audio_extension()` de `security.rs`. La allowlist vigente es: `mp3, flac, m4a, mp4, aac, wav, wave, wma, asf, aiff, aif`.
3. **Archivos de sistema:** se ignoran `Thumbs.db`, `.DS_Store`, `desktop.ini` y archivos que empiezan con `._`.
4. **Imágenes sueltas:** `cover.jpg`, `folder.png`, `front.jpg`, etc. no entran a la tabla como canciones; se enlazan como carátula de soporte de la carpeta.
5. **Límites de memoria:** 350 MB por lectura de audio, 25 MB por cadena base64 de carátula y 250 MB para `database.xml` de VirtualDJ.

---

## 4. 🔎 Regla para Añadir un Formato Nuevo

Antes de aceptar una extensión nueva:

1. Implementar un `TagRepository` en `infrastructure/tags/`.
2. Registrarlo en `TagRepositoryRegistry::new()`.
3. Añadirlo a `SUPPORTED_AUDIO_EXTENSIONS` en `security.rs`.
4. Verificar lectura, escritura y carátula con al menos tres archivos reales.
5. Añadir sus pruebas unitarias y actualizar esta matriz y `modelo-de-datos.md`.

---

## 5. Actualizar cuando

- Se agregue soporte nativo para un formato nuevo.
- Se retire un formato del escaneo o de la allowlist.
- Se actualice la versión de una librería de tags (`id3`, `metaflac`, `mp4ameta`).
- Cambie el motor de decodificación PCM de `symphonia`.
