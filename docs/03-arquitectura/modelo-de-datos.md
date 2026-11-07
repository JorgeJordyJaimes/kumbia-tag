# Modelo de Datos y Mapeo Técnico de Etiquetas

> **Propósito:** Especificar el esquema de entidades de KumbiaTag, los tipos de datos y la matriz de correspondencia técnica con los estándares físicos de metadatos (ID3v2.4, Vorbis Comments, MP4 Atoms y WMA).  
> **Responde a:** ¿Cómo se estructuran los metadatos en memoria? ¿A qué marco físico o etiqueta exacta corresponde cada campo en MP3, FLAC o M4A? ¿Cómo se almacenan los campos de catalogación fonográfica avanzada?  
> **Fuente principal de:** Definición formal de la entidad `AudioMetadata`, esquema de campos fonográficos y matriz de mapeo de tags por formato.  
> **No contiene (ver):** Vocabulario y conceptos del dominio → [01-proyecto/glosario.md](../01-proyecto/glosario.md); Reglas e invariantes de validación → [01-proyecto/dominio.md](../01-proyecto/dominio.md); Matriz de formatos y códecs → [03-arquitectura/formatos-soportados.md](./formatos-soportados.md).  
> **Depende de:** [01-proyecto/glosario.md](../01-proyecto/glosario.md), [01-proyecto/dominio.md](../01-proyecto/dominio.md).  
> **Entregar a otra IA para:** Implementar nuevos adaptadores de audio, extender el modelo de metadatos o sincronizar la ingesta de bases de datos.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## 1. 📋 Entidad Principal: `AudioMetadata`

Representación unificada compartida entre Rust (`src-tauri/src/domain/track.rs`) y TypeScript (`src/types/bindings.ts`):

```typescript
export interface AudioMetadata {
  path: string;                // Ruta física absoluta en el sistema de archivos
  filename: string;            // Nombre base del archivo con extensión
  title?: string;              // Título de la obra o pista musical
  artist?: string;             // Agrupación u orquesta titular (Grupo)
  album_artist?: string;       // Cantante solista o vocalista líder (Voz)
  album?: string;              // Título del álbum LP, EP o nombre del Single 45
  year?: number;               // Año original de prensaje (4 dígitos)
  genre?: string;              // Subgénero musical específico
  track_number?: number;       // Número de orden en el disco
  total_tracks?: number;       // Total de pistas del soporte físico
  publisher?: string;          // Sello discográfico editor
  catalog_number?: string;     // Código de catálogo físico de la matriz
  composer?: string;           // Compositor real y legal
  conductor?: string;          // Director musical o arreglista
  bpm?: number;                // Tempo en pulsos por minuto (entero o decimal)
  initial_key?: string;        // Clave armónica en notación Rueda de Camelot
  lyrics?: string;             // Letra lírica completa de la canción
  format: string;              // Extensión / Formato en minúsculas (flac, mp3, etc.)
  duration_secs: number;       // Duración real decodificada en segundos
  bitrate_kbps?: number;       // Tasa de bits de compresión
  has_cover: boolean;          // Indicador booleano de carátula incrustada
  has_lyrics: boolean;         // Indicador booleano de letra disponible
  cover_base64?: string;       // Imagen codificada en base64 para previsualización
}
```

---

## 2. 🗃️ Matriz Técnica de Mapeo de Etiquetas Físicas

La siguiente tabla establece la equivalencia exacta entre los campos lógicos de KumbiaTag y los marcos físicos de almacenamiento según el contenedor de audio:

| Campo KumbiaTag | Tipo | ID3v2.4 (MP3 / AIFF / WAV) | Vorbis Comments (FLAC / OGG) | MP4 Atoms (M4A / AAC) | Windows Media (WMA / ASF) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Título** | `String` | `TIT2` | `TITLE` | `©nam` | `Title` |
| **Grupo (Orquesta)** | `String` | `TPE1` | `ARTIST` | `©ART` | `Author` |
| **Cantante (Voz)** | `String` | `TPE2` | `ALBUMARTIST` | `aART` | `WM/AlbumArtist` |
| **Álbum** | `String` | `TALB` | `ALBUM` | `©alb` | `WM/AlbumTitle` |
| **Año** | `u32` | `TDRC` | `DATE` / `YEAR` | `©day` | `WM/Year` |
| **Género** | `String` | `TCON` | `GENRE` | `©gen` | `WM/Genre` |
| **Pista #** | `u32` | `TRCK` | `TRACKNUMBER` | `trkn` | `WM/TrackNumber` |
| **Pistas Totales** | `u32` | `TRCK` (denominador) | `TRACKTOTAL` | `trkn` (denominador) | `WM/TrackNumber` |
| **Sello Discográfico** | `String` | `TPUB` | `PUBLISHER` / `LABEL`| `----:com.apple.iTunes:LABEL` | `WM/Publisher` |
| **Número de Catálogo** | `String` | `TXXX:CATALOGNUMBER` | `CATALOGNUMBER` | `----:com.apple.iTunes:CATALOGNUMBER` | `WM/CatalogNo` |
| **Compositor Real** | `String` | `TCOM` | `COMPOSER` | `©wrt` | `WM/Composer` |
| **Director Musical** | `String` | `TPE3` | `CONDUCTOR` | `©dir` | `WM/Conductor` |
| **BPM (Tempo)** | `u32` | `TBPM` | `BPM` | `tmpo` | `WM/BeatsPerMinute` |
| **Tono Camelot** | `String` | `TKEY` / `TXXX:INITIALKEY` | `INITIALKEY` | `----:com.apple.iTunes:INITIALKEY` | `WM/InitialKey` |
| **Letra de Canción** | `String` | `USLT` (máster LRC/texto) + `SYLT` binario sincr. | `LYRICS` | `©lyr` | `WM/Lyrics` |
| **Comentarios** | `String` | `COMM` | `COMMENT` | `©cmt` | `Description` |

---

## 3. 🏺 Metadatos Avanzados de Catalogación (Campos TXXX y Vorbis)

Para el sistema de catalogación fonográfica e ingesta de Kumbia Sound, los campos avanzados se persisten mediante marcos personalizados `TXXX` en ID3v2 y etiquetas de texto libre en Vorbis Comments:

| Campo Lógico | Marco ID3v2.4 | Vorbis / FLAC | Valores Permitidos / Formato |
| :--- | :--- | :--- | :--- |
| `FORMATO` | `TXXX:FORMATO` | `FORMATO` | `'45'`, `'LP'`, `'EP'`, `'CASSETE'`, `'CD'` |
| `LADO_FISICO` | `TXXX:LADO_FISICO` | `LADO_FISICO` | `'A'`, `'B'` (vacío en CD) |
| `CREDITO_SOPORTE` | `TXXX:CREDITO_SOPORTE` | `CREDITO_SOPORTE` | Texto (seudónimo impreso en disco) |
| `ES_MOSAICO` | `TXXX:ES_MOSAICO` | `ES_MOSAICO` | `'SI'` o `''` |
| `SOLO_EN_45` | `TXXX:SOLO_EN_45` | `SOLO_EN_45` | `'SI'` o `''` |
| `LP_RELACIONADO` | `TXXX:LP_RELACIONADO` | `LP_RELACIONADO` | Código de catálogo (ej. `LPS-005`) |
| `ES_RECOPILATORIO` | `TXXX:ES_RECOPILATORIO`| `ES_RECOPILATORIO`| `'SI'` o `''` |
| `ES_VARIOS_ARTISTAS`| `TXXX:ES_VARIOS_ARTISTAS`| `ES_VARIOS_ARTISTAS`| `'SI'` o `''` |
| `ES_DISCO_SPLIT` | `TXXX:ES_DISCO_SPLIT` | `ES_DISCO_SPLIT` | `'SI'` o `''` |
| `ES_REEDICION` | `TXXX:ES_REEDICION` | `ES_REEDICION` | `'SI'` o `''` |
| `NOTA_PARA_EL_AGENTE`| `TXXX:NOTA_AGENTE` | `NOTA_AGENTE` | Texto libre con instrucciones para IA |

---

## 4. Actualizar cuando

- Se agregue soporte de escritura física para nuevos campos de metadatos.
- Se incorpore un contenedor de audio adicional (ej. WavPack, Opus).
- Se modifique la especificación de exportación de Kumbia Sound.
