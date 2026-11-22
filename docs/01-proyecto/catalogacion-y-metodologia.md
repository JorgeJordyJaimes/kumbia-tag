# Metodología de Catalogación Fonográfica y Protocolo de Ingesta

> **Propósito:** Definir el estándar operativo para organizar carpetas, normalizar nombres de archivo, auditar fuentes físicas y ejecutar la catalogación asistida por agentes de IA en KumbiaTag.  
> **Responde a:** ¿Cómo deben estructurarse las carpetas en disco? ¿Qué convención de nombres se usa para vinilos de 45 RPM frente a LPs o CDs? ¿Cuál es el protocolo que debe seguir una IA para catalogar temas sin cometer errores?  
> **Fuente principal de:** Estructura de carpetas en disco local, reglas de nomenclatura física, jerarquía de fuentes de verdad y protocolo operativo de catalogación para agentes.  
> **No contiene (ver):** Glosario de términos → [01-proyecto/glosario.md](./glosario.md); Invariantes de dominio → [01-proyecto/dominio.md](./dominio.md); Mapeo técnico de tags → [03-arquitectura/modelo-de-datos.md](../03-arquitectura/modelo-de-datos.md).  
> **Depende de:** [01-proyecto/glosario.md](./glosario.md), [01-proyecto/dominio.md](./dominio.md).  
> **Entregar a otra IA para:** Catalogar colecciones de audio, normalizar carpetas en disco o implementar pipelines de ingesta automatizada.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-22 · **Describe la versión:** v0.4.0  

---

## 1. 🗂️ Estructura Canónica de Carpetas en Almacenamiento Local

Para asegurar un escaneo ultrarrápido y evitar ambigüedades en KumbiaTag, los archivos de audio en las unidades de disco (`D:\Musica`, `F:\Archivo Fonografico`) deben organizarse bajo la siguiente jerarquía de dos niveles:

```text
[Raíz de Colección]/
└── [Nombre del Grupo o Artista Principal]/
    ├── [Año] - [Título del Álbum] [LP]/
    │   ├── cover.jpg
    │   ├── A1 - [Título de Pista].flac
    │   ├── A2 - [Título de Pista].flac
    │   ├── B1 - [Título de Pista].flac
    │   └── B2 - [Título de Pista].flac
    └── [Año] - [Título del Single] [Single 45 RPM]/
        ├── cover.jpg
        ├── A - [Lado A - Título].flac
        └── B - [Lado B - Título].flac
```

---

## 2. 🏷️ Reglas de Nomenclatura por Soporte Físico

| Soporte | Convención de Nombre de Archivo | Ejemplo Práctico |
| :--- | :--- | :--- |
| **Single 45 RPM** | `{Lado} - {Lado Físico} - {Título}.{ext}` | `A - Lado A - Cariñito.flac`<br>`B - Lado B - La Danza de los Mirlos.flac` |
| **LP / EP (Vinilo)** | `{Lado}{Pista} - {Título}.{ext}` | `A1 - Colegiala.flac`<br>`A2 - Cumbia del Amor.flac`<br>`B1 - La Cumbia del Chinito.flac` |
| **Casete** | `{Lado}{Pista} - {Título}.{ext}` | `A1 - El Aguajal.mp3`<br>`B1 - Por Ella.mp3` |
| **CD / Digital** | `{Pista:02d} - {Título}.{ext}` | `01 - Muchacho Provinciano.flac`<br>`02 - Viento.flac` |

---

## 3. 🔍 Jerarquía de Fuentes de Verdad Musicológica

Al investigar o auditar datos de prensajes históricos, los catalogadores y agentes de IA deben consultar las fuentes en este orden de precedencia estricto:

1. **Galleta central del disco de vinilo:** Máxima autoridad legal e industrial. Si el título en la galleta difiere de la portada externa, prevalece la galleta central.
2. **Contracarátula y créditos de soporte:** Proporciona listas de integrantes, arreglistas y directores de estudio.
3. **Surco de escape (*run-out* / matriz grabada):** Certifica la laca original, el número de matriz y la planta de prensaje.
4. **Insert / Librito interior (en Casetes y CDs):** Letras y agradecimientos.
5. **Bases de datos externas (Discogs, bases institucionales):** Utilizadas únicamente como referencia comparativa o para desambiguar reediciones.

---

## 4. 🤖 Protocolo Obligatorio para Agentes de IA que Catalogan

Todo agente de IA que asista en la edición, corrección o ingesta de metadatos en KumbiaTag debe acatar el siguiente protocolo:

1. **Auditoría previa inmutable:** Nunca sobrescribir un metadato preexistente a menos que sea una corrección explícita solicitada por el usuario o se resuelva una discrepancia ortográfica evidente.
2. **Activación contextual por formato:** Al seleccionar el formato del soporte (`45`, `LP`, `EP`, `CASSETE`, `CD`), se activan exclusivamente los campos de metadatos avanzados que aplican a dicho soporte, dejando inactivos los irrelevantes.
3. **Separación estricta de metadatos:**
   - **Nivel Álbum/Lanzamiento:** Aplican a todas las pistas de la sesión (`FORMATO`, `NUMERO_CATALOGO`, `SELLO_DISCOGRAFICO`, `ANO_PUBLICACION`, `NOMBRE_ALBUM`, `GRUPO_ALBUM`, banderas de recopilatorio/split/reedición).
   - **Nivel Pista:** Particulares para cada archivo (`LADO_FISICO`, `PISTA_NUMERO`, `TITULO_CANCION`, `GRUPO_INTERPRETE`, `VOZ`, `COMPOSITOR_REAL`, `CREDITO_SOPORTE`, `GENERO_MUSICAL`, `DURACION_MMSS`, `BPM`, `TONO_CAMELOT`, `ES_MOSAICO`, `LETRA_TEMA`).
4. **Mosaicos y enganchados:** Si una pista es un popurrí continuo, marcar la bandera booleana `ES_MOSAICO = SI` y registrar el desglose temático con tiempos en el campo `NOTA_PARA_EL_AGENTE` (ej. `"1. Colegiala (01:10) / 2. Cariñito (00:55)"`).

---

## 5. 🎤 Letras, Timestamps y Estrofas

La fonoteca de KumbiaTag es, en su mayoría, música poco conocida o inédita. **No existe un corpus externo fiable de archivos `.lrc`** para estas grabaciones; por eso la letra y sus marcas de tiempo son un trabajo de catalogación del propio propietario.

1. **Fuente principal:** el propietario construye la letra y los timestamps manualmente dentro de KumbiaTag mientras escucha la canción.
2. **Herramientas:** modo **Calibrar** (ajuste por verso, `±ms`, fijado al compás) y **Grabación al Vuelo** (barra espaciadora). Ver [`UC-006`](../02-requisitos/flujos-de-usuario.md).
3. **Persistencia:** la letra se guarda dentro del archivo de audio: `USLT`/`SYLT` en MP3, `LYRICS` en FLAC y `©lyr` en MP4. **No se crean archivos `.lrc` hermanos** al guardar.
4. **LRCLIB:** es una ayuda opcional, no la fuente de verdad. Para grabaciones poco conocidas puede no encontrar resultados; su ausencia no bloquea el flujo.
5. **Estrofas:** una **línea en blanco** dentro de la letra marca el inicio de una estrofa. El propietario puede insertarla en el editor (normal o expandido) para que la agrupación visual sea exacta. Si no hay líneas en blanco, la app agrupa por pausas entre versos.
6. **Consecuencia para el diseño:** la agrupación de estrofas no se calibra con LRC externos. Se valida con las letras sincronizadas por el propietario y debe tolerar marcas manuales, huecos largos, pasajes instrumentales y letras parcialmente sincronizadas.

---

## 6. Actualizar cuando

- Se incorpore una nueva plantilla de renombrado por lote al módulo `BatchRenamerModal`.
- Se modifiquen las reglas de inferencia de títulos o lados físicos.
- Se agreguen nuevos campos o estándares al sistema de ingesta de Kumbia Sound.
- Se modifique el flujo de creación de letras/timestamps o el almacenamiento de letras.
