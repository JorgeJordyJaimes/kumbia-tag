<div align="center">
  <img src="docs/assets/readme/logo.png" alt="Logo de KumbiaTag" width="132" />
  <h1>KumbiaTag</h1>
  <p><strong>Modern Audio Tagger &amp; DJ Analyzer (MATA)</strong></p>
  <p>Suite nativa de escritorio para preservar, catalogar, depurar y reproducir bibliotecas masivas de cumbia peruana, chicha y música tropical.</p>

  <p>
    <a href="https://github.com/JorgeJordyJaimes/kumbia-tag/releases/latest">
      <img src="https://img.shields.io/github/v/release/JorgeJordyJaimes/kumbia-tag?label=release&color=10b981&logo=github" alt="Última release de KumbiaTag">
    </a>
    <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?logo=windows11&logoColor=white" alt="Windows 10 y 11">
    <img src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" alt="Tauri 2">
    <img src="https://img.shields.io/badge/Rust-1.80%2B-000000?logo=rust&logoColor=white" alt="Rust 1.80+">
    <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React 18">
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5">
    <img src="https://img.shields.io/badge/pruebas-353%20frontend%20%7C%2046%20Rust-10b981" alt="Pruebas automatizadas">
  </p>

  <p>
    <a href="https://github.com/JorgeJordyJaimes/kumbia-tag/releases/latest"><strong>⬇️ Descargar para Windows</strong></a>
    &nbsp;·&nbsp;
    <a href="#guía-de-uso">Guía de uso</a>
    &nbsp;·&nbsp;
    <a href="#entorno-de-desarrollo-desde-cero">Desarrollo</a>
    &nbsp;·&nbsp;
    <a href="docs/README.md">Documentación técnica</a>
  </p>
</div>

---

## Tabla de contenido

- [¿Qué es KumbiaTag?](#qué-es-kumbiatag)
- [Capturas de pantalla](#capturas-de-pantalla)
- [Características principales](#características-principales)
- [Guía de uso](#guía-de-uso)
- [Tecnologías utilizadas](#tecnologías-utilizadas)
- [Instalación para usuarios](#instalación-para-usuarios)
- [Entorno de desarrollo desde cero](#entorno-de-desarrollo-desde-cero)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Estado del proyecto y limitaciones](#estado-del-proyecto-y-limitaciones)
- [Preguntas frecuentes](#preguntas-frecuentes)
- [Documentación](#documentación)
- [Créditos y licencia](#créditos-y-licencia)

---

## ¿Qué es KumbiaTag?

**KumbiaTag** es una aplicación de escritorio para Windows 10/11 (64 bits) creada para trabajar con fonotecas reales de música tropical: discografías extensas en MP3, FLAC, WAV, AIFF, M4A y WMA, con metadatos irregulares, múltiples sellos, reediciones, singles de 45 RPM y colecciones que crecen hasta decenas de miles de pistas.

No es un reproductor genérico ni una consola de etiquetado pensada para el pop anglosajón. Está diseñada desde la lógica de la **cumbia peruana, la chicha y el disco físico**: separa al **Grupo** (`artist`) del **Cantante / Voz líder** (`album_artist`), entiende los formatos de soporte (45, LP, EP, casete, CD) y permite catalogar, reproducir y calibrar letras en un mismo entorno local.

### El problema que resuelve

- **Bibliotecas enormes que congelan otras apps:** el escaneo progresivo, la tabla virtualizada y el índice persistente evitan bloquear la interfaz al abrir miles de canciones.
- **Metadatos que no cuentan la historia real:** un mismo vocalista grabó con varios grupos; KumbiaTag mantiene separados Grupo y Cantante, y conserva campos musicológicos como lado físico, voz líder, créditos, catálogos relacionados y edición.
- **Herramientas de escritorio desconectadas entre sí:** edición masiva, análisis de discrepancias, importación desde VirtualDJ, exportación CSV, reproductor, karaoke y ecualizador conviven en una sola aplicación nativa.
- **Letras imposibles de sincronizar a mano:** el **Estudio de Calibración** permite escribir la letra, marcar inicio y final de cada verso, ajustar milisegundos, crear bucles A-B y guardarlo todo dentro de las etiquetas del archivo.
- **Portadas pesadas y archivos dañados:** las carátulas se optimizan y se manejan con miniaturas; los WAV desalineados de otras herramientas se reparan al guardar sin tocar el audio.

### Para quién es

- **Coleccionistas e investigadores** de música peruana, chicha, cumbia amazónica, norteña y tropical que preservan discografías físicas.
- **DJs y selectorxs** que necesitan BPM, tonalidad Camelot, energía, catálogo y filtros precisos por sello, década, género o grupo.
- **Archivistas y editores** que corrigen en lote sellos, géneros, años, portadas, créditos y letras.

> **Principio de seguridad:** KumbiaTag nunca sube tu música a servidores. Todo el trabajo de escaneo, etiquetado, reproducción y exportación ocurre en tu PC. La única función de red opcional es la búsqueda manual de letras en LRCLIB, además de la comprobación de actualizaciones de la versión instalada.

---

## Capturas de pantalla

Capturas reales de la interfaz (tema oscuro).

<p align="center">
  <img src="docs/assets/readme/explorador.png" alt="Explorador de KumbiaTag: álbum Las Muchachas con 12 temas, barra de Canción de referencia, filtros y producciones" width="100%" />
  <br />
  <sub><strong>Explorador musical:</strong> navegación por entidades, barra de <em>Canción de referencia</em>, filtros combinables —incluida la Calificación— y producciones con carátula.</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/readme/editor.png" alt="Editor de pistas con tabla de columnas configurables e Inspector de metadatos con Clasificación por estrellas" width="100%" />
      <br />
      <sub><strong>Editor e Inspector:</strong> tabla masiva con columnas configurables, portada, Clasificación por estrellas y edición de metadatos por pista o en lote.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/readme/estudio-calibracion.png" alt="Estudio de Calibración de Letras con editor LETRA, transporte, volumen, velocidad y TIMESTAMPS" width="100%" />
      <br />
      <sub><strong>Estudio de Calibración de Letras:</strong> editor de LETRA, cola, transporte con Detener, volumen, velocidad, bucle A-B y marcado de inicio/final por verso.</sub>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/assets/readme/ecualizador.png" alt="Ecualizador gráfico de 20 bandas AIMP de KumbiaTag con preset activo" width="74%" />
  <br />
  <sub><strong>Ecualizador de 20 bandas estilo AIMP:</strong> filtros biquad, curva en vivo, presets, preamplificación y control de efectos, volumen y mezclador.</sub>
</p>

---

## Características principales

### 🗂️ Editor y catalogación masiva

- **Escaneo progresivo e índice persistente:** eliges una carpeta y las pistas aparecen por lotes sin bloquear la ventana. En aperturas posteriores se usa un índice local en disco y una verificación incremental por tamaño/fecha; si cambia la letra de una unidad externa, las rutas se remapean solas.
- **Tabla virtualizada:** ordena por varias columnas, reordena las columnas arrastrando sus encabezados, cambia su visibilidad desde el menú contextual y desplázate por miles de filas con renderizado únicamente de lo visible.
- **Tabla del Editor refinada:** encabezados continuos sin cajas, filas de 36 px sin bordes por celda, metadatos con color solo en insignias semánticas y estados de selección, fila activa, reproducción y edición en línea diferenciados por superficies tenues y rieles de 2 px en modo claro y oscuro.
- **Columnas avanzadas y campos vacíos consistentes:** la tabla incluye **Recopilatorio**, **Varios Artistas**, **Disco Split**, **Reedición**, **Mosaico**, **Grabación inédita** y **Catálogo de referencia** (visible solo si la grabación no es inédita). Las banderas activas muestran `Sí` y cualquier campo vacío usa el mismo guion `–`; la categoría **Soporte** se muestra como **Formato** y el formato de audio como **Extensión**.
- **Fijar columnas en el Editor (opcional):** desactivada por defecto; se activa desde la barra inferior de la tabla o desde el menú contextual de cabeceras y permite anclar una o varias columnas con el botón de pin para que permanezcan visibles al desplazarse horizontalmente. Solo afecta al Editor y no modifica metadatos ni el Explorador.
- **Resumen de cobertura en la cabecera:** junto al total de pistas se muestran las pistas **con letra** y **con imagen**; al pasar el cursor se muestra un resumen rápido y al hacer clic un modal ampliado con grupos y álbumes mejor/peor cubiertos, desglose por formato de publicación (`LP`, `45`, `EP`, `Mini LP`, `Cassette`, `CD`) y géneros con menor/mayor porcentaje de letras (excluyendo `Balada`, `Baion`, `Pandilla`, `Rock`, `Bolero` e `Instrumental`).
- **Promedio de estrellas en carpetas:** cada carpeta de álbum y cada carpeta principal de grupo muestra su promedio de estrellas (una estrella ámbar y el valor a un decimal); el grupo promedia las valoraciones individuales de todas sus pistas valoradas, no los promedios de sus álbumes, y sin valoraciones muestra una estrella en contorno y `Sin valoraciones`.
- **Búsqueda y filtros combinables:** `Ctrl+F` busca en todas las columnas; el filtro multicriterio combina formatos de audio, pistas con/sin carátula y pistas con/sin letra.
- **Selección ágil:** clic, `Ctrl+Clic`, `Shift+Clic`, `Ctrl+A`, deseleccionar con `Esc` e invertir selección, con contador visible.
- **Edición individual y en lote:** el Inspector permite modificar una pista o varias a la vez. Los campos con valores distintos muestran `‹varios valores›`; si escribes un valor nuevo, se unifica en toda la selección, y guardar escribe los tags físicamente en los archivos.
- **Campos estándar y DJ:** título, grupo/cantante, álbum, año, pista/total, sello, catálogo, BPM, tonalidad Camelot, energía 1–10, género multivalor, compositor, director musical, comentario, letra, carátula y clasificación de 0.5 a 5★ en medias estrellas.
- **Catalogación fonográfica Kumbia Sound:** pestaña **Avanzadas** con formato de soporte (`45`, `LP`, `EP`, `CASSETE`, `CD`), lado físico, compositor real, crédito de soporte, compilación, varios artistas, disco split, reedición, mosaico, solo 45, incluido/extraído de LP, catálogos relacionados, grabación inédita y notas para el agente. La voz no se duplica aquí: se edita como **Cantante** en General y se refleja en `VOZ`/`vocal_lead`.
- **Carátulas:** zona de carga con vista previa, guardado independiente de carátula, optimización/compresión y visor HD con zoom. Los formatos y límites de tamaño se validan en el backend.
- **Letras:** editor de texto con contador de líneas, carga de `.txt`/`.lrc`, arrastrar y soltar archivos, y editor expandido a pantalla completa para redactar cómodo.
- **Clasificación persistente con medias estrellas:** bloque de 5 estrellas en el Inspector, cada una con mitad izquierda para media estrella y mitad derecha para estrella completa (0.5 a 5); al guardar se escribe en el tag (`TXXX:RATING` + `POPM` redondeado en MP3/WAV/AIFF/WMA; `RATING` en FLAC/M4A). En MP3, Windows Explorer la muestra como **Clasificación** redondeando las medias estrellas a la estrella entera. En selección múltiple admite notas distintas o unificarlas.

### 🧭 Explorador musical

- **Navegación por entidad:** cantantes, grupos, álbumes, géneros, años, sellos, BPM, Camelot y energía, con búsqueda y orden por nombre, cantidad de temas o reproducciones.
- **Filtro por año o intervalo y exploración flexible:** filtro inicial **Año / intervalo** (año exacto, rango o límite abierto) con campos numéricos y deslizador de doble tirador; después, **Navegar Por** actúa como primer criterio intercambiable (grupos, álbumes, géneros, cantantes, años, sellos, BPM, Camelot o energía) conservando el año y los filtros. Los filtros complementarios de **género, grupo, álbum, década, sello y calificación** son combinables y recalculan sus opciones y conteos según el universo activo. Con un grupo y un intervalo de años seleccionados, un switch permite mostrar también las demás producciones del grupo fuera del periodo.
- **Calificación y favoritas:** filtra por `Favoritas (4★ o más)`, una nota exacta con medias estrellas (`4 estrellas y media`, `Media estrella`…) o `Sin clasificación`; cada pista clasificada muestra `★ N` (por ejemplo `★ 4.5`) junto al título.
- **Contexto de la canción activa:** barra **Canción de referencia** con la pista que suena o la única seleccionada en el Editor. Permite saltar a su **Álbum**, **Grupo** o **Cantante**, y la tabla resalta la pista con la insignia `Referencia`.
- **Discografías completas:** distingue producciones LP, 45, EP, casete y CD; agrupa ambos lados de un 45 y mantiene los álbumes completos aunque cada tema tenga un vocalista distinto acreditado en `album_artist`. Incluye tarjeta **Toda la discografía** y carrusel de producciones. Las portadas del carrusel sin imagen incrustada usan el logotipo circular de **Kumbia Sound** como respaldo y sus etiquetas de formato se adaptan al modo claro con la misma paleta del Analizador de discrepancias.
- **Retratos y monogramas:** prioridad para la foto subida por el usuario, luego la imagen precargada del lote; si no hay fotografía, muestra un monograma de iniciales con color determinista y contraste alto en tema claro y oscuro, nunca un icono roto.
- **Afinidad Musical:** compara entidades del mismo tipo (cantantes con cantantes, grupos con grupos, álbumes con álbumes…) combinando géneros, artistas, sello, época y BPM. Explica los pesos del cálculo y, en cada tarjeta, qué comparte con la entidad activa; en álbumes muestra la portada más repetida entre sus archivos (o el monograma de iniciales si no hay imagen).
- **Estadísticas de la entidad:** resumen de reproducciones, BPM promedio, tonalidad predominante y categorías filtrables con Top 10/20/50.
- **Versiones (Letras):** detecta posibles versiones o adaptaciones comparando **la letra de una única canción de referencia** contra el resto de la biblioteca (umbral 45 % de palabras clave). Navegar por álbum, grupo o cantante no cambia la referencia; sin referencia válida no se ejecuta búsqueda.

### 🎧 Reproductor, karaoke y sonido

- **Reproducción de WMA/ASF:** el reproductor y el estudio de calibración reproducen `.wma` y `.asf` en Windows 10/11; el backend los decodifica en memoria a WAV PCM 16 bits con Windows Media Foundation (sin ffmpeg ni archivos temporales) y el frontend los carga como blob. El archivo original no se modifica.
- **Consola inferior permanente (estilo MusicBee):** carátula, transporte completo (Play/Pausa, Detener, Anterior, Siguiente, Aleatorio, Repetición), volumen, tiempo con aviso de últimos 30 segundos, formato y botón directo a **Karaoke**.
- **Navegación desde la ficha:** al reproducir, los metadatos de la consola (grupo, cantante, álbum, género, BPM, Camelot, energía) son clicables y abren el Explorador agrupado por ese valor.
- **Reproductor inmersivo:** carátula grande a alta definición, ficha fonográfica con cola de 3 pistas, herramientas, búsqueda de letras en LRCLIB y visualizador de espectro FFT.
- **Escenario de karaoke:** letra agrupada en estrofas, verso activo destacado, colores de letra, seis paletas de fondo reactivas al espectro, animación de **resaltado** o **barrido** progresivo, detección de pasajes instrumentales y notas manuales `♫`, con soporte para `prefers-reduced-motion`.
- **Letras locales y `.lrc`:** lee letras incrustadas (`USLT`/`SYLT`, `LYRICS`, `©lyr`) y archivos `.lrc` hermanos. La búsqueda online en LRCLIB es opcional y manual.
- **Ecualizador de 20 bandas estilo AIMP:** rango de 31 Hz a 22 kHz, filtros biquad, curva spline interactiva, presets, preamplificador, reversión de banda al doble clic/clic derecho y módulos de efectos, volumen, mezclador y DSP.
- **Audio directo desde el disco:** los formatos soportados se reproducen por streaming local con el protocolo de recursos de Tauri; el ecualizador usa Web Audio API.

### 🎤 Estudio de Calibración de Letras

- **Superficie completa:** editor de **LETRA** a la izquierda, cola de pistas debajo, y a la derecha **TRANSPORTE**, **VERSO ACTIVO** y lista **TIMESTAMPS** editable.
- **Tres modos de trabajo:** `Texto` (escribir/pegar), `Sincronizar` (marcar en cadena) y `Ajuste fino` (editar y corregir una letra ya sincronizada).
- **Transporte de precisión:** Play/Pausa, **Detener** (vuelve a `00:00.00`), barra de búsqueda, velocidades `0.5×`, `0.75×`, `1×`, `1.25×`, `1.5×`, bucle A-B y control de **volumen** propio del estudio (0–100 %, silenciar/restaurar).
- **Marcado de versos:** botones grandes **Marcar inicio** y **Marcar final** que avanzan automáticamente, o `F2`/`Ctrl+Espacio` para marcar el inicio sin salir del editor. El final no exige un inicio previo.
- **Ajustes finos y utilidades:** `[` / `]` mueven ±50 ms; `Mayús+[` / `Mayús+]` ±200 ms; `Insertar pasaje` (`♪`), `Insertar nota` (`♫`), edición de chips de tiempo, borrar timestamps, **Cerrar huecos** con vista previa y deshacer/rehacer.
- **Guardado en el archivo:** guarda la letra y los tiempos dentro de los tags (`USLT`/`SYLT`, `LYRICS`, `©lyr`) sin depender del reproductor principal.
- **Ventana independiente y segunda pantalla:** transfiere la sesión a una ventana propia que arranca en pausa en el mismo tiempo, verso, velocidad y bucle; ideal para dos monitores.

### 🧰 Herramientas de depuración y flujo de trabajo

- **Copiar y pegar etiquetas en orden (estilo TagScanner):** `Ctrl+Shift+C` guarda las etiquetas de las pistas seleccionadas —incluidas carátula y letra— y `Ctrl+Shift+V` las aplica en orden a las pistas destino con vista previa y reordenamiento manual. Útil para migrar metadatos entre MP3 y FLAC/WAV.
- **Analizador de discrepancias:** localiza variaciones ortográficas, dobles espacios, tildes perdidas, problemas de codificación/mojibake y comentarios con prefijos de Mixed In Key, con sugerencias, unificación y pila de Deshacer. Los resultados se actualizan solo con el botón **Analizar discrepancias**; **Ignorar grupo** se conserva durante el ciclo hasta el siguiente análisis sin modificar los archivos, y la interfaz separa claramente grupos y pasos 1/2 en modo claro y oscuro. Al aplicar un cambio la tarjeta se anima y desaparece del ciclo (queda resuelta hasta reanalizar); si falla, se sacude y se muestra un aviso persistente con el detalle.
- **Importador VirtualDJ:** lee `database.xml` y cruza rutas para importar BPM y tonalidad Camelot masivamente a la biblioteca.
- **Exportación Kumbia Sound:** genera un CSV UTF-8 con 31 columnas y reglas RFC 4180 para llevar tus metadatos musicales a otras herramientas; la columna `VOZ` se toma de **Cantante** (`album_artist`). El modal exportador muestra el emblema de Kumbia Sound (`assets/brand/kumbia-sound/`).
- **Actualizador integrado:** en la versión instalada, Configuración → **Buscar actualizaciones** descarga e instala la release firmada desde GitHub.
- **Perfiles de pantalla:** modos **Laptop** y **Monitor** que ajustan densidades, tamaños y animaciones; tema claro y oscuro.

---

## Guía de uso

### 1. Cargar tu biblioteca

1. Abre KumbiaTag y pulsa el icono de carpeta (**Examinar carpeta**) o presiona `Ctrl+O`.
2. Selecciona la carpeta raíz de tu música (por ejemplo `E:\Musica\Cumbia Peruana`). La app escanea recursivamente y muestra las pistas a medida que llegan.
3. En la barra de ruta puedes escribir o pegar una ruta manualmente y pulsar `Enter`. La recarga de una carpeta se hace desde el botón de actualizar.

### 2. Buscar, seleccionar y editar metadatos

1. Usa `Ctrl+F` o el campo de búsqueda para filtrar por título, grupo, cantante, álbum, sello, BPM, tonalidad, letra, etc.
2. Selecciona una pista o varias con `Ctrl+Clic` / `Shift+Clic`. `Ctrl+A` selecciona todo lo visible y `Esc` limpia la selección.
3. En el **Inspector** de la derecha modifica los campos. En selección múltiple, los campos con valores distintos muestran `‹varios valores›`; escribe el valor que quieras unificar o usa el botón de limpiar.
4. Para portada, abre la zona de carátula; para letra, escribe/pega o carga un `.txt`/`.lrc`.
5. Marca la **Clasificación** con 0.5 a 5 estrellas si quieres destacar favoritas: clic en la mitad izquierda de una estrella para media estrella y en la mitad derecha para la estrella completa.
6. Pulsa **Guardar etiquetas** o `Ctrl+S`. La escritura se hace en el archivo real y se muestra el progreso; en selección múltiple solo se aplican los campos modificados.

### 3. Explorar por grupo, cantante, álbum o género

1. Cambia a la pestaña **Explorador**.
2. En **Navegar Por** elige Cantantes, Grupos, Álbumes, Géneros, Años, Disqueras/Sellos, BPM, Camelot o Energía.
3. Afina con **Género**, **Década**, **Sello** y **Calificación** (`Favoritas` = 4★ o más, o una nota exacta con medias estrellas).
4. Selecciona una entidad en el directorio lateral. La cabecera muestra su imagen o monograma, sus reproducciones y producciones; abajo puedes reproducir toda la discografía o una producción.
5. Si hay una canción sonando o seleccionada, la barra **Canción de referencia** te permite saltar a su Álbum, Grupo o Cantante y ver **Coincidencias** de letras.
6. En las pestañas de la entidad explora **Discografía/Contenido**, **Afinidad Musical**, **Estadísticas** y **Versiones (Letras)**.

### 4. Reproducir música

1. Haz doble clic en una pista de la tabla o en una producción del Explorador. La consola inferior siempre queda visible en cualquier pestaña.
2. Desde la consola puedes pausar con `Espacio` (fuera de campos de texto), detener, cambiar de pista, activar aleatorio/repetir, mover el volumen o pulsar el botón **Karaoke**.
3. Haz clic en la miniatura de carátula de la consola para abrir el **Reproductor** inmersivo: ficha fonográfica, cola, herramientas, letras y visualizador de espectro.
4. Abre el **Ecualizador** desde el botón `EQ` de la consola y activa el ecualizador para ajustar las 20 bandas o aplicar un preset.

### 5. Calibrar una letra

1. Selecciona una sola pista en el Editor y pulsa **Calibrar letra** en el Inspector, o abre **Reproductor → Herramientas → Calibrar letra**.
2. Escribe o pega la letra en **LETRA**; también puedes cargar un archivo `.txt` o `.lrc`. Cada salto de línea crea una fila en **TIMESTAMPS**.
3. Reproduce con `Espacio` y marca cada verso con **F2** / `Ctrl+Espacio` (inicio) o con los botones **Marcar inicio** / **Marcar final**.
4. Ajusta con `[` / `]` (±50 ms) o `Mayús+[` / `Mayús+]` (±200 ms). Usa `L` para alternar el bucle A-B y `0.5×`–`1.5×` para escuchar con calma.
5. Si marcaste solo finales, usa **Cerrar huecos** (después de marcar el inicio de la primera línea) para derivar los inicios. Si necesitas insertar un pasaje instrumental o una nota, usa `♪` o `♫`.
6. Guarda con **Guardar** / `Ctrl+S` / `Ctrl+Enter`. Si quieres otra pantalla, pulsa **Abrir en ventana** o **Abrir en segunda pantalla**.

### 6. Herramientas de la barra superior (Editor)

- **Copiar etiquetas** (`Ctrl+Shift+C`): selecciona pistas origen y copia su contenido al portapapeles interno de la app.
- **Pegar etiquetas** (`Ctrl+Shift+V`): con etiquetas copiadas y pistas destino seleccionadas, abre el asistente de pegado en orden.
- **Analizar discrepancias**: revisa erratas, codificación y comentarios.
- **VirtualDJ**: importa BPM y tonalidad desde `database.xml`.
- **Exportar**: genera el CSV Kumbia Sound.

### Atajos más usados

| Atajo | Acción |
| :--- | :--- |
| `Ctrl+O` | Examinar carpeta de música |
| `Ctrl+F` | Enfocar la búsqueda global del Editor |
| `Ctrl+A` | Seleccionar todas las pistas visibles |
| `Esc` | Deseleccionar pistas o cerrar el modal activo |
| `Espacio` | Reproducir / pausar (fuera de campos de texto) |
| `Ctrl+S` | Guardar etiquetas en el Editor |
| `Ctrl+Shift+C` / `Ctrl+Shift+V` | Copiar / pegar etiquetas en orden |
| `Shift+Clic` / `Ctrl+Clic` | Selección por rango / selección discontinua |
| `Doble clic` en fila | Reproducir la pista |
| `F2` / `Ctrl+Espacio` | Marcar inicio del verso activo en el Estudio |
| `[` / `]` · `Mayús+[` / `Mayús+]` | Ajustar verso −/+ 50 ms · −/+ 200 ms |
| `L` | Activar o quitar bucle A-B en el Estudio |
| `Ctrl+Z` / `Ctrl+Y` | Deshacer / rehacer en el Estudio |

---

## Tecnologías utilizadas

### Lenguajes y runtimes

| Tecnología | Versión de referencia | Función en KumbiaTag |
| :--- | :--- | :--- |
| **Rust** | Estable, edición 2021 (mínimo recomendado 1.80+) | Núcleo nativo: escaneo, índice, lectura/escritura de tags, carátulas, comandos IPC y actualizador. |
| **TypeScript** | 5.7 | Tipado estricto de toda la interfaz, stores, servicios y contratos IPC. |
| **JavaScript** | Node.js 18+ (LTS 20/22 recomendado) | Scripts de construcción y utilidades (`scripts/generar-latest.mjs`). |
| **PowerShell** | Windows 10/11 | Scripts de apoyo (`descargar-vcredist.ps1`; también está disponible en el repo). |
| **Python** | 3.10+ (solo para el lote de imágenes de entidades) | `assets/entity-images/procesar_imagenes.py`: convierte originales a WebP de 512 px y genera el manifiesto. **No es necesario para compilar ni ejecutar la app**. |

### Frontend

| Tecnología / librería | Versión | Uso |
| :--- | :--- | :--- |
| **React** | 18.3 | Componentes de la interfaz. |
| **Vite** | 6.1 | Servidor de desarrollo y empaquetado del frontend. |
| **Tailwind CSS** | 3.4 | Sistema visual (incluye el lenguaje Obsidian Glass y el tema claro/oscuro). |
| **Zustand** | 5.0 | Estado global por dominios: biblioteca, reproductor, estadísticas, ecualizador, navegación, tema y sesión de calibración. |
| **@tanstack/react-virtual** | 3.13 | Virtualización de la tabla de pistas y listas grandes. |
| **lucide-react** | 0.475 | Iconografía vectorial de la interfaz. |
| **Vitest** | 3.2 | Pruebas unitarias del frontend. |
| **Web Audio API** | Nativa del WebView | Ecualizador de 20 bandas, preamplificación y analizador FFT. |

### Backend y escritorio

| Tecnología / librería | Versión | Uso |
| :--- | :--- | :--- |
| **Tauri** | v2 | Ventana nativa, IPC, protocolo de assets, diálogos, updater y empaquetado NSIS. |
| **Tokio** | 1 | E/S asíncrona y tareas en segundo plano. |
| **Rayon** | 1.10 | Procesamiento de tags en paralelo. |
| **Serde / serde_json** | 1 | Serialización de metadatos y persistencia del índice. |
| **Symphonia** | 0.5 | Decodificación y metadatos de audio de soporte. |
| **id3** | 1.16 | Lectura/escritura de tags ID3v2 en MP3, WAV y AIFF (incluye POPM de clasificación y letras). |
| **metaflac** | 0.2 | Vorbis Comments y carátulas en FLAC. |
| **mp4ameta** | 0.12 | Átomos y freeform tags en M4A/MP4/AAC. |
| **image** | 0.25 | Decodificación de carátulas (JPEG, PNG, GIF, BMP, WebP). |
| **walkdir / regex / base64** | 2.5 / 1.11 / 0.22 | Recorrido de carpetas, procesamiento de texto y codificación de imágenes. |
| **Tauri plugins** | dialog, fs, updater, process | Selección de carpetas, lectura auxiliar, actualizaciones firmadas y reinicio tras instalar. |
| **WebView2** | Runtime de Windows | Motor web que renderiza la interfaz de la app instalada. |
| **NSIS** | Vía Tauri Bundler | Generación del instalador `.exe` por usuario. |

### Formatos de audio

| Formato | Lectura / escritura | Notas |
| :--- | :---: | :--- |
| **MP3** | ✔ ID3v2 | Formato de referencia; letras en `USLT` + `SYLT`; clasificación en `POPM` (visible en Windows Explorer). |
| **FLAC** | ✔ Vorbis Comments | Letras en `LYRICS`; clasificación en `RATING`; preserva el audio y los bloques de imagen. |
| **WAV / WAVE** | ✔ chunk ID3 | Escritura interoperable con Windows (ID3 antes de `data` + `LIST/INFO` regenerado). |
| **AIFF / AIF** | ✔ chunk ID3 | Comparte el adaptador ID3 de MP3/WAV. |
| **M4A / MP4 / AAC** | ✔ átomos MP4 | Campos personalizados en `----:com.apple.iTunes:*`. |
| **WMA / ASF** | ✔ soporte básico | Lectura/escritura de campos generales y carátula; los campos fonográficos avanzados y discos no se escriben. Reproducción en Windows 10/11: el backend lo decodifica a WAV PCM 16 bits en memoria con Windows Media Foundation (sin modificar el archivo). |

> **No soportados:** `.ogg` y `.opus` fueron retirados en v0.4.0 porque no existe adaptador de escritura verificado. El escáner no los lista ni los acepta.

---

## Instalación para usuarios

1. Entra en **[GitHub Releases](https://github.com/JorgeJordyJaimes/kumbia-tag/releases/latest)**.
2. Descarga `KumbiaTag_0.12.0_x64-setup.exe` (o la versión más reciente publicada).
3. Ejecuta el instalador: instala **por usuario**, en español, con accesos directos y sin pedir permisos de administrador.
4. Si Windows SmartScreen muestra «Windows protegió tu PC» porque el instalador no está firmado con un certificado comercial, pulsa **Más información → Ejecutar de todas formas**.
5. El instalador incluye la comprobación/descarga de **WebView2** y del **Visual C++ Redistributable 2015–2022 (x64)** si faltan en el equipo. En Windows 11 WebView2 suele venir preinstalado.
6. Abre KumbiaTag, carga tu carpeta de música y empieza a trabajar.

**Requisitos del equipo:** Windows 10/11 de 64 bits, WebView2 Runtime, Visual C++ Redistributable x64 y espacio para el índice local (las pistas pueden estar en discos internos o unidades externas; la app avisa si una unidad se desconecta).

### Actualizaciones automáticas

- La app instalada comprueba GitHub Releases al abrir y también desde **Configuración → Actualizaciones → Buscar actualizaciones**.
- La actualización se firma con minisign; si la firma no es válida, no se instala.
- Las versiones v0.9.1 o superiores pueden actualizarse solas. Las copias v0.9.0 o anteriores necesitan una instalación manual única de una versión con updater.

---

## Entorno de desarrollo desde cero

### 1. Requisitos previos

- **Windows 10/11 de 64 bits.**
- Conexión a internet para descargar herramientas y dependencias.
- **Git** para clonar el repositorio.
- **Visual Studio Build Tools 2022** con la carga de trabajo **Desarrollo para el escritorio con C++** (VCTools + Windows SDK).
- **Rust estable** con el target `x86_64-pc-windows-msvc`.
- **Node.js** 18+ (recomendado LTS 20 o 22) con npm 9+.
- **WebView2 Runtime** (en Windows 11 suele estar; en Windows 10 puede instalarse desde Microsoft).
- **Opcional — Python 3.10+ y Pillow:** solo si vas a regenerar el lote de imágenes precargadas de entidades.

Enlaces oficiales de descarga:

- [Git para Windows](https://git-scm.com/download/win)
- [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) y [requisitos de Tauri v2](https://v2.tauri.app/start/prerequisites/)
- [Rustup](https://rustup.rs/)
- [Node.js](https://nodejs.org/)
- [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)
- [Visual C++ Redistributable x64](https://aka.ms/vs/17/release/vc_redist.x64.exe)
- [Python](https://www.python.org/downloads/)

### 2. Instalar las herramientas

Puedes usar `winget` en PowerShell como administrador para las herramientas principales:

```powershell
# Git
winget install --id Git.Git -e --accept-package-agreements --accept-source-agreements

# Visual Studio Build Tools 2022 con C++ (VCTools y recomendados)
winget install --id Microsoft.VisualStudio.2022.BuildTools --override "--passive --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended" --accept-package-agreements --accept-source-agreements

# Rustup (toolchain Rust)
winget install --id Rustlang.Rustup -e --accept-package-agreements --accept-source-agreements

# Node.js LTS
winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
```

Si prefieres instalar Rust manualmente, ejecuta el instalador de [rustup](https://rustup.rs/) y elige el toolchain por defecto `stable-x86_64-pc-windows-msvc`. Cierra y vuelve a abrir la terminal después de instalar herramientas para que se actualice el `PATH`.

Verifica el entorno:

```powershell
git --version
rustc --version
cargo --version
node -v
npm -v
```

Rust 1.100 / Node 26 / npm 11 son versiones usadas durante el desarrollo actual; el proyecto declara compatibilidad desde Rust 1.80+ y Node 18+ (LTS 20/22 recomendado).

### 3. Clonar e instalar dependencias

```powershell
git clone https://github.com/JorgeJordyJaimes/kumbia-tag.git
cd kumbia-tag
npm install
```

`npm install` instala React, Vite, Tailwind, Zustand, Tauri API/CLI, plugins y Vitest según `package.json` y `package-lock.json`.

### 4. Ejecutar en desarrollo

```powershell
# Aplicación nativa completa (Tauri + Rust + Vite con recarga en caliente)
npm run tauri dev
```

La ventana nativa carga `http://127.0.0.1:1420`. El servidor de desarrollo se aísla en `127.0.0.1` en lugar de `localhost` para no compartir la cookie jar de `localhost` (que puede provocar un error 431 por exceso de cabeceras). Si aparece un 431 al abrir manualmente `localhost`, limpia las cookies de `localhost` en el navegador que hizo la petición.

Modo solo frontend (útil para ajustar estilos, pero sin acceso a las APIs nativas de archivos):

```powershell
npm run dev
# Abrir: http://127.0.0.1:1420
```

### 5. Verificación y pruebas

Antes de dar por válido un cambio, ejecuta las cuatro comprobaciones desde la raíz:

```powershell
npm run build
npm test
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml
```

Estado observado en la versión 0.12.0: **49 archivos / 353 pruebas frontend** en Vitest y **46 pruebas Rust** en verde, además de compilación TypeScript/Vite y `cargo check` sin errores.

### 6. Generar el instalador (build local)

```powershell
# Opcional: descarga el Visual C++ Redistributable que se empaqueta en el instalador
pwsh scripts/descargar-vcredist.ps1

npm run tauri build
```

El instalador NSIS queda en:

```text
src-tauri/target/release/bundle/nsis/KumbiaTag_<versión>_x64-setup.exe
```

> **Nota sobre la firma:** el repositorio está configurado para publicar actualizaciones firmadas (`createUpdaterArtifacts: true`). La llave privada de firma **no se guarda en el repositorio**. Para una build local sin publicar actualizaciones puedes usar tu propia llave de updater o desactivar temporalmente esa opción en tu copia; para publicar una release oficial se usa la llave custodiada fuera del repo y se genera `latest.json` con `node scripts/generar-latest.mjs --notas "..."` tras la build. El procedimiento completo está en [`docs/05-entorno-y-operacion/despliegue.md`](docs/05-entorno-y-operacion/despliegue.md).

### 7. Opcional: regenerar el lote de imágenes de entidades

Las imágenes de sellos/cantantes/grupos que se empaquetan con la app se procesan desde `assets/entity-images/inbox/`:

```powershell
python -m pip install pillow
python assets/entity-images/procesar_imagenes.py
```

El script genera WebP de 512 px y `processed/manifest.json`; consulta [`assets/entity-images/README.md`](assets/entity-images/README.md) para las reglas de nombres y derechos.

---

## Estructura del proyecto

```text
kumbia-tag/
├── src/                         # Frontend React + TypeScript
│   ├── components/              # Barra superior, consola MusicBee, modales base, menú de configuración
│   ├── features/
│   │   ├── explorer/            # Explorador: entidades, fichas, filtros, monogramas, afinidad, coincidencias de letras
│   │   ├── inspector/           # Inspector de metadatos, carátula, letra y modales de texto
│   │   ├── lyrics-calibration/  # Estudio de Calibración de Letras (transporte, cola, filas, ventana)
│   │   ├── player/              # Reproductor inmersivo, escenario karaoke, estrofas, notas y visualizador
│   │   ├── equalizer/           # Ecualizador de 20 bandas estilo AIMP
│   │   ├── discrepancy-analyzer/# Detección de erratas, mojibake y limpieza de comentarios MIK
│   │   ├── virtualdj/           # Importación de BPM / Camelot desde database.xml
│   │   ├── export/              # Exportador CSV Kumbia Sound
│   │   ├── tag-clipboard/       # Copiar/pegar etiquetas en orden
│   │   └── track-table/         # Tabla virtualizada, columnas, atajos, renombrado en línea
│   ├── services/                # Tags IPC, carátulas, letras, ecualizador, actualizador, optimización de imagen
│   ├── stores/                  # Stores Zustand (biblioteca, reproductor, estadísticas, navegación, tema…)
│   ├── types/                   # bindings.ts (espejo de Rust), tipos UI/explorer
│   └── lib/                     # Utilidades: IPC tipado, formato de tiempo, multivalor, confirmaciones
├── src-tauri/                   # Backend nativo Rust + configuración Tauri
│   ├── src/
│   │   ├── app/                 # Escáner, índice persistente, tagger por lotes
│   │   ├── commands/            # Comandos IPC: library, tags, lyrics, artists, renamer, virtualdj, window, perf
│   │   ├── domain/              # AudioMetadata, MetadataUpdate, reglas de dominio y parser LRC
│   │   └── infrastructure/      # Adaptadores ID3 / FLAC / MP4 / WMA, miniaturas de carátulas y FS seguro
│   ├── capabilities/            # Permisos Tauri
│   ├── icons/                   # Iconos de la aplicación
│   ├── tauri.conf.json          # Ventana, CSP, updater, NSIS y firma
│   └── Cargo.toml               # Dependencias Rust
├── assets/entity-images/        # Pipeline de imágenes precargadas de entidades (opcional)
├── assets/brand/kumbia-sound/   # Logos de marca del canal y organización Kumbia Sound
├── docs/                        # Documentación canónica: arquitectura, diseño, requisitos, calidad y decisiones
│   └── assets/readme/           # Capturas reales usadas en este README
├── scripts/                     # Generador de latest.json y descarga de vcredist
├── tools/lyrics-companion/      # Herramienta experimental descartada (código conservado como referencia)
├── AGENTS.md                    # Reglas de trabajo para agentes de IA
└── package.json                 # Scripts npm y dependencias frontend
```

Los archivos de datos del usuario se guardan fuera del repositorio: el índice local en `%LOCALAPPDATA%\KumbiaTag\indices\`, los retratos y miniaturas en `%APPDATA%\com.kumbiatag.app\`, y las preferencias de interfaz en el almacenamiento local del WebView.

---

## Estado del proyecto y limitaciones

- **Versión actual:** `0.12.0` - release publicada en [GitHub Releases](https://github.com/JorgeJordyJaimes/kumbia-tag/releases/latest). Plataforma objetivo: Windows 10/11 x64.
- **Calidad automatizada:** pruebas unitarias de lógica pura y dominio con Vitest y `cargo test`; la interfaz se verifica manualmente con recetas documentadas en [`docs/06-calidad/pruebas.md`](docs/06-calidad/pruebas.md).
- **Rendimiento:** escaneo progresivo, índice local reutilizable, escritura de tags en lotes y virtualización de la tabla. La interfaz no se bloquea con operaciones de disco.
- **Limitaciones conocidas y decisiones conscientes:**
  - El instalador **no está firmado con un certificado de código comercial**; SmartScreen puede avisar en la primera instalación.
  - **OGG y Opus no están soportados** (se retiraron en v0.4.0).
  - **WMA/ASF** tiene soporte básico: campos generales y carátula; no escriben campos fonográficos avanzados ni discos.
  - La **clasificación por estrellas** admite medias estrellas en KumbiaTag y se guarda exacta en el tag; Windows Explorer muestra estrellas nativas únicamente en MP3 y redondea las medias estrellas a la estrella entera (en FLAC/M4A/WAV la nota exacta se conserva y filtra dentro de KumbiaTag).
  - La ventana de calibración en segundo plano mantiene la sesión en memoria mientras está abierta; cerrar sin guardar descarta el borrador.
  - La búsqueda en LRCLIB es opcional, manual y puede no encontrar música independiente poco indexada.
  - La herramienta `tools/lyrics-companion` (transcripción automática con Whisper) fue **descartada** tras el piloto por requerir casi la misma corrección que escribir la letra; su código queda como referencia histórica y no forma parte del flujo de la app.

---

## Preguntas frecuentes

**¿Windows SmartScreen bloquea la instalación?**
Sí puede mostrar una advertencia porque el instalador no está firmado comercialmente. Es un proyecto personal sin certificado de firma de código; pulsa **Más información → Ejecutar de todas formas**.

**¿Por qué no aparecen mis estrellas en la Clasificación de Windows Explorer?**
Windows Explorer muestra de forma nativa la propiedad «Clasificación» en MP3, pero solo con estrellas enteras: si en KumbiaTag marcaste una media estrella (por ejemplo `3.5`), el Explorador redondea y muestra 4. KumbiaTag conserva la nota exacta en `TXXX:RATING` (ID3) o `RATING` (FLAC/M4A) y la mantiene al recargar. En FLAC, M4A, WAV y WMA la calificación se guarda en sus tags y se ve y filtra dentro de KumbiaTag, aunque el shell de Windows no pinte estrellas para esos formatos. Si un archivo ya tenía clasificación de otra app y no aparece, recarga la carpeta o reescanea la biblioteca.

**¿Puedo abrir `.ogg` u `.opus`?**
No. Fueron retirados del escaneo y de la lista de extensiones aceptadas. Convierte esos archivos a MP3, FLAC o M4A si quieres catalogarlos.

**¿La app necesita internet?**
No para trabajar: escaneo, tags, explorador, reproducción, ecualizador, karaoke, calibración y exportación son locales. La versión instalada comprueba actualizaciones en GitHub y la búsqueda de letras en LRCLIB solo se ejecuta si la pides.

**¿Dónde se guardan los dibujos/portadas de entidades?**
En `%APPDATA%\com.kumbiatag.app\artists\` (retratos) y `%APPDATA%\com.kumbiatag.app\covers\` (miniaturas); el índice de biblioteca vive en `%LOCALAPPDATA%\KumbiaTag\indices\`. Nunca se modifican los archivos de audio para guardar esas imágenes.

**Se cambió la letra de la unidad externa (por ejemplo `F:` → `D:`), ¿tengo que reescanear todo?**
No. La app detecta el remapeo de la letra de unidad y actualiza las rutas de la biblioteca; si la unidad se desconecta, pasa a modo solo lectura sin corromper el estado.

**Quiero compilar la app en otro equipo, ¿por dónde empiezo?**
Sigue la sección [Entorno de desarrollo desde cero](#entorno-de-desarrollo-desde-cero). Las herramientas mínimas son Visual Studio Build Tools con C++, Rust MSVC, Node.js 18+ y WebView2.

---

## Documentación

La documentación técnica completa está en [`docs/`](docs/README.md), gestionada como Docs-as-Code:

- [Mapa de consulta rápida («Si buscas X, abre Y»)](docs/README.md#1-🗺️-mapa-de-consulta-rápida-si-buscas-x-abre-y)
- [Presentación y visión del proyecto](docs/01-proyecto/presentacion.md)
- [Dominio, glosario e invariantes](docs/01-proyecto/dominio.md)
- [Requisitos funcionales y no funcionales](docs/02-requisitos/requisitos.md)
- [Arquitectura técnica](docs/03-arquitectura/arquitectura.md)
- [Modelo de datos y mapeo de tags](docs/03-arquitectura/modelo-de-datos.md)
- [Formatos soportados](docs/03-arquitectura/formatos-soportados.md)
- [Pantallas y estudio de calibración](docs/04-diseno/pantallas.md)
- [Instalación y entorno](docs/05-entorno-y-operacion/instalacion-y-entorno.md)
- [Despliegue y releases](docs/05-entorno-y-operacion/despliegue.md)
- [Pruebas y calidad](docs/06-calidad/pruebas.md)
- [Historial de cambios](docs/07-gestion/changelog.md)
- [Registro de decisiones](docs/03-arquitectura/decisiones.md)

---

## Créditos y licencia

- **Desarrollo:** Jorge Jordy Jaimes.
- **Agradecimientos:** a los proyectos open source que hacen posible KumbiaTag: Rust, Tauri, React, Vite, Tailwind CSS, Zustand, TanStack Virtual, Lucide, Vitest, Symphonia, `id3`, `metaflac`, `mp4ameta` y los plugins de Tauri. Cada dependencia conserva su propia licencia.
- **Licencia del proyecto:** © 2026 Jorge Jordy Jaimes. Todos los derechos reservados. El repositorio no incluye un archivo `LICENSE` de código abierto; si deseas reutilizar el código, contacta al autor.
- **Reportar problemas:** usa la pestaña [Issues](https://github.com/JorgeJordyJaimes/kumbia-tag/issues) del repositorio.

<p align="center"><sub>Hecho con cariño para preservar la música tropical y la memoria sonora del disco peruano. 🎶</sub></p>
