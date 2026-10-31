# Matriz de Formatos de Audio Soportados: KumbiaTag

> **Propósito:** Especificar las extensiones de archivo admitidas, capacidades de lectura/escritura, librerías nativas y limitaciones por formato.  
> **Responde a:** ¿Qué formatos de audio puede abrir KumbiaTag? ¿En cuáles puede guardar metadatos y carátulas? ¿Qué códecs y adaptadores se utilizan?  
> **Fuente principal de:** Matriz canónica de formatos de audio, adaptadores nativos y soporte de contenedores.  
> **No contiene (ver):** Mapeo de etiquetas por campo → [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md); Arquitectura del motor de audio → [03-arquitectura/arquitectura.md](./arquitectura.md).  
> **Depende de:** [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md).  
> **Entregar a otra IA para:** Evaluar la compatibilidad de una colección, agregar un nuevo códec o depurar errores de lectura de cabeceras.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## 1. 🎵 Matriz Canónica de Formatos de Audio

KumbiaTag inspecciona y procesa archivos locales según la siguiente matriz de capacidades:

| Extensión | Formato / Contenedor | Lectura Tags | Escritura Tags | Carátula Incrustada | Análisis DSP (BPM) | Adaptador Rust / Biblioteca | Color Distintivo (`FormatBadge`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| **`.flac`** | Free Lossless Audio Codec | ✔ | ✔ | ✔ | ✔ | `metaflac` (0.2) + `symphonia` | 🟡 Dorado (`#F59E0B`) |
| **`.mp3`** | MPEG-1/2 Audio Layer III | ✔ | ✔ | ✔ | ✔ | `id3` (1.16) + `symphonia` | 🔵 Azul Rey (`#3B82F6`) |
| **`.wav`** | Waveform Audio File Format | ✔ | ✔ | ✔ | ✔ | `id3` (RIFF ID3 Chunk) + `symphonia` | 🟣 Púrpura (`#A855F7`) |
| **`.m4a` / `.aac`** | MPEG-4 Part 14 (AAC / ALAC) | ✔ | ✔ | ✔ | ✔ | `mp4ameta` (0.12) + `symphonia` | 🟢 Esmeralda (`#10B981`) |
| **`.ogg`** | Ogg Vorbis Audio | ✔ | ✔ | ✔ | ✔ | `metaflac` / `lofty` + `symphonia` | 🟠 Naranja (`#F97316`) |
| **`.aiff` / `.aif`** | Audio Interchange File Format | ✔ | ✔ | ✔ | ✔ | `id3` (AIFF ID3 chunk) + `symphonia`| 🔷 Cian Neón (`#06B6D4`) |
| **`.wma`** | Windows Media Audio | ✔ | ✔ | ✔ | ✔ | Adaptador ASF/WMA + `symphonia` | 🔴 Rojo Coral (`#EF4444`) |
| **`.opus`** | Opus Audio (Ogg container) | ✔ | ✔ | ✔ | ✔ | `lofty` + `symphonia` | 💠 Turquesa (`#14B8A6`) |

---

## 2. 🛡️ Resiliencia ante Archivos Dañados o No Soportados

1. **Aislamiento por Pista:** Si un archivo presenta cabeceras corrompidas, truncadas o un códec no reconocido, el adaptador de Rust captura el error mediante `Result` y omite la pista con un registro de advertencia (`log::warn!`), evitando abortar el escaneo del resto del directorio.
2. **Archivos de Sistema Ocultos:** KumbiaTag ignora de forma deliberada archivos auxiliares comunes en Windows y macOS (`Thumbs.db`, `.DS_Store`, `desktop.ini`, archivos que inician con `._`).
3. **Imágenes Sueltas:** Los archivos de imagen en carpeta (`cover.jpg`, `folder.png`, `front.jpg`) no se ingresan a la tabla como canciones, sino que se enlazan automáticamente como carátula de soporte de la carpeta.

---

## 3. Actualizar cuando

- Se agregue soporte nativo para un formato nuevo (ej. DSF, DFF, APE, WV).
- Se actualice la versión de una librería de lectura de tags (`id3`, `metaflac`).
- Cambie el motor de decodificación PCM de `symphonia`.
