# Modelo de Datos y Mapeo Técnico de Etiquetas

> **Propósito:** Especificar el esquema de entidades de KumbiaTag, los tipos de datos y la matriz de correspondencia técnica con los estándares físicos de metadatos (ID3v2, Vorbis Comments, MP4 Atoms y WMA/ASF).  
> **Responde a:** ¿Cómo se estructuran los metadatos en memoria? ¿A qué marco físico o etiqueta exacta corresponde cada campo en MP3, FLAC o M4A? ¿Cómo se almacenan los campos de catalogación fonográfica avanzada?  
> **Fuente principal de:** Definición formal de la entidad `AudioMetadata`, esquema de campos fonográficos y matriz de mapeo de tags por formato.  
> **No contiene (ver):** Vocabulario y conceptos del dominio → [01-proyecto/glosario.md](../01-proyecto/glosario.md); Reglas e invariantes de validación → [01-proyecto/dominio.md](../01-proyecto/dominio.md); Matriz de formatos y códecs → [03-arquitectura/formatos-soportados.md](./formatos-soportados.md).  
> **Depende de:** [01-proyecto/glosario.md](../01-proyecto/glosario.md), [01-proyecto/dominio.md](../01-proyecto/dominio.md).  
> **Entregar a otra IA para:** Implementar nuevos adaptadores de audio, extender el modelo de metadatos o sincronizar la ingesta de bases de datos.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.12.0

---

## 1. 📋 Entidad Principal: `AudioMetadata`

Representación unificada compartida entre Rust (`src-tauri/src/domain/metadata.rs`) y TypeScript (`src/types/bindings.ts`). Los campos opcionales reflejan la ausencia real de la etiqueta, no cadenas vacías.

```typescript
export interface AudioMetadata {
  path: string;
  filename: string;
  format: string;
  title?: string;
  artist?: string;              // Grupo / orquesta titular
  album?: string;
  album_artist?: string;        // Voz líder o artista del álbum
  year?: number;
  genre?: string;
  track_number?: number;
  total_tracks?: number;
  disc_number?: number;
  total_discs?: number;
  comment?: string;
  catalog_number?: string;
  composer?: string;
  conductor?: string;
  publisher?: string;

  // Campos DJ
  bpm?: number;
  initial_key?: string;         // Camelot ("8A") o notación musical ("Am")
  energy_level?: number;        // Nivel de energía 1..10 (Mixed In Key EnergyLevel)
  rating?: number;              // Clasificación personal 0.5..5 en pasos de 0.5 (media estrella)

  // Metadatos técnicos
  file_size_bytes?: number;
  duration_secs?: number;
  bitrate_kbps?: number;
  sample_rate?: number;
  channels?: number;

  // Carátula
  has_cover: boolean;
  cover_mime?: string;
  cover_base64?: string;

  // Letras
  lyrics?: string;
  has_lyrics?: boolean;

  // Catalogación fonográfica (Kumbia Sound)
  release_format?: "45" | "LP" | "EP" | "CASSETE" | "CD" | string;
  physical_side?: "A" | "B" | string;
  vocal_lead?: string;
  real_composer?: string;
  support_credit?: string;
  is_compilation?: boolean;
  is_various_artists?: boolean;
  is_split_release?: boolean;
  is_reissue?: boolean;
  original_release_catalog?: string;
  is_medley?: boolean;
  is_45_only?: boolean;
  is_included_in_lp?: boolean;
  is_extracted_from_lp?: boolean;
  related_lp_catalog?: string;
  is_unreleased_recording?: boolean;
  origin_45_catalog?: string;
  agent_notes?: string;
}
```

`MetadataUpdate` comparte los campos editables y usa `Option<T>` en Rust: **un campo ausente no se modifica**; una cadena vacía o `false` sí limpia la etiqueta. En `rating` (`Option<f32>`), un valor `0` elimina la clasificación (borra `POPM`/`TXXX:RATING`/`RATING`) y `0.5`–`5` la fija redondeando al medio más cercano (`normalize_rating`).

---

## 2. 🗃️ Matriz Técnica de Mapeo de Etiquetas Físicas

| Campo KumbiaTag | Tipo | ID3v2.3/2.4 (MP3/WAV/AIFF) | Vorbis Comments (FLAC) | MP4 Atoms (M4A/AAC) | WMA/ASF |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Título** | `String` | `TIT2` | `TITLE` | `©nam` | `Title` |
| **Grupo (Orquesta)** | `String` | `TPE1` | `ARTIST` | `©ART` | `Author` |
| **Cantante (Voz)** | `String` | `TPE2` | `ALBUMARTIST` | `aART` | `WM/AlbumArtist` |
| **Álbum** | `String` | `TALB` | `ALBUM` | `©alb` | `WM/AlbumTitle` |
| **Año** | `u32` | `TDRC` | `DATE` / `YEAR` | `©day` | `WM/Year` |
| **Género** | `String` | `TCON` | `GENRE` | `©gen` | `WM/Genre` |
| **Pista #** | `u32` | `TRCK` | `TRACKNUMBER` | `trkn` | `WM/TrackNumber` |
| **Pistas totales** | `u32` | `TRCK` (denominador) | `TRACKTOTAL` | `trkn` (denominador) | `WM/TrackNumber` |
| **Disco #** | `u32` | `TPOS` | `DISCNUMBER` | `disk` | `WM/PartOfSet` |
| **Discos totales** | `u32` | `TPOS` (denominador) | `DISCTOTAL` | `disk` (denominador) | `WM/PartOfSet` |
| **Sello** | `String` | `TPUB` | `PUBLISHER` / `LABEL` | `----:com.apple.iTunes:LABEL` | `WM/Publisher` |
| **Número de catálogo** | `String` | `TXXX:CATALOGNUMBER` | `CATALOGNUMBER` | `----:com.apple.iTunes:CATALOGNUMBER` | `WM/CatalogNo` |
| **Compositor** | `String` | `TCOM` | `COMPOSER` | `©wrt` | `WM/Composer` |
| **Director musical** | `String` | `TPE3` | `CONDUCTOR` | `----:com.apple.iTunes:CONDUCTOR` | `WM/Conductor` |
| **BPM** | `f32` | `TBPM` | `BPM` | `tmpo` | `WM/BeatsPerMinute` |
| **Tono** | `String` | `TKEY` / `TXXX:INITIALKEY` | `INITIALKEY` | `----:com.apple.iTunes:initialkey` | `WM/InitialKey` |
| **Energía** | `u8` | `TXXX:EnergyLevel` | `ENERGYLEVEL` | `----:com.apple.iTunes:EnergyLevel` | `WM/ENERGYLEVEL` / `TXXX:EnergyLevel` |
| **Calificación** | `f32` (0.5–5, pasos de 0.5) | `POPM` (escala Windows redondeada: 1/64/128/196/255, usuario «Windows Media Player 9 Series») + `TXXX:RATING` con la nota exacta cuando es media estrella (`0.5`, `1.5`, …) | `RATING` (`0.5`–`5`; lee `FMPS_RATING` como 0–1) | `----:com.apple.iTunes:RATING` (`0.5`–`5`) | `WM/SharedUserRating` (lectura, estrella entera) o ID3 embebido (escritura) |
| **Letra** | `String` | `USLT` (texto/LRC) + `SYLT` (sincronía binaria) | `LYRICS` | `©lyr` | `WM/Lyrics` |
| **Comentario** | `String` | `COMM` | `COMMENT` | `©cmt` | `Description` |

> **Nota WMA:** el adaptador ASF/WMA tiene **soporte básico oficial**. Lee los campos generales y la carátula, pero al escribir usa un bloque ID3 embebido y solo cubre título, artista, álbum, artista del álbum, año, género, BPM, tono, comentario, letra, catálogo y carátula. No escribe los campos fonográficos avanzados ni los discos. `.asf` está aceptado en la allowlist y el inspector deshabilita la pestaña **Avanzadas** para estos formatos. La calificación se lee de `WM/SharedUserRating` (mapeado a estrella entera) o del ID3 embebido; al escribir se guarda en el ID3 embebido con la misma lógica que MP3/WAV/AIFF. En MP3, Windows Explorer muestra las estrellas en **Clasificación** y redondea las medias estrellas a la estrella entera; en WAV/AIFF, FLAC/M4A y WMA KumbiaTag conserva y filtra la nota exacta.

---

## 3. 🏺 Metadatos Avanzados de Catalogación (Kumbia Sound)

Los campos fonográficos se persisten en marcos personalizados: `TXXX` en ID3v2, etiquetas de texto libre en Vorbis y átomos `----:com.apple.iTunes:*` en MP4. Los valores booleanos se escriben como `"SI"` y se **eliminan** del archivo cuando son `false` o vacíos.

| Campo lógico | ID3 `TXXX` | Vorbis / FLAC | MP4 freeform | Valores |
| :--- | :--- | :--- | :--- | :--- |
| `release_format` | `FORMATO` | `FORMATO` | `FORMATO` | `45`, `LP`, `EP`, `CASSETE`, `CD` |
| `physical_side` | `LADO_FISICO` | `LADO_FISICO` | `LADO_FISICO` | `A`, `B` (vacío en CD) |
| `vocal_lead` | `VOZ` | `VOZ` | `VOZ` | Texto o `Instrumental` (espejo de `album_artist`; legado de solo lectura) |
| `real_composer` | `COMPOSITOR_REAL` | `COMPOSITOR_REAL` | `COMPOSITOR_REAL` | Texto |
| `support_credit` | `CREDITO_SOPORTE` | `CREDITO_SOPORTE` | `CREDITO_SOPORTE` | Texto |
| `is_compilation` | `ES_RECOPILATORIO` | `ES_RECOPILATORIO` | `ES_RECOPILATORIO` | `SI` / ausente |
| `is_various_artists` | `ES_VARIOS_ARTISTAS` | `ES_VARIOS_ARTISTAS` | `ES_VARIOS_ARTISTAS` | `SI` / ausente |
| `is_split_release` | `ES_DISCO_SPLIT` | `ES_DISCO_SPLIT` | `ES_DISCO_SPLIT` | `SI` / ausente |
| `is_reissue` | `ES_REEDICION` | `ES_REEDICION` | `ES_REEDICION` | `SI` / ausente |
| `original_release_catalog` | `ALBUM_ORIGINAL_CATALOGO` | `ALBUM_ORIGINAL_CATALOGO` | `ALBUM_ORIGINAL_CATALOGO` | Código de catálogo |

> **Nota Voz:** **Cantante** (`album_artist`) es la fuente única de la voz; la interfaz ya no edita `vocal_lead` por separado. Al guardar se refleja `album_artist` en la etiqueta `VOZ` (`vocal_lead`) para interoperabilidad, y la exportación CSV usa `album_artist` (normalizando `Instrumental`) con `vocal_lead` solo como respaldo si falta.
| `is_medley` | `ES_MOSAICO` | `ES_MOSAICO` | `ES_MOSAICO` | `SI` / ausente |
| `is_45_only` | `SOLO_EN_45` | `SOLO_EN_45` | `SOLO_EN_45` | `SI` / ausente |
| `is_included_in_lp` | `INCLUIDO_EN_LP` | `INCLUIDO_EN_LP` | `INCLUIDO_EN_LP` | `SI` / ausente |
| `is_extracted_from_lp` | `EXTRAIDO_DE_LP` | `EXTRAIDO_DE_LP` | `EXTRAIDO_DE_LP` | `SI` / ausente |
| `related_lp_catalog` | `LP_RELACIONADO` | `LP_RELACIONADO` | `LP_RELACIONADO` | Código de catálogo |
| `is_unreleased_recording` | `ES_GRABACION_INEDITA` | `ES_GRABACION_INEDITA` | `ES_GRABACION_INEDITA` | `SI` / ausente |
| `origin_45_catalog` | `SINGLE_ORIGEN_CATALOGO` | `SINGLE_ORIGEN_CATALOGO` | `SINGLE_ORIGEN_CATALOGO` | Código de catálogo |
| `agent_notes` | `NOTA_PARA_EL_AGENTE` | `NOTA_PARA_EL_AGENTE` | `NOTA_PARA_EL_AGENTE` | Texto libre |

### 3.1. Compatibilidad de lectura heredada

Los adaptadores aceptan alias históricos al leer: `RELEASE_FORMAT`, `PHYSICAL_SIDE`, `LADO`, `COMPILATION`, `LABELNO`, `CATALOG NUMBER`, `UNSYNCEDLYRICS`. Al escribir se usa siempre la nomenclatura canónica de la tabla anterior.

---

## 4. 🧩 Reglas de Integridad del Modelo

1. **Grupo ≠ Cantante:** `artist` y `album_artist` son campos independientes (`INV-002`).
2. **Lado físico:** solo `A`/`B`; en CD debe quedar vacío (`INV-001`).
3. **Booleanos:** se guardan como `SI` o se eliminan; nunca `NO`/`FALSE` (`INV-006`).
4. **Camelot:** `initial_key` se valida con `^(1[0-2]|[1-9])[AB]$` antes de exportar (`INV-004`).
5. **Campos ausentes:** `None` significa “no tocar”; cadena vacía significa “limpiar la etiqueta”.
6. **Letras:** se guardan en el contenedor del audio; no se crean archivos `.lrc` hermanos al guardar.
7. **Marcadores de letra:** `♪` indica un pasaje instrumental y `♫` una nota manual. Un timestamp sin texto es un ancla de tiempo: no se renderiza ni cuenta como estrofa, pero se conserva al guardar. Si sigue a un verso, define su **fin de barrido**; el editor la muestra como *Fin de la línea anterior* y el karaoke calcula el fin automático cuando no existe.
8. **Metadatos multivalor:** los campos categóricos (`genre`, `publisher`, `artist`, `album_artist`, `composer`, `vocal_lead`) pueden contener varios valores separados por `;`. La app los separa para contar, agrupar y comparar; el valor almacenado en el tag no se altera. Álbum y año son valores únicos.

---

## 5. Actualizar cuando

- Se agregue o renombre un campo de `AudioMetadata` o `MetadataUpdate`.
- Se incorpore un contenedor de audio nuevo.
- Cambie la clave física de un `TXXX`, Vorbis Comment o átomo MP4.
- Se modifique la especificación de exportación de Kumbia Sound.
