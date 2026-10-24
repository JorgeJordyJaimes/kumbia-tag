# 📜 Manual de Catalogación, Normalización Fonográfica y Metadatos: KumbiaTag
> **Guía Metodológica para Catalogadores, Coleccionistas, DJs y Protocolo de Ingesta para Agentes de IA**

---

## 1. 🎯 Propósito del Manual

Este documento establece el **estándar operativo para la investigación, estructuración de carpetas, etiquetado de metadatos y normalización de colecciones de audio** administradas con **KumbiaTag**. Asegura que tanto los usuarios humanos como los agentes de IA mantengan una rigurosa fidelidad a los soportes físicos originales (vinilos de 45 RPM, álbumes LP de 33 RPM, EPs, Casetes y CDs) de la música tropical y cumbia peruana.

---

## 2. 🗂️ Estructura Canónica de Archivos en Disco Local

Para garantizar un escaneo ultrarrápido y una indexación sin conflictos en KumbiaTag, los archivos en las unidades de almacenamiento (`D:\Musica`, `F:\Archivo Fonografico`, etc.) deben organizarse bajo una de las siguientes jerarquías estándar:

### Jerarquía Recomendada por Agrupación y Producción:
```text
[Colección de Audio]/
└── [Nombre del Grupo o Artista Principal]/
    ├── [Año] - [Título del Álbum] [LP]/
    │   ├── cover.jpg
    │   ├── A1 - [Título del Tema].flac
    │   ├── A2 - [Título del Tema].flac
    │   ├── B1 - [Título del Tema].flac
    │   └── B2 - [Título del Tema].flac
    └── [Año] - [Título del Single] [Single 45 RPM]/
        ├── cover.jpg
        ├── A - [Lado A - Título del Tema].flac
        └── B - [Lado B - Título del Tema].flac
```

### Reglas de Nomenclatura de Pistas Físicas:
1. **Lado A y Lado B en Vinilos y Casetes:** En discos físicos nunca existen lados C o D. Se utiliza la letra del lado seguida de la pista (`A1`, `A2`... `B1`, `B2`).
2. **Numeración Digital Secuencial:** Para álbumes completos en digital o CD, se utiliza numeración de dos dígitos con relleno de ceros: `01`, `02`, `03`... `12`.

---

## 3. 🏷️ Diccionario Canónico de Campos de Metadatos

Cada archivo de audio procesado en KumbiaTag debe contener la siguiente información estructurada en sus etiquetas físicas (ID3v2.4 en MP3, Vorbis Comments en FLAC, átomos en M4A):

| Campo KumbiaTag | Tag ID3v2 | Tag Vorbis / FLAC | Propósito y Regla Musicológica | Ejemplo Canónico |
| :--- | :--- | :--- | :--- | :--- |
| **Título (`title`)** | `TIT2` | `TITLE` | Nombre oficial de la obra tal como aparece impreso en la galleta del disco físico. | `Cariñito` |
| **Grupo (`artist`)** | `TPE1` | `ARTIST` | Agrupación u orquesta titular ejecutante de la pista. | `Los Hijos del Sol` |
| **Cantante (`album_artist`)** | `TPE2` | `ALBUMARTIST` | Cantante solista o vocalista líder que grabó la sesión (si difiere del grupo). | `Carlos Ramírez Centeno` |
| **Álbum (`album`)** | `TALB` | `ALBUM` | Título del álbum LP, EP o nombre del Single de 45 RPM. | `Los Hijos del Sol` |
| **Año (`year`)** | `TDRC` | `DATE` / `YEAR` | Año original del prensaje o de la primera grabación física (4 dígitos). | `1979` |
| **Género (`genre`)** | `TCON` | `GENRE` | Clasificación estilística precisa (evitar "Latin" genérico). | `Cumbia Peruana` / `Chicha` |
| **Pista # (`track_number`)** | `TRCK` | `TRACKNUMBER` | Número de orden físico en el surco del disco. | `1` |
| **Total Pistas (`total_tracks`)** | `TRCK` | `TRACKTOTAL` | Cantidad total de cortes prensados en el disco. | `12` |
| **Sello (`publisher`)** | `TPUB` | `ORGANIZATION` | Sello discográfico responsable de la edición física. | `Infopesa` / `Horóscopo` |
| **Catálogo (`catalog_number`)** | `TXXX:CATALOG` | `CATALOGNUMBER` | Código de matriz impreso en la galleta o surco run-out. | `LPS-8012` |
| **BPM (`bpm`)** | `TBPM` | `BPM` | Tempo exacto calculado por el motor DSP (entero o 1 decimal). | `96.0` |
| **Key (`initial_key`)** | `TKEY` | `INITIALKEY` | Tonalidad en notación de la Rueda Camelot. | `8A` (A menor) |

---

## 4. 🎹 Reglas de Análisis Armónico para DJs (Camelot Wheel)

KumbiaTag calcula la tonalidad de cada tema y la mapea a la **Rueda Camelot** para permitir mezclas armónicas matemáticas:

```mermaid
flowchart TD
    subgraph CamelotLogic["Reglas de Mezcla Armónica Camelot"]
        Current["Pista Actual: 8A (A menor)"]
        Same["Misma Energía: 8A (Permanecer en tono)"]
        EnergyUp["Aumento de Energía: 9A (E menor)"]
        EnergyDown["Descenso de Energía: 7A (D menor)"]
        ModoChange["Cambio de Modo Relativo: 8B (C mayor)"]

        Current --> Same
        Current --> EnergyUp
        Current --> EnergyDown
        Current --> ModoChange
    end
```

### Tabla de Equivalencias Tonales:
* **8A:** $A\text{ menor}$ $\longleftrightarrow$ **8B:** $C\text{ mayor}$
* **5A:** $C\text{ menor}$ $\longleftrightarrow$ **5B:** $D\sharp / E\flat\text{ mayor}$
* **4A:** $F\text{ menor}$ $\longleftrightarrow$ **4B:** $G\sharp / A\flat\text{ mayor}$
* **9A:** $E\text{ menor}$ $\longleftrightarrow$ **9B:** $G\text{ mayor}$
* **7A:** $D\text{ menor}$ $\longleftrightarrow$ **7B:** $F\text{ mayor}$

---

## 5. 🖼️ Gestión y Normalización de Carátulas (Cover Art)

1. **Resolución Óptima:** Las imágenes deben escanearse en relación de aspecto cuadrada `1:1`, con resolución mínima de `600x600 px` y máxima de `1400x1400 px`.
2. **Formato Gráfico:** Archivos `.jpg` o `.png` optimizados (evitar imágenes de más de 3 MB que ralenticen el escaneo de bibliotecas).
3. **Incrustación Física:**
   * En archivos MP3 se incrusta en el marco `APIC` como carátula frontal (*Front Cover*).
   * En archivos FLAC se almacena en el bloque de metadatos `PICTURE`.
4. **Archivo Local de Respaldo:** Debe guardarse una copia con el nombre `cover.jpg` en el mismo directorio del álbum para facilitar la vista de mosaicos en el Explorador.

---

## 6. 🔄 Plantillas Canónicas del Renombrador Masivo (Batch Renamer)

Al utilizar el motor de renombrado transaccional de KumbiaTag, se recomienda emplear las siguientes plantillas canónicas:

### A. Para Álbumes LPs Completos:
```text
%track% - %artist% - %title%
```
*Resultado:* `01 - Los Hijos del Sol - Cariñito.flac`

### B. Para Singles de 45 RPM:
```text
%artist% - %title% (Lado %disc%)
```
*Resultado:* `Juaneco y su Combo - Mujer Hilandera (Lado A).mp3`

### C. Para Carpetas de DJs (Con BPM y Tonalidad):
```text
%artist% - %title% [%bpm% BPM] [%key%]
```
*Resultado:* `Chacalón y La Nueva Crema - Viento [102 BPM] [8A].flac`

---

## 7. 🤖 Protocolo Mandatorio para Agentes de IA en Catalogación

Cuando un usuario solicite a un agente de IA analizar, auditar o completar metadatos de una carpeta:
1. **Auditoría Previa:** Leer todas las pistas del lote y verificar qué campos obligatorios faltan (`artist`, `title`, `year`, `genre`).
2. **Desambiguación de Grupo:** Si `album_artist` y `artist` son idénticos, registrar el grupo en `artist` y no duplicar innecesariamente el cantante. Si se conoce el cantante solista histórico de la grabación, asignarlo explícitamente a `album_artist`.
3. **Ejecutar DSP:** Si las pistas carecen de BPM o Key, ejecutar el comando `analyze_batch` para enriquecer la biblioteca con métricas de tempo y armonía.
4. **Validación Transaccional:** Nunca renombrar archivos sin antes simular el plan (`generate_preview_plan`) y verificar que no existan colisiones de nombres.
