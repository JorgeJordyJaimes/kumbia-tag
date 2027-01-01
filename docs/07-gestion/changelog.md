# Registro Cronológico de Cambios: KumbiaTag (Changelog)

> **Propósito:** Registrar cronológicamente todas las modificaciones, funcionalidades añadidas, correcciones de errores y actualizaciones documentales de KumbiaTag.  
> **Responde a:** ¿Qué cambió en cada versión del proyecto? ¿Cuándo se introdujo una funcionalidad o fix específico? ¿Qué cambios se hicieron en la documentación?  
> **Fuente principal de:** Historial de versiones del software y bitácora de evolución documental.  
> **No contiene (ver):** Hitos futuros y roadmap → [07-gestion/roadmap.md](./roadmap.md); Decisiones técnicas consolidadas → [03-arquitectura/decisiones.md](../03-arquitectura/decisiones.md).  
> **Depende de:** [07-gestion/git.md](./git.md).  
> **Entregar a otra IA para:** Conocer el historial de cambios recientes, redactar notas de lanzamiento o auditar la evolución del código.  
> **Estado:** VIGENTE · **Última revisión:** 2027-01-01 · **Describe la versión:** v0.13.0

---

## [Unreleased]

_Sin cambios._

## [0.13.0] - 2027-01-01

### 🎨 Rediseño Visual de la Tabla de Metadatos del Editor

- **Superficie y tokens propios (`index.css`, `TrackTable.tsx`):** la tabla del Editor usa el contenedor `.kt-metadata-table` con variables `--kt-*` para modo oscuro y claro (lienzo, cabecera, filas alternas, hover, selección, fila activa, reproducción, edición, error, pie y cabeceras de carpeta). En oscuro se diferencian lienzo `#050709`, cabecera `#0a0e14` y filas `#070a0e`/`#090d12`; en claro, lienzo `#f3f6fa`, cabecera `#eef2f7` y filas `#ffffff`/`#fafcfe`. Se eliminan la banda de gradiente y los bordes fuertes de la cabecera.
- **Encabezados continuos (`TrackTable.tsx`, `index.css`):** cabecera de 32 px como una sola superficie, tipografía sans de 10.5 px semibold en mayúsculas con tracking `0.065em` y color atenuado. Los divisores verticales quedan invisibles en reposo y aparecen solo al pasar el cursor sobre la cabecera, al acercarse al área de agarre o durante el redimensionado (esmeralda y 2 px al arrastrar). El rótulo respeta `headerAlign` (izquierda para texto, centrado para números e insignias) y el orden usa chevrones `ChevronUp`/`ChevronDown`. Se amplían los anchos por defecto de columnas estrechas (Pista/Año 68, Energía 84, Estrellas 96, Extensión 98, Formato 88, Lado 68 px) para que ningún rótulo se trunque. Los nombres y resúmenes de grupo/subcarpeta permanecen visibles al desplazarse horizontalmente (`position: sticky`).
- **Filas, celdas y bordes (`TableColumns.tsx`, `TrackTable.tsx`, `index.css`):** se retiran los bordes de celda y los bordes inferiores por fila; la separación se consigue con bandas de superficie muy sutiles, hover y estados. Las filas conservan 36 px, las celdas usan 8 px de padding horizontal y altura completa (`kt-table-cell`) con contenido centrado verticalmente, y se elimina la indentación `pl-6` de pistas anidadas para alinear encabezados y filas al píxel. La paleta de texto se vuelve neutra para nombres y metadatos; el color queda reservado a insignias semánticas: género (violeta tenue), clave Camelot (paleta canónica sin resplandor), energía (escala azul/esmeralda/ámbar/rosa), estrellas (ámbar), formato de audio (`FormatBadge` atenuado sin brillo), letra (`LRC` cielo), formato de publicación y banderas (`Sí` esmeralda). `EmptyCell` conserva intacto el guion `–` monoespaciado de 11 px.
- **Estados interactivos:** selección múltiple con tinte ámbar tenue y riel izquierdo de 2 px; fila activa (ancla de selección/teclado) con tinte y riel más definidos; hover neutral; reproducción con tinte esmeralda, riel y punto pulsante; checkboxes con `accent-color` ámbar; celda en edición con fondo/anillo esmeralda de altura completa e input integrado; error de renombrado con fondo/anillo rosa y texto rojo; foco visible en checkboxes. Las columnas fijadas heredan el fondo exacto de la fila/cabecera y la última fijada delimita con línea esmeralda de 1 px y sombra discreta. El pie se adapta sin saltos (la ayuda de desplazamiento se oculta por debajo de 1180 px y los contadores no se parten).
- **Ajustes de soporte (`TrackTable.tsx`):** `autoFitColumn` suma el nuevo padding horizontal de celda (+8 px) para conservar el autoajuste correcto. Sin cambios en datos, edición, orden, filtros, fijación, menú contextual ni rendimiento de la virtualización.
- **Pruebas:** frontend **53 archivos / 383 pruebas**; Rust **50**. Verificación visual en app dev (claro/oscuro, 1484×881 y 1024×701): encabezados y filas alineados al píxel, columnas fijadas, selección múltiple, hover, reproducción, edición normal y error de renombrado, grupo/subcarpeta fijos en scroll horizontal y pie responsive.

### 📌 Fijación Opcional de Columnas en el Editor (Anclaje Horizontal)

- **Función opcional y desactivada por defecto (`TrackTable.tsx`, `columnFreeze.ts`):** el Editor incorpora el interruptor **Fijar columnas** en la barra inferior de la tabla y en la cabecera del menú contextual de columnas (`ColumnHeaderMenu.tsx`). Al activarla por primera vez no se fija ninguna columna automáticamente; al desactivarla se quitan todas las fijaciones y se limpian las claves `kumbia_tag_freeze_columns_v1` y `kumbia_tag_pinned_columns_v1`, dejando la tabla como antes.
- **Anclaje de una o varias columnas (`TrackTable.tsx`, `columnFreeze.ts`):** con la función activa, cada fila del menú de columnas muestra un botón de pin (`Pin`), además del contador `N fijadas` y **Quitar todas**. Las columnas fijadas usan `position: sticky` con desplazamientos acumulados según el orden actual de columnas activas (sirve para las columnas actuales, las avanzadas y las futuras), permanecen visibles al desplazarse en ambos sentidos y se agrupan a la izquierda; las no fijadas se desplazan normalmente. Ocultar una columna fijada la desfija; restablecer valores por defecto limpia las fijaciones; el estado activo y las columnas fijadas se conservan entre sesiones solo si la función fue activada.
- **Alineación, estados y separación visual:** cabeceras y celdas fijadas comparten los mismos desplazamientos y anchos (también tras redimensionar o autoajustar); las celdas fijadas usan fondo opaco equivalente al estado de la fila (normal, hover, seleccionada, en reproducción) para tapar las columnas que pasan por debajo. Cada columna fijada muestra un separador esmeralda tenue y la última fijada un borde de 2 px con sombra. Las columnas fijadas conservan la selección, la edición en el Inspector y el renombrado en línea de **Archivo**.
- **Menú contextual en portal (`ColumnHeaderMenu.tsx`):** el menú se monta en `document.body` para que `position: fixed` use el viewport real y quede dentro de la ventana también cerca del borde inferior en pantallas de laptop (el panel de la tabla usa `contain: layout`, que alteraba el bloque contenedor).
- **Alcance:** solo Editor (`TrackTable`, `ColumnHeaderMenu`); el Explorador no cambia. No se modifican metadatos, archivos ni esquema.
- **Pruebas:** nuevo `columnFreeze.test.ts` (6 casos: desactivada, orden y agrupación, columnas no contiguas, anchos personalizados, última fijada y restauración tolerante a datos inválidos). Frontend: **53 archivos / 383 pruebas**; Rust: 50. Verificado en app dev en ventana de laptop y monitor, temas claro y oscuro: desactivada por defecto, activación sin fijaciones automáticas, varias columnas fijadas, desplazamiento horizontal en ambos sentidos, alineación de cabeceras y filas, separación visual y edición de Título y renombrado de Archivo en columnas fijadas.

### 📊 Columnas Avanzadas, Guion Único para Campos Vacíos y «Soporte» → «Formato»

- **Nuevas columnas (`TableColumns.tsx`, `TrackTable.tsx`):** se añaden `Recopilatorio` (`is_compilation`), `Varios Artistas` (`is_various_artists`), `Disco Split` (`is_split_release`), `Reedición` (`is_reissue`), `Mosaico` (`is_medley`), `Grabación inédita` (`is_unreleased_recording`) y `Catálogo de referencia` (`origin_45_catalog`). Las banderas muestran una insignia `Sí` cuando están activas y el guion vacío normalizado cuando están desactivadas o ausentes; el catálogo de referencia solo muestra el código si la grabación no es inédita y queda vacío si lo es o falta el dato. Se integran en el menú de orden/visibilidad y se añaden una sola vez a las columnas visibles de instalaciones existentes (`kumbia_tag_advanced_flags_cols_v1`) y al orden guardado.
- **Campos vacíos unificados (`EmptyCell`, `EMPTY_CELL_SYMBOL = "–"`):** todas las columnas (texto, números, estrellas, letra, etc.) usan el mismo componente `EmptyCell` (guion `–` monoespaciado de 11 px, `text-slate-500 dark:text-slate-400`, sin cursiva ni colores alternativos); se eliminan los guiones azules de Lado, los `"-"` planos y el estado vacío sin guion de Estrellas.
- **Renombre visible Soporte → Formato:** la columna `release_format` pasa de `Soporte` a `Formato`; la columna de formato de audio `format` pasa a `Extensión` para evitar encabezados duplicados; en Avanzadas el selector se titula `Formato de Origen`; en el Explorador la columna de formato de audio también se llama `Extensión`. Los valores almacenados y el esquema no cambian.
- **Pruebas:** `TableColumns.test.ts` pasa a 13 casos (nuevas columnas, banderas activas/inactivas, condición de catálogo inédito, renombres y guion único en todas las columnas vacías). Frontend: **52 archivos / 377 pruebas**; Rust: 50. Verificación visual en app dev (claro/oscuro): banderas activas en `Sí`, catálogo `SGL-001` visible con `LP` no inédito, celdas vacías con guion uniforme y 32 columnas activas.

### 🧹 Cantante (`album_artist`) como Fuente Única de la Voz: Sin Casilla Duplicada en Avanzadas

- **Eliminada la tarjetaVoz en Avanzadas (`MetadataEditor.tsx`):** se retira por completo la casilla **Voz (Cantante Principal)** (campo, botón **Instrumental**, **Limpiar**, estado `vocalLead`, marcas de sucio/múltiple y sincronización bidireccional con Cantante). La voz se edita únicamente como **Cantante** (`album_artist`) en la pestaña General; el aviso de Avanzadas ahora también indica que el cantante se edita en General.
- **Persistencia e interoperabilidad (`MetadataEditor.tsx`):** al guardar una pista se refleja `album_artist` en `vocal_lead` (etiqueta `VOZ` de ID3/FLAC/MP4) para mantener compatibilidad con herramientas externas; en edición en lote se hace lo mismo cuando se modifica **Cantante**. El campo `vocal_lead` del modelo y sus adaptadores de tag se conservan, pero dejan de tener edición propia en la interfaz.
- **Exportación CSV y columnas (`kumbiaSoundExport.ts`, `TableColumns.tsx`, `TrackTable.tsx`):** la columna `VOZ` del catálogo Kumbia Sound toma **Cantante** (`album_artist`) como fuente principal; normaliza `instrumental`/`INSTRUMENTAL` a `Instrumental` y solo usa `vocal_lead` legado como respaldo si `album_artist` está vacío. La columna **Voz** de la tabla y su ordenación también muestran `album_artist` primero (con residuo `vocal_lead` solo si falta).
- **Pruebas:** `kumbiaSoundExport.test.ts` actualizado (10 casos): `VOZ` usa `album_artist` aunque exista un `vocal_lead` distinto, normaliza `INSTRUMENTAL` y conserva el respaldo legado si falta `album_artist`. Frontend: **52 archivos / 372 pruebas**; Rust: 50. Verificado en app dev: pestaña **Avanzadas** sin la tarjeta Voz (tampoco aparece «Instrumental»), con el resto de secciones intactas y Cantante en General.

### ✨ Retroalimentación Animada al Aplicar Cambios en el Analizador de Discrepancias

- **Tarjetas aplicadas con animación de salida (`DiscrepancyAnalyzerModal.tsx`, `useDiscrepancyAnalyzerStore.ts`):** al aplicar con éxito una unificación de columna, una corrección de codificación (individual o **Auto-reparar Sugerencias**) o una limpieza de Mixed In Key (individual o **Limpiar Todos**), la tarjeta se colapsa y desvanece durante 300 ms (`grid-template-rows: 1fr → 0fr`, opacidad y `pointer-events`) y después desaparece de la lista. El elemento queda marcado como **resuelto** en el store (`resolvedClusterIds`, `resolvedEncodingIds`, `resolvedMikIds`) durante el ciclo de análisis actual, de modo que no reaparece al cambiar de pestaña ni al cerrar y reabrir el modal; los contadores de la cabecera, los badges de pestaña y el estado vacío lo reflejan (`0 discrepancias pendientes`, `(N resuelto(s))`). Un nuevo **Analizar discrepancias** limpia los resueltos y reevalúa la biblioteca. **Ignorar grupo** y los botones de ignorar avisos usan la misma animación de salida.
- **Errores visibles y animados:** si una escritura falla o es parcial (archivo bloqueado, permisos, etc.), la tarjeta permanece visible, se sacude 460 ms (`animate-card-shake`) con un anillo interior rosa y aparece un banner de error persistente `role="alert"` debajo de la cabecera con título, resumen, hasta 5 detalles `archivo: error` y botón para cerrarlo; ya no se usan `alert()` nativos bloqueantes en estos flujos. En fallos parciales se actualizan las pistas que sí se guardaron, se registra su acción en **Deshacer** y se indica cuántas se actualizaron y cuántas fallaron; la tarjeta se conserva para reintentar. **Deshacer** restaura además las tarjetas resueltas que correspondan (`resolvedRefs` en `UndoAction`).
- **Pruebas:** `useDiscrepancyAnalyzerStore.test.ts` añade un caso (4 en total) para resolver/restaurar elementos y su limpieza en un nuevo análisis. Frontend: **52 archivos / 371 pruebas**; Rust: 50. Verificación en app dev con biblioteca temporal de 4 MP3: unificación de **Cantante** (tarjeta `grid-rows-[0fr] opacity-0` a los 140 ms y ausente a los 900 ms), limpieza MIK y corrección de mojibake con el mismo comportamiento, fallo real por archivo bloqueado (`os error 32`) con sacudida + banner persistente y tarjeta conservada, y **Deshacer** restaurando la tarjeta MIK.

### 🧭 Barra Navegadora de Carpetas: Carpeta Destino Alineada Arriba

- **Corrección (`FolderQuickScrubber.tsx`):** al pulsar o arrastrar la barra navegadora lateral, `scrollToFolderFromY` llamaba a `onScrollToIndex(folder.virtualIndex, "center")`, dejando la carpeta destino centrada a media pantalla. Ahora usa `align: "start"`, por lo que la cabecera de la carpeta seleccionada queda en la parte superior de la tabla (justo bajo la fila de cabeceras de columnas), como se espera al navegar entre carpetas. Los botones **Ir al inicio** e **Ir al final** conservan sus extremos (`start`/`end`) y el tooltip flotante mantiene el conteo de temas, imágenes y letras. Verificado en app dev con la biblioteca de 6.865 pistas: al seleccionar **Grupo Celeste** en la barra, su cabecera queda en el borde superior del área de scroll (`targetTop − scrollerTop = 0`).

### 🎵 Reproducción Nativa de WMA/ASF en Windows

- **Causa:** el reproductor usa `HTMLAudioElement` del WebView2 (Chromium), que no incluye el códec Windows Media Audio; la reproducción directa por `asset` y el respaldo binario fallaban con `.wma`/`.asf`.
- **Decodificación nativa (`src-tauri/src/infrastructure/audio/`, `commands/library.rs`, `lib.rs`):** nuevo comando IPC **`decode_wma_to_wav`** que valida la ruta con la allowlist y el límite de 350 MB, y decodifica el WMA/ASF en Windows con **Windows Media Foundation** (incluido en Windows 10/11) a **WAV PCM 16 bits en memoria** (límite 256 MB de PCM). No usa ffmpeg ni binarios externos, no escribe archivos temporales y nunca modifica el audio ni los tags. Se añade la dependencia directa `windows` 0.62 (`Win32_Media_MediaFoundation` y `Win32_System_Com`).
- **Integración en reproducción (`src/services/audioSource.ts`, `src/stores/usePlayerStore.ts`, `src/lib/ipc.ts`):** `fetchDecodedWmaWavUrl` pide el WAV al backend y crea un `Blob` URL temporal (`audio/wav`) que se asigna al elemento de audio; `isWmaPath` reconoce `.wma` y `.asf`. El reproductor principal usa esa vía antes de `asset`, con token de petición para descartar decodificaciones obsoletas si se cambia de pista mientras tanto, y libera el blob anterior. El estudio de calibración también reproduce WMA/ASF con la misma decodificación (con guarda de pista activa). El ecualizador, la búsqueda, pausa, reanudación, duración y barra de progreso funcionan igual porque el elemento sigue recibiendo un WAV estándar.
- **Pruebas:** `infrastructure/audio/mod.rs` cubre la cabecera WAV PCM 16, validaciones y detección de extensiones, además de decodificar un WMA real de prueba (`src-tauri/tests/fixtures/tone-1s.wma`) con Media Foundation; `audioSource.test.ts` añade `isWmaPath`. Frontend: **52 archivos / 370 pruebas**; Rust: **50 pruebas**. Verificación real en app dev con la biblioteca de 6.865 pistas: `01 La caprichosa.wma` (Grupo Alfa de Progreso) reproducido con duración 4:51, avance de tiempo, pausa y reanudación, sin modificar el archivo.

### 🎨 Etiquetas del Explorador en Modo Claro y Respaldo de Marca en Producciones Discográficas

- **Etiquetas de portada legibles en modo claro (`ExplorerView.tsx`):** los badges superiores de las portadas ahora distinguen explícitamente tema claro y oscuro siguiendo la paleta que el Analizador de discrepancias usa en claro (fondo `-50`, texto `-700/800/900`, borde `-300`) y conservan intactos los colores oscuros actuales (`dark:`). En el carrusel y la portada principal: `LP`/otros `bg-amber-50 text-amber-900 border-amber-300 dark:bg-black/80 dark:text-amber-300 dark:border-amber-500/30`; `45` `bg-rose-50 text-rose-800 border-rose-300 dark:bg-red-950/90 dark:text-red-300 dark:border-red-500/40` (principal `dark:bg-rose-950/80`); `EP` `bg-purple-50 text-purple-800 border-purple-300`; `Cassette` `bg-cyan-50 text-cyan-800 border-cyan-300`; `CD` `bg-sky-50 text-sky-800 border-sky-300`; `TODO` `bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/90 dark:text-emerald-300 dark:border-emerald-500/40`. El chip de formato bajo la portada usa `bg-emerald-50 text-emerald-800 border-emerald-300` / `bg-rose-50 text-rose-800 border-rose-300` en claro (oscuro intacto) y las leyendas verdes de las tarjetas pasan a `text-emerald-700` en claro (`dark:text-emerald-400`). Causa raíz: las sobrescrituras globales de `index.css` (`bg-black/80`, `text-emerald-300`, `text-purple-300`, `text-sky-300`…) pisaban fondos y textos de badges que antes eran solo oscuros.
- **Logotipo circular de Kumbia Sound como respaldo de portada (`CoverArtImage.tsx`, `ExplorerView.tsx`):** nueva opción `fallback="kumbia-sound"` usada **solo** en las tarjetas del carrusel **Producciones Discográficas**. Si una producción no tiene portada incrustada (o la pista no existe o la imagen falla) se muestra el emblema circular de `assets/brand/kumbia-sound/kumbia-sound-logo-circular.png` sobre un disco oscuro con anillo rosa, independientemente del formato (`LP`, `45`, `EP`, `Cassette`, `CD`). Si hay portada, se sigue mostrando la original. La portada principal (panel de la producción), el respaldo histórico `45 RPM`/`💽` y los monogramas de iniciales (`ArtistPortrait` en «Toda la discografía» y otras secciones) quedan sin cambios. El logo se importa como recurso estático y solo vive en memoria: nunca se escribe ni incrusta en los archivos de audio ni modifica portadas o metadatos.
- **Pruebas:** nuevo `CoverArtImage.test.tsx` (3 casos: respaldo histórico por defecto, logo Kumbia Sound para LP y 45 sin portada y prioridad de la portada incrustada). Total frontend: **52 archivos / 369 pruebas**; Rust: 46. Verificación visual en app dev con 6.865 pistas: badges legibles en claro (p. ej. `LP` ámbar `rgb(120,53,15)` sobre `rgb(255,251,235)`), colores oscuros idénticos a los previos (`LP` ámbar `rgb(252,211,77)` sobre `rgba(0,0,0,0.8)`), logotipo en tarjetas sin portada y portadas reales conservadas.

### 🎨 Marca de Kumbia Sound: Carpeta Canónica y Logo en el Exportador

- **Carpeta de marca (`assets/brand/kumbia-sound/`):** se incorporan al repositorio los logos del canal de YouTube y la organización **Kumbia Sound** (distintos del icono de la app): emblema circular (`kumbia-sound-logo-circular.png`, 1024×983 transparente, y su versión HD `kumbia-sound-logo-circular-hd.png`, 4280×4112), logo institucional transparente (`kumbia-sound-logo-trans.png`, 1024×724) y variante con fondo burdeos (`kumbia-sound-logo.png`), con `README.md` que documenta origen, tamaños y usos. Proceden de `WEB Kumbia Sound/public/branding/` y `editor-video-kumbia/recursos canal/`.
- **Logo en el exportador (`ExportMetadataModal.tsx`):** la cabecera del modal **Exportar Metadatos para Kumbia Sound** muestra el emblema circular del canal en un recuadro oscuro de 48×48 px (`rounded-xl`, borde rojo tenue) que garantiza legibilidad en tema claro y oscuro; sustituye el icono genérico de hoja de cálculo.

### 📅 Filtro por Año o Intervalo y Exploración Flexible en el Explorador

- **Filtro inicial de año/intervalo (`YearRangeFilter.tsx`, `facets.ts`, `sessionState.ts`):** nuevo control al inicio del panel izquierdo, antes de **Navegar Por** y del resto de filtros, con dos campos numéricos exactos (desde/hasta), un deslizador de doble tirador estilo segmentación y botón **Limpiar**. Admite un año concreto (`1972`), intervalos (`1968–1974`) y límites abiertos; se guarda en `explorerSession.secondaryYearMin`/`secondaryYearMax`. Con el filtro activo, las pistas sin año válido quedan fuera; al cambiarlo se recalculan directorio, producciones, listado de canciones, estadísticas y opciones de todos los demás filtros.
- **Primer filtro intercambiable y filtros complementarios (`ExplorerView.tsx`, `facets.ts`):** **Navegar Por** funciona como primer criterio después del año (Grupos, Álbumes, Géneros, Cantantes, Años, Sellos, BPM, Camelot o Energía) y al cambiarlo ya no se borran el año ni los filtros activos; solo se limpia la entidad seleccionada. Se añaden los filtros complementarios **Grupo** y **Álbum** además de **Género**, **Década**, **Sello** y **Calificación**, todos combinables y con conteos contextuales calculados sobre el universo filtrado (incluido el año). El directorio y los selectores muestran solo opciones coherentes con los criterios activos: p. ej., con `1968–1974` y **Grupos** solo aparecen grupos con producción en el periodo, y al elegir un grupo los álbumes/géneros posteriores se restringen a ese grupo.
- **Switch de discografía completa del grupo (`ExplorerView.tsx`):** en el encabezado del carrusel, cuando hay filtro de año y la entidad activa es un **Grupo** o **Cantante**, aparece el switch **Mostrar también las demás producciones de este grupo** (o «de este cantante»). Desactivado (por defecto) muestra solo las producciones y pistas dentro del intervalo; activado ignora únicamente el filtro de año para la entidad activa y muestra toda su discografía (manteniendo los demás filtros), actualizando el contador de producciones, el listado y la tarjeta de discografía completa. El switch se reinicia al cambiar de entidad, de dimensión principal o de intervalo. El filtro de año sigue afectando al directorio global.
- **Pruebas:** `facets.test.ts` ampliado a 10 casos (año exacto, intervalo, límites abiertos y pistas sin año; combinación año + grupo + álbum con opciones dinámicas y multivalor) y nuevo `YearRangeFilter.test.tsx` (3 casos). Verificación visual y funcional en app dev con 6.865 pistas: rango `1968–1974` (31 cantantes/89 grupos), cambio de primer filtro a Álbumes y Géneros conservando año y filtro de Grupo, y switch de Los Destellos de 23 producciones/128 pistas a 45/246. Total frontend: **51 archivos / 366 pruebas**; Rust: 46.

### 🖼️ Corrección de Recorte en los Recuadros de Producciones del Explorador

- **Carrusel de producciones (`ExplorerView.tsx`):** el contenedor horizontal con `overflow-x-auto` no reservaba espacio interior para el escalado de las tarjetas (`hover:scale-[1.01]` y seleccionada `scale-[1.02]` + `ring-2`), por lo que el borde superior quedaba recortado bajo «Producciones Discográficas» y los bordes laterales/derecho se perdían en las esquinas. La fila añade ahora padding interior (`pt-2 px-1.5` en laptop, `pt-2 px-2` en monitor, conservando el `pb` existente) compensado con márgenes negativos equivalentes (`-mt-2 -mx-1.5/2`): el área de recorte del scrollport cubre la expansión de la tarjeta sin alterar la alineación de las tarjetas normales ni la altura total del bloque. El efecto de ampliación se conserva intacto. Verificado en 1024×720 y 1360×850, densidades laptop y monitor, temas claro/oscuro, con tarjetas en esquina izquierda y derecha seleccionadas y en hover.

### 📊 Estadísticas Ampliadas de Imágenes y Letras en la Cabecera

- **Modal de estadísticas ampliadas (`LibraryMetadataStatsModal.tsx`, `LibraryMetadataSummary.tsx`):** los indicadores `X con letra` e `Y con imagen` conservan su tarjeta rápida al pasar el cursor o enfocar, y ahora al hacer clic abren un modal con scroll (`createPortal`, cierre con Escape/fondo/botón) con resumen en tarjetas, barras de progreso y secciones separadas. Las tarjetas y listas usan contraste explícito en modo claro y oscuro.
- **Imágenes y portadas (`libraryMetadataStats.ts`):** el modal de imágenes muestra la cobertura de pistas, grupos y álbumes con listas de **más portadas pendientes** y **mayor cobertura** (hasta 10 cada una, con conteos de completos y pendientes), además del desglose por formato de publicación (`LP`, `45`, `EP`, `Mini LP`, `Cassette`, `CD` y otros valores explícitos): completos, pendientes, porcentaje y total. Solo cuenta álbumes con `release_format` incrustado y consistente (sin inferir formatos por el nombre); cada álbum se cuenta una sola vez y un álbum se considera completo cuando todas sus pistas tienen imagen. Los lados A/B de un single 45 se unen por prefijo numérico y no se duplican.
- **Letras (`libraryMetadataStats.ts`):** las estadísticas de letras excluyen por completo los géneros `Balada`, `Baion`, `Pandilla`, `Rock`, `Bolero` e `Instrumental` (comparación normalizada sin tildes ni mayúsculas). Cada pista se clasifica por su género principal (primer valor de `;`), evitando duplicar una misma pista en varios géneros. El modal muestra pistas evaluadas, con/sin letra, excluidas, géneros con el 100 %, géneros con menor porcentaje y géneros con mayor porcentaje (sin 100 %), con conteos `con letra / sin letra / total` y barras de progreso. Los contadores de los filtros `Con letra` / `Sin letra` siguen usando el total real de la biblioteca (`allWithLyrics`/`allWithoutLyrics`).
- **Pruebas:** `libraryMetadataStats.test.ts` ampliado a 9 casos (exclusión de géneros, género principal multivalor, álbumes por producción, formatos explícitos/contradictorios/ausentes, lados A/B unidos, normalización de formatos y listas vacías). Verificación visual en la app dev con 6.865 pistas reales (modal de imágenes y letras en claro/oscuro; hover conservado; 262 pistas excluidas de letras; LP 6/6 y 45 20/28 identificados).

### ⭐ Promedio de Estrellas en Carpetas de Álbum y Grupo

- **Indicador en cabeceras de carpeta (`TrackTable.tsx`, `FolderRatingSummary.tsx`, `grouping.ts`, `rating.ts`):** cada cabecera de álbum (`sub_header`) y de grupo (`mother_header`) muestra ahora un promedio de estrellas compacto con **una sola estrella ámbar** seguida del valor numérico a un decimal (`★ 5.0`, `★ 3.9`…). Si ninguna pista de la carpeta tiene valoración muestra una estrella en contorno y `Sin valoraciones`. El promedio del grupo se calcula sobre **todas las pistas valoradas del grupo y sus subcarpetas** (suma de valoraciones individuales / cantidad de pistas valoradas), no promediando promedios de álbumes; las pistas sin nota quedan fuera del denominador y se admiten medias estrellas.
- **Actualización reactiva:** el promedio se recalcula desde `tracks` al cambiar una valoración en el Inspector, por lo que las carpetas de álbum y la carpeta principal del grupo se actualizan sin recargar. `calculateRatingAverage` en `lib/rating.ts` centraliza la fórmula ponderada y se prueba con el ejemplo 10×5 + 20×3 + 5×4 = 3.7 (no 4.0).
- **Pruebas:** `FolderRatingSummary.test.tsx` (3 casos: sin valoraciones, una estrella con 4.3 y singular) y 2 casos nuevos en `rating.test.ts`. Total frontend: **50 archivos / 361 pruebas**; Rust: 46.

## [0.12.0] - 2026-12-31

### 🧭 Analizador de Discrepancias: Análisis Manual, Ignorados Persistentes y Rediseño Claro/Oscuro

- **Análisis bajo demanda (`useDiscrepancyAnalyzerStore.ts`, `DiscrepancyAnalyzerModal.tsx`, `discrepancyService.ts`):** al abrir el analizador se muestra el último snapshot disponible (si no hay ninguno y hay pistas, se genera el análisis inicial una sola vez). Cambiar de columna, cerrar/reabrir el modal, cambiar de pestaña o modificar metadatos ya no recalcula los resultados. El botón **Analizar discrepancias** de la cabecera ejecuta un ciclo nuevo con los metadatos actuales, actualiza el snapshot de las 7 columnas, caracteres corruptos y Mixed In Key, limpia los ignorados y muestra la hora del último análisis, el estado `● al día` / `● metadatos cambiados` y un banner cuando la biblioteca cambió desde el último análisis. Los clústeres usan ahora un `id` estable (`buildDiscrepancyClusterId`) basado en la columna y el conjunto ordenado de variantes.
- **Ignorar persistente durante el ciclo:** **Ignorar grupo** (y las advertencias de codificación/Mixed In Key) viven en el store global y se conservan al cambiar de columna, cerrar y reabrir el modal o cambiar de pestaña principal; solo se reinician con **Analizar discrepancias**. Ignorar no modifica ni escribe metadatos; el estado vacío distingue «Metadatos Impecables» de «Grupos ignorados en este análisis».
- **Rediseño visual (`DiscrepancyAnalyzerModal.tsx`):** cada grupo es una tarjeta `rounded-2xl` con borde, sombra y cabecera sombreada propia; dentro, **Paso 1** (panel neutro con acentos esmeralda y selección verde) y **Paso 2** (panel azul cielo tenue con borde propio) quedan separados como unidades independientes, y el resumen/acción va en una barra aparte. Se corrigieron los contrastes en ambos temas: badge de grupos con variantes y de pistas legibles, razones en ámbar claro/oscuro, chip de variante canónica verde nítido frente a la variante a reemplazar en naranja/ámbar, botones **Ignorar grupo**, **Deshacer**, pestañas y estados vacíos legibles; la barra de columnas envuelve en varias filas para mostrar todas las categorías sin scroll horizontal.
- **Pruebas:** nuevos `discrepancyService.test.ts` (2 casos: id estable y agrupación) y `useDiscrepancyAnalyzerStore.test.ts` (3 casos: snapshot completo, persistencia/limpieza de ignorados y análisis inicial único). Verificación manual en la app dev con 6.865 pistas reales y una carpeta temporal de 4 pistas: análisis inicial, edición de género sin autoactualización, ignorar 2 grupos, cambio de columna, pestaña principal y reapertura, reanálisis y revisión visual en claro/oscuro. Total frontend: 49 archivos / 353 pruebas; Rust: 46.

### ⭐ Medias Estrellas en la Clasificación (0.5 a 5)

- **Selector de media estrella (`RatingStars.tsx`, `MetadataEditor.tsx`, `rating.ts`):** cada una de las 5 estrellas del bloque **Clasificación** se divide en dos mitades clicables: la izquierda marca media estrella (`0.5`, `1.5`, `2.5`…) y la derecha la estrella completa (`1`, `2`, `3`…). El relleno ámbar muestra media estrella recortada al 50 %, el contador muestra `3.5/5` (o `—/5` si hay notas distintas sin tocar), y los tooltips/aria usan texto natural (`Marcar 3 estrellas y media`, `Marcar Media estrella`). Se conservan `● PENDIENTE`, `‹varios valores›`, **Limpiar** y la edición en lote; clic repetido en el valor activo quita la clasificación.
- **Persistencia exacta (`metadata.rs`, adaptadores de tags, `bindings.ts`, `useLibraryStore.ts`, `useStatsStore.ts`):** `rating` pasa a `Option<f32>` / `number` normalizado en pasos de 0.5. En ID3 (MP3/WAV/AIFF/WMA) `TXXX:RATING` guarda la media estrella (`"3.5"`) y `POPM` conserva la escala Windows redondeada (`1/64/128/196/255`); si un programa externo modifica `POPM`, prevalece ese cambio sobre un texto obsoleto. FLAC/M4A escriben `RATING` como texto exacto (`"4"` o `"3.5"`), leen `FMPS_RATING` 0–1 como respaldo y WMA lee `WM/SharedUserRating` o el ID3 embebido. `0` limpia todos los tags de clasificación.
- **Tabla y Explorador (`TableColumns.tsx`, `TrackTable.tsx`, `ExplorerView.tsx`, `facets.ts`):** la columna **Estrellas** y la insignia del Explorador muestran `4.5`, el orden es numérico y `autoFitColumn` mide el texto real. El selector **Calificación** añade `4 estrellas y media`, `3 estrellas y media`, `2 estrellas y media`, `1 estrella y media` y `Media estrella` con conteos contextuales; **Favoritas (4★ o más)** agrupa 4, 4.5 y 5 estrellas.
- **Pruebas:** nuevo `rating.test.ts` (5 casos, incluida la alternancia de selección) y `RatingStars.test.tsx` (3 casos: 10 zonas clicables, relleno de `3.5` y `0.5`), `facets.test.ts` (filtros y conteos con medias estrellas), `TableColumns.test.ts` (celda `4.5`), `metadata.rs` (normalización, POPM redondeado y parseo de textos) y `tags::rating_tests` (4 casos de lectura/escritura/limpieza ID3), además del caso de media estrella en `id3_adapter`. Total frontend: 47 archivos / 348 pruebas; Rust: 46 pruebas.

### 📏 Divisores de Columna Siempre Visibles para Ajustar el Ancho

- **Línea divisoria en cabeceras (`TrackTable.tsx`):** cada columna muestra ahora una línea vertical tenue pero identificable en su borde derecho (`slate-400/60` en modo claro, `white/25` en modo oscuro). Al pasar el cursor o arrastrar se resalta en esmeralda de 2 px (`emerald-500` / `emerald-400`). El área de agarre mide 10 px centrados en el límite de la columna para redimensionar más rápido; se conservan el doble clic para autoajustar, el clic para ordenar y el arrastre para reordenar.

### 💬 Notas de Actualización en Texto Plano

- **Diálogo de nueva versión (`appUpdater.ts`, `App.tsx`):** antes de mostrar las notas de `latest.json` se convierten a texto plano legible: se eliminan encabezados `#`, negritas/`**`, backticks, viñetas markdown, enlaces markdown y emojis; los títulos quedan en mayúsculas, las viñetas usan `•` y los enlaces se muestran como `texto (url)`. Se omite el título repetido `KumbiaTag vX` porque el diálogo ya indica la versión disponible. El aviso y los botones **Actualizar ahora / Más tarde** se conservan.
- **Pruebas (`appUpdater.test.ts`):** 4 casos nuevos para notas markdown reales, listas numeradas/blockquotes/tareas, notas vacías y texto plano sin marcas. Total frontend: 45 archivos / 339 pruebas.

## [0.11.0] - 2026-12-28

### 🧹 Rediseño de Metadatos, Exportación Preservada y Navegación Estable

**Nuevas mejoras**
- **Pestaña General despejada (`MetadataEditor.tsx`):** cada metadato ocupa su propia fila (Título, Cantante, Grupo, Álbum, Año, Sello Discográfico, Catálogo, Género, Compositor, Director Musical, Letra y Comentario); solo **Pista # / Total** y **BPM / Key / Energía** comparten línea. Se ampliaron los espaciados verticales, el formulario admite scroll y el botón de limpieza de cada `Input` reserva `pr-9` para no solaparse con el texto.
- **Letras y comentarios con jerarquía propia:** tarjetas `p-3` con cabecera de estado (`‹varios valores›`, `● PENDIENTE`), barra de herramientas separada (`Cargar .txt / .lrc`, `Expandir`, `Calibrar letra`, `Limpiar MIK`, `Limpiar`) y áreas de texto más grandes (`rows={7}` / `min-h-[176px]` para letra; `rows={5}` / `min-h-[128px]` para comentario, redimensionables verticalmente). Se conservan todas las funciones existentes.
- **Pestaña Avanzadas reorganizada y sin duplicados:** se eliminaron de Avanzadas los campos que ya se editan en General (Nombre del Álbum, Año Prensaje, Catálogo Físico, Sello Editor, Pista Número, Título, Grupo Intérprete, Género/Subgénero, BPM, Tono Camelot y Comentarios). Avanzadas queda para **formato de soporte, banderas de edición, Lado Físico, Voz líder, Compositor Real, Crédito Soporte, Duración de solo lectura, banderas especiales 45/Álbum (con LP relacionado y single origen), catálogo original de reedición y Nota para el Agente**. Un aviso superior indica que los datos generales se editan en General. El cambio de pestaña reinicia el scroll del inspector al inicio.

**Correcciones**
- **Contexto de navegación al limpiar la búsqueda (`TrackTable.tsx`, `navigationAnchor.ts`):** la causa raíz era que al filtrar la lista se reducía su altura, el navegador recortaba `scrollTop` y al limpiar la búsqueda la tabla quedaba arriba y perdía la referencia de carpeta. Ahora se captura el elemento virtual visible (cabecera de carpeta o pista) y el desplazamiento interno mientras no hay búsqueda, se conserva durante una o varias búsquedas consecutivas y se restaura exactamente al limpiar. La selección de pistas no se toca.
- **Barra lateral de carpetas sincronizada (`FolderQuickScrubber.tsx`):** recibe la referencia viva del contenedor de scroll, recalcula el progreso al cambiar la lista virtual, limpia tooltips obsoletos, usa `scrollToIndex(..., "center")` al arrastrar para que la carpeta destino coincida con el cursor y lleva los botones **Ir al inicio / Ir al final** a los extremos reales de la lista.
- **Etiqueta de exportación corregida (`ExportMetadataModal.tsx`):** el texto informativo decía 32 columnas; el contrato real es de **31 columnas**.

**Cambios internos y compatibilidad**
- **Exportación intacta:** `KUMBIA_SOUND_HEADERS` y `generateKumbiaSoundCsv` no cambian; el CSV UTF-8 (31 columnas) sigue leyendo los campos generales y los exclusivos de Avanzadas por los mismos nombres y orden. `kumbiaSoundExport.test.ts` verifica la lista exacta de encabezados y el mapeo de una pista completa con campos de ambas pestañas.
- **Pruebas:** 45 archivos / 335 pruebas frontend; 41 pruebas Rust.

### ⚖️ Ajuste de Pesos en Afinidad Musical de Álbumes

- **Nuevos pesos (`entityAffinity.ts`):** en la afinidad entre álbumes, **Época** sube de 10 % a **15 %** y **Sello** baja de 15 % a **10 %**. El resto de pesos se mantiene (Géneros 40 %, Cantante 20 %, Grupo 10 %, BPM 5 %) y el total sigue siendo 100 %. Los chips de la cabecera y las puntuaciones se recalculan automáticamente con estos valores.
- **Pruebas (`entityAffinity.test.ts`):** la prueba de pesos del álbum verifica explícitamente Sello = 10 % y Época = 15 %.

### 🎵 Afinidad Musical con Portadas, Tarjetas Ampliadas y Coincidencias Explicadas

- **Portada en tarjetas de álbumes (`DominantCoverThumb.tsx`, `dominantCover.ts`):** en **Afinidad Musical**, si el álbum afín tiene carátula se muestra su miniatura; si no, se conserva el monograma de iniciales. Cuando los archivos del álbum tienen varias portadas se usa la **más repetida**, calculada por el nuevo comando IPC `read_dominant_cover_thumbnail` (`tags.rs`, `cover_thumb.rs`): lee las carátulas de las pistas con imagen, cuenta sus hashes FNV-1a y devuelve la miniatura JPEG 256 px cacheada de la más frecuente (empate: primera ruta). El frontend deduplica peticiones y memoriza por conjunto de rutas.
- **Tarjetas más grandes (`ExplorerView.tsx`):** las tarjetas pasan a `rounded-2xl` con `p-4 sm:p-5` y portada/monograma de 64–96 px según perfil; la grilla usa una columna hasta `2xl` (dos columnas en pantallas muy anchas); la puntuación se muestra en insignia y se añade el bloque **Qué comparten**.
- **Definición y explicación de afinidad (`entityAffinity.ts`, `affinityPresentation.ts`):** la cabecera explica que cada entidad se compara pista a pista con la activa mediante un promedio ponderado y muestra los pesos de la vista como chips con descripción (`Géneros 40 %`, `Cantante 20 %`, etc.). Cada tarjeta lista los valores compartidos: géneros, cantante, grupo, sello, época promedio (Δ años) y BPM promedio (Δ), además de álbumes si el tipo los pondera. El resultado de afinidad expone `sharedSingers`, `sharedGroups`, `sharedAlbums` y promedios de año/BPM.
- **Pruebas:** nuevos casos en `affinityPresentation.test.ts` (4), `entityAffinity.test.ts` (2), `dominantCover.test.ts` (4) y Rust `cover_thumb` (1). Total frontend: 44 archivos / 328 pruebas; Rust: 41.

### 📊 Resumen de Cobertura de Letras e Imágenes en la Cabecera

- **Contadores en la cabecera (`HeaderToolbar.tsx`, `LibraryMetadataSummary.tsx`):** junto al total `N pistas` se muestran ahora `X con letra` (azul cielo) e `Y con imagen` (ámbar), calculados con la misma regla que los filtros `Con letra` y `Con carátula` (`has_lyrics`/texto inline y `has_cover`/`cover_base64`). En pantallas menores que `lg` el resumen se oculta para no saturar la barra.
- **Detalle al pasar el cursor o enfocar (`role="tooltip"`):**
  - **Letras:** `X de N pistas (P %)` y los 5 géneros con menor porcentaje de pistas con letra, mostrando `P % (con letra/total)`; se omiten los géneros con cobertura completa y se ordena por menor proporción, luego por más pistas sin letra y nombre.
  - **Imágenes:** `Y de N pistas (P %)` y los 5 grupos (`artist`) con más pistas sin imagen, mostrando `N sin imagen (de total)` ordenados por cantidad descendente.
  - Las pistas sin género o sin grupo se agrupan como `Sin género` / `Sin grupo`; los campos multivalor (`;`) cuentan en cada valor. Botones y tarjetas adaptados a tema claro y oscuro.
- **Lógica pura y pruebas (`libraryMetadataStats.ts`, `libraryMetadataStats.test.ts`):** 5 casos nuevos; `HeaderToolbar` reutiliza el mismo cálculo para los conteos de los filtros. Total frontend: 42 archivos / 318 pruebas.

### 🎚️ Barra de Progreso con Contorno de Alto Contraste en la Consola MusicBee

- **Riel y contorno (`MusicBeeBottomPlayer.tsx`):** la barra de progreso de la consola inferior ahora tiene un área de clic de 12 px con un riel centrado de 8 px (10 px al pasar el ratón), borde de 2 px **azul cielo** (`sky-600` en modo claro, `sky-400` en modo oscuro), resplandor azul en oscuro, fondo `slate-200`/`slate-800` y relleno degradado esmeralda. Así se distingue el tramo pendiente y el avanzado incluso en fondos oscuros.
- **Tirador y búsqueda:** el tirador circular blanco con borde azul cielo queda siempre visible en la posición actual (crece al hover) y se conserva el clic para adelantar/retroceder, el tooltip de tiempo y el título con la hora actual/total. Sin cambios en la lógica de reproducción.

### ⭐ Columna «Estrellas» en la Tabla del Editor

- **Nueva columna (`TableColumns.tsx`):** columna **Estrellas** (`rating`) entre **Energía** y **Formato** que muestra una insignia ámbar con estrella y el número de estrellas (1–5) guardado en cada pista; las canciones sin clasificación dejan la celda vacía (sin `-`). El tooltip y `aria-label` indican `Clasificación: N de 5 estrellas`. Es ordenable, reordenable, ocultable y se autoajusta como las demás.
- **Migración de columnas guardadas (`TrackTable.tsx`):** los órdenes guardados (`kumbia_tag_column_order_v4`) reciben `rating` después de `energy_level`; la marca `kumbia_tag_rating_col_v1` añade la columna a las columnas visibles existentes una sola vez. `autoFitColumn` contempla el ancho de `★ N`.
- **Pruebas (`TableColumns.test.ts`):** 3 casos nuevos (posición y etiqueta, número visible con 4★ y celda vacía con `undefined`/`0`). Total frontend: 41 archivos / 313 pruebas.

### ⭐ Corrección Visual del Recuadro de Clasificación en el Inspector

- **Título y estrellas sin solapamiento (`MetadataEditor.tsx`):** en el bloque **Clasificación** de la pestaña General, la cabecera (icono, título, `‹varios valores›`, `● PENDIENTE`) y el contador `N/5` ocupan ahora su propia fila; las 5 estrellas y el botón **Limpiar** (o la leyenda `Sin clasificar`) van en una segunda fila. Antes, en el ancho estrecho del Inspector, el grupo de estrellas se dibujaba encima del título y del estado. La nota descriptiva conserva su texto con interlineado relajado.

### 📖 README Convertido en Carta de Presentación de KumbiaTag

- **Nueva portada del repositorio (`README.md`):** reemplazado el antiguo inicio rápido por una presentación oficial con logo, insignias reales, misión, problema que resuelve, propuesta de valor, características por módulo, guía de uso paso a paso, tabla de atajos, stack tecnológico real, instalación para usuarios, entorno de desarrollo desde cero, estructura del proyecto, estado/limitaciones, preguntas frecuentes, documentación, créditos y licencia.
- **Capturas auténticas de la v0.10.0:** añadidas en `docs/assets/readme/` (logo y pantallas reales del Editor con el Inspector, el Explorador con la Canción de referencia y el filtro de Calificación, el Estudio de Calibración y el Ecualizador de 20 bandas). Enlazadas con rutas relativas y optimizadas para GitHub.
- **Precisión técnica:** documentados los formatos realmente soportados (incluido WMA básico y la exclusión de OGG/Opus), la escritura de calificación en MP3 vs. FLAC/M4A, LRCLIB opcional, actualizador firmado, límites de la ventana de calibración y el estado descartado de `tools/lyrics-companion`. No se modificó el código de la aplicación ni la versión (`0.10.0`).

### 📜 Reglas de Versionado y Registro Continuo de Cambios

- **Sin subida automática de versión:** aunque se hagan varios cambios o funcionalidades, la versión solo se sube cuando el propietario lo pide expresamente; prohibido adelantarla por iniciativa propia (`AGENTS.md`, `docs/07-gestion/git.md`, skill `kumbia-git`).
- **Registro continuo:** cada cambio pequeño se anota de inmediato en `[Unreleased]` de este changelog para saber qué trae la próxima versión cuando se decida subirla.
- **Release obligatoria al subir versión:** pedir subir versión implica sincronizar manifiestos, verificar, commitear/pushear, compilar el instalador firmado, generar `latest.json` y publicar y verificar la GitHub Release con el instalador, `.sig` y `latest.json`; el procedimiento queda reforzado en `docs/05-entorno-y-operacion/despliegue.md` §4.

## [0.10.0] — 2026-12-21

### ⭐ Clasificación por Estrellas Persistente y Filtro de Favoritas en el Explorador

- **Estrellas movidas al Inspector (`MetadataEditor.tsx`, `MusicBeeBottomPlayer.tsx`, `usePlayerStore.ts`):** se retiran de la consola inferior y se añade el bloque **Clasificación** en la pestaña General del Inspector: 5 estrellas clicables, limpieza con clic repetido o **Limpiar**, estado `● PENDIENTE` y edición en lote con `‹varios valores›`.
- **Metadato real (`metadata.rs`, adaptadores de tags, `bindings.ts`, `useLibraryStore.ts`):** nuevo campo `rating` 1–5. En MP3/WAV/AIFF se guarda como `POPM` con la escala de Windows (1/64/128/196/255), por lo que aparece como **Clasificación** en las propiedades de Windows Explorer (verificado con el shell real); FLAC usa `RATING`, M4A `----:com.apple.iTunes:RATING` y WMA lee `WM/SharedUserRating`/ID3. `0` elimina la clasificación.
- **Filtro y vista en el Explorador (`facets.ts`, `ExplorerView.tsx`):** nueva faceta **Calificación** con `Todas`, `Favoritas (4★ o 5★)`, `5`, `4`, `3`, `2`, `1` y `Sin clasificación`, con conteos contextuales combinables con Género/Década/Sello; las pistas clasificadas muestran una insignia `★ N` junto al título. Detalle en `DEC-074`.

### 💿 Álbumes Completos al Navegar por Grupo, Cantante o Álbum en el Explorador

- **Corrección de producciones partidas (`grouping.ts`, `ExplorerView`):** al navegar por **Grupos**, un LP con temas acreditados con distintos `album_artist` (p. ej. «Reviviendo lo Máximo» de Grupo Celeste: 3 temas con Alfonso Escalante y 9 con Carlos Yap) se partía en dos producciones y solo mostraba una parte. `buildReleaseDiscKey` usa ahora la entidad activa como alcance cuando se navega por Grupo/Cantante/Álbum y conserva el intérprete secundario solo en facetas generales; los 45 con cantantes distintos en cada lado también se unen. Detalle en `DEC-073`.

### 🛠️ Desarrollo: Vite Aislado en `127.0.0.1` para Evitar el Error 431

- **Servidor de desarrollo (`vite.config.ts`, `tauri.conf.json`):** Vite escucha y Tauri carga `http://127.0.0.1:1420` en lugar de `http://localhost:1420`. Así el dev server no recibe la cookie jar compartida de `localhost` (común a todos los puertos/proyectos), que podía superar el límite de cabeceras de Node y devolver `431 Request Header Fields Too Large` / `HPE_HEADER_OVERFLOW`. No afecta a la build ni a la app instalada.

### 🔎 Coincidencias de Letras Atómicas por Canción en el Explorador

- **Sustitución del detector global (`lyricMatching.ts`, `useLyricReferenceMatches.ts`, `LyricMatchesView`):** la subpestaña `Versiones (Letras)` ya no agrupa toda la biblioteca en conglomerados globales. Ahora compara la letra de una sola canción de referencia (pista activa del reproductor o, sin ella, selección única del Editor) contra el resto de pistas con letra, con umbral del 45 % de palabras clave y orden por similitud. Sin referencia válida no se ejecuta búsqueda; si la referencia no tiene letra se avisa y se ofrece abrirla en el Editor. Carga las letras bajo demanda en lotes de 16 con caché en memoria y ofrece búsqueda de filtrado y **Editar en Lote**. Detalle en `DEC-072`.

### 🧭 Contexto de la Canción Activa en el Explorador

- **Navegación contextual (`lyricsReference.ts`, `trackContext.ts`, `ExplorerView`):** al entrar al Explorador con una canción sonando (o una pista seleccionada en el Editor si el reproductor está vacío), se abre automáticamente su contexto musical: Álbum si existe y, si no, Grupo o Cantante; si ya se estaba viendo una entidad que contiene la pista, se selecciona su producción. Un destino explícito de la barra MusicBee o de metadatos tiene prioridad. Cambiar de pestaña no altera la reproducción.
- **Barra «Canción de referencia» e insignia `Referencia`:** franja superior con la pista de referencia, su origen (`En reproducción`, `Canción activa` o `Selección del Editor`) y botones `Álbum`, `Grupo`, `Cantante` y `Coincidencias`; la fila de la pista en la tabla se resalta con la insignia `Referencia`. Detalle en `DEC-071`.

### 🎭 Monogramas y Respaldo de Imágenes en el Explorador

- **Entidades sin fotografía (`EntityMonogram`, `entityMonogramUtils.ts`):** cantantes, grupos, sellos, géneros y demás entidades muestran sus iniciales sobre un degradado tonal determinista con contraste alto en modo claro y oscuro, en lugar de un icono de imagen rota. `ArtistAvatar` y `ArtistPortrait` dejan de usar carátulas ajenas para estas entidades (solo Álbumes conservan la portada como respaldo) y cualquier imagen que falle al cargar cae al monograma. Las tarjetas de Afinidad Musical reutilizan el mismo monograma. Detalle en `DEC-070`.

### 🎚️ Volumen y Detener en el Estudio de Calibración

- **Transporte del estudio (`CalibrationTransport.tsx`, `useCalibrationAudio.ts`):** se añade un botón **Detener** que pausa y vuelve al inicio de la pista, y un control de **Volumen** (silencio/restaurar, deslizador 0–100 % y porcentaje) sobre el `HTMLAudioElement` propio del estudio. Aplica igual en la vista integrada y en la ventana independiente. Documentado en `pantallas.md` §7.5.

### 🎤 Compañero de Transcripción de Letras (borradores `.lrc`)

- **Nueva herramienta externa en `tools/lyrics-companion/`:** CLI en Python (`procesar_letras.cmd`) que recorre carpetas de música y genera borradores `.lrc` sincronizados con Demucs + `faster-whisper` en español (vocabulario de cumbia peruana) y GPU CUDA. No toca nunca el audio ni sus tags.
- **Opciones:** `--solo-listar`, `--forzar`, `--sobrescribir`, `--sin-separar`, `--limite N` y `--modelo` (por defecto `large-v3`). Estado reanudable en `%LOCALAPPDATA%\KumbiaTag\lyrics-companion\estado.json` con estados `hecho`, `sin_voz`, `sin_texto`, `omitido_letra`, `omitido_lrc` y `error`; los temporales se borran por pista.
- **Instalación y revisión:** `instalar.ps1` verifica Python 3.10+, FFmpeg y CUDA, crea `.venv` e instala `requirements.txt`. El borrador se abre en el Estudio de Calibración en modo *Ajuste fino* y, tras corregir y guardar en el tag, la pista pasa a omitirse. Incluye `README.md` con uso, estados y criterios de la Fase 0.
- **Fase 0 (2026-12-19):** dependencias fijadas a PyTorch 2.11.0 CUDA 12.8 y `av` 18.1.1, y registro de las DLL de CUDA de `torch/lib` para CTranslate2 en Windows. Prueba real con 10 pistas: 10 `.lrc` en 138,6 s (≈ 14 s/pista), SHA-256 del audio intacto, reanudación y protección de `.lrc` ajeno verificadas, y formato aceptado por `parseLrc`. Calidad aprovechable en MP3 y FLAC 44,1/16, pero incompleta en varias FLAC 96/24 y WAV porque el `vad_filter` de Whisper descarta tramos cantados; conviene corregirlo antes de lanzar la biblioteca completa. Detalle en `tools/lyrics-companion/README.md`.
- **Correcciones de la revisión final (2026-12-19):** VAD configurable con valor por defecto relajado y opción `--sin-vad` (A/B documentado en el README); conservación de la propiedad del `.lrc` tras regrabar el tag; estado con bloqueo exclusivo, `fsync` y renombrado de `estado.json.corrupt-<marca>` ante JSON o UTF-8 inválidos; borrador propio borrado omitido hasta `--forzar`; tiempos máximos para FFmpeg/Demucs, registro de fallos de separación y aborto del lote tras 3 pistas seguidas sin separar. `pytest`: 64 pruebas en verde.
- **Endurecimiento previo al lote (2026-12-19):** escritura atómica del `.lrc`; barrido de temporales huérfanos `kt-letras-*` de más de 6 h; aviso «ya cubierto por `Tema.lrc`» cuando dos audios comparten nombre base con distinta extensión; un `omitido_letra` antiguo ya no bloquea si el audio se regrabó sin letra; refresco de estado conserva `alignment`; `requirements.txt` con versiones exactas de la Fase 0. `pytest`: 72 pruebas en verde.
- **Piloto y descarte (2026-12-19):** ensayo real en `Grupo Celeste` y `Sonido 2000 de Tarapoto` (115 pistas, 103 borradores, 12 `sin_voz`, 0 errores, audio intacto) y prueba de `--sin-vad` en *1980 - El Mensaje Tropical* (resultados mixtos con texto inventado). El propietario **descartó la función**: corregir los borradores cuesta casi lo mismo que escribir la letra a mano. Se eliminaron los 103 `.lrc` generados y el estado local; el código queda en `tools/lyrics-companion/` como referencia. Ver `DEC-069`.

### ⚡ Reproducción Inmediata de FLAC y WAV en la App Instalada (v0.9.9)

- **Causa:** la CSP de producción solo permitía `https://asset.localhost`; en Windows `convertFileSrc` usa `http://asset.localhost`, así que el audio directo se bloqueaba y la app leía el archivo entero por IPC antes de sonar (rápido en MP3 de 6 MB, lento en FLAC de 57–96 MB y WAV de 30 MB).
- **Corrección:** se añade `http://asset.localhost` a `media-src`/`img-src`. El audio vuelve a transmitirse directo desde el disco en todos los formatos.
- **Medido en la build instalada:** MP3 169 ms · FLAC 44.1/16 214 ms · FLAC 96/24 (96 MB) 251 ms · WAV 181 ms; los 12 FLAC de *1987 - Mensaje de Amor* arrancan en 238–577 ms. Detalle en `DEC-068`.

### 🐛 Guardado WAV Tolerante a Archivos Desalineados (v0.9.8)

- **El caso de `E:\Musica\Cumbia Peruana`:** algunos WAV guardados con versiones anteriores traían el chunk de metadatos sin su byte de relleno (tamaño declarado par, payload impar), dejando el resto del archivo desalineado 1 byte: Windows los mostraba en blanco y guardarlos de nuevo podía fallar.
- **Corrección:** el escritor WAV detecta esa cola malformada, la descarta de forma segura y reescribe el archivo en formato correcto (`fmt → id3 → data → LIST/INFO`), conservando el audio byte a byte. Un guardado normal de esos archivos basta para que Explorer vuelva a mostrar título, artista, álbum, género, año y pista.
- Detalle en `DEC-067`.

### 🐛 WAV Iguales en Windows Explorer + Tooltip del Salto entre Carpetas (v0.9.7)

- **WAV interoperable:** al guardar un `.wav`, el tag ID3 se incrusta antes de los datos de audio y se regenera el `LIST/INFO` con los mismos valores (acentos correctos en cp1252). El Explorador de Windows muestra ahora lo mismo que la app (título, artista, álbum, género, año, pista). El audio no se toca. En archivos ya guardados antes, basta un guardado normal para que Explorer se sincronice.
- **Salto entre carpetas siempre en pantalla:** la píldora con el nombre de la carpeta al deslizar la barra rápida ya no se sale por abajo ni por la derecha al llegar al final.
- Detalle y diagnóstico en `DEC-066`.

### 📊 Tabla del Editor: Cabeceras, Director y Arrastre (v0.9.6)

- **Cabeceras en mayúscula, negrita y centradas** en todas las columnas (`ARCHIVO`, `CANTANTE`, `TÍTULO`, `BPM`…), con la flecha de ordenación junto al nombre.
- **Nueva columna «Director»** (director musical) justo después de *Compositor*; aparece automáticamente también en instalaciones que ya tenían columnas guardadas.
- **Reordenar arrastrando:** agarra una cabecera y muévela; la columna destino se resalta en verde mientras arrastras. Un clic sin arrastrar sigue ordenando los datos, y el menú de clic derecho conserva ojo/orden por flechas.
- **Etiquetas del inspector en teal:** los títulos de metadato (Título, Cantante, Director Musical…) destacan en negrita tanto en modo claro como en oscuro, sin confundirse con los campos.

### 🖼️ Segundo Lote de Sellos Precargados (v0.9.5)

- **14 logos nuevos:** Arco Iris, Continental, Dilama, Dispasa, DOXA, Estrella Record, Imsa, PEMO, PSA, Producciones Markahuasi, Rey Record, Rocío, Rosa Record y Trebol Record. El lote de sellos queda en **56 de 202** (607 KB en WebP).
- **Renombres al emparejar:** variantes de archivo con sufijo (`#1`/`#2`, `NF Continental`, `Producciones Rocio`, `Rosa Records`) se renombraron a la clave exacta del inventario antes de procesar.
- Vocalistas y grupos siguen en espera de su primer lote (`inbox/singers/`, `inbox/groups/`).

### 🔁 La Última Biblioteca se Carga Sola al Abrir

- **Arranque sin pasos manuales:** al abrir la app se recarga la última carpeta usada, sin volver a elegirla. La ruta se recuerda en el perfil del WebView2 (`kumbiatag_last_library_path`).
- **Aviso si desapareció:** si la unidad está desconectada o la carpeta se movió, aparece el banner *«Biblioteca no encontrada»* con la ruta y un botón **Elegir carpeta**; no se intenta escanear una ruta inexistente.
- **Se olvida sola si falla:** la ruta se guarda al intentar cargar y se descarta si la carga falla, para no repetir una ruta rota en cada arranque. Nuevo comando `library_path_exists` y 8 pruebas en `lastLibrary.test.ts`.

### 🖼️ Vocalista y Grupo, Cada Uno con su Foto (v0.9.4)

- **Separación total:** las imágenes precargadas de vocalistas (`inbox/singers/`, `cantantes.csv`) y de grupos (`inbox/groups/`, `grupos.csv`) son lotes independientes; un vocalista y su grupo nunca comparten foto, ni siquiera si se llaman igual.
- **Fotos subidas también separadas:** la foto que cada usuario sube para un vocalista no aparece en su grupo ni al revés. Las fotos guardadas antes de este cambio se siguen mostrando (compatibilidad) hasta que se sube una nueva para ese elemento.
- Corrección de la guía de entrega: el antiguo `inbox/artists/`/`top-artistas.csv` queda sustituido por las dos carpetas e inventarios anteriores.

### 📦 Instalador con Dependencias Automáticas (v0.9.3)

- **Comprueba e instala lo que falta:** durante la instalación, el asistente verifica el runtime de **WebView2** y el **Visual C++ Redistributable 2015-2022 (x64)**; lo que falte se instala en el mismo proceso (puede aparecer la confirmación de Windows). Si ya está todo, no instala nada extra.
- **Instalador más grande a propósito:** 28,17 MiB (el redistribuible de VC++ empaquetado). A cambio, una PC limpia queda lista de una sola vez. Las actualizaciones automáticas reutilizan este instalador, así que la comprobación se repite en cada una.
- **Recompilar:** si falta `src-tauri/resources/vc_redist.x64.exe` (ignorado por git), se obtiene con `scripts/descargar-vcredist.ps1` (descarga oficial de Microsoft con firma verificada). Ver `DEC-063`.

### 🔄 Actualizaciones Automáticas (v0.9.1)

- **La app se actualiza sola:** al abrir, avisa si hay una versión nueva en GitHub Releases y la descarga e instala verificando su firma, sin reinstalar a mano. Botón manual **Configuración → Actualizaciones** con progreso de descarga.
- **Transición única:** las copias v0.9.0 no llevan el actualizador; necesitan instalar v0.9.1 a mano una vez (el instalador detecta la copia previa, la reemplaza y conserva los datos). Código y descargas viven en el único repo público `kumbia-tag` desde la v0.9.2 (el repo de descargas separado quedó archivado).
- **Versión 0.9.1** sincronizada en `package.json`, `tauri.conf.json` y `Cargo.toml`; `scripts/generar-latest.mjs` genera el `latest.json` de cada release. Ver `DEC-062`.

### 📦 Backlog — Imágenes Precargadas por Entidad

- **Pendiente #7 definido:** la app mostrará imágenes precargadas de **sellos, vocalistas, grupos y géneros** con un esquema híbrido (lote base dentro del instalador + pack remoto versionado para el resto). Decisión del propietario (2026-12-11): fase 1 con los **202 sellos + top 100 artistas**, imágenes aportadas por él.
- **Pipeline de recepción listo:** `assets/entity-images/` con los inventarios reales (`sellos.csv`, `top-artistas.csv`), las bandejas `inbox/publishers/` e `inbox/artists/` y `procesar_imagenes.py` (recorte cuadrado → WebP 512 px → `manifest.json` con sha256).
- **Primer lote integrado (42/202 sellos):** logos de Infopesa, Horóscopo, Sonoradio, Midas, Disgonza y otros 37 sellos precargados en el Explorador (directorio, cabecera y tarjeta «Toda la discografía»), con prioridad foto del usuario → precargada → carátula → iniciales. Ver `DEC-061`. Siguen pendientes 160 sellos y el lote de artistas.

### 🎼 Explorador — Jerarquía de Género

- **Vista global primero:** al filtrar por género, el directorio abre la sección **Todas las canciones con _género_** con el total de coincidencias y una entrada titulada con el nombre del género que reúne todas las canciones, sin importar la posición. Al seleccionarla, la pestaña **Canciones** muestra la lista completa con **Reproducir todo**.
- **Dos bloques de clasificación:** debajo se conservan **Género principal** y **También aparece como género complementario**, con el conteo de entidades. La jerarquía usa el orden del campo multivalor: el primer valor es principal y los siguientes son complementarios. Al navegar por Géneros, el género filtrado se omite de estos bloques porque ya está en la entrada global.
- **Sin duplicados dentro de cada sección:** cada entidad aparece una sola vez en su bloque; una canción puede estar en la vista global y además en su bloque clasificado, porque son dos formas de consultar el mismo filtro. La tabla de temas del artista conserva su comportamiento original.
- **Pruebas:** `genreHierarchy.test.ts` con 12 casos (pista principal, complementaria, mayúsculas/espacios, duplicados, papel de una entidad y vista global). El frontend queda en **33 archivos / 263 casos**; Rust se mantiene en **34**.

## [0.9.0] - 2026-12-06

### 📦 Instalador NSIS v0.9.0

- **Bundle activo:** `bundle.active: true`, `targets: ["nsis"]`, `productName: "KumbiaTag"` y `mainBinaryName: "kumbia-tag"`.
- **Instalación:** por usuario (`currentUser`), en español, con acceso directo en la carpeta `KumbiaTag` del menú Inicio. Sin firma de código: SmartScreen puede avisar de «editor desconocido».
- **Salida:** `src-tauri/target/release/bundle/nsis/KumbiaTag_0.9.0_x64-setup.exe` (3.84 MiB).
- **Icono:** se mantiene el icono actual de vinilo y onda; el logo nuevo queda para una próxima actualización.
- **WebView2:** bootstrapper por defecto; si falta el runtime, el instalador lo descarga.

### 🧹 Retiro del Analizador de BPM por DSP

- **Fuera el cálculo interno:** se eliminan `AnalyzerModal`, `StatusIndicator` y `useTaskQueueStore` del frontend. El botón de análisis del escenario, la barra de herramientas y el enlace «Analizar BPM» del reproductor desaparecen.
- **Backend simplificado:** se retiran los comandos `analyze_batch`, `analyze_audio_features` y `cancel_analysis`, el `DspJobRunner`, `infrastructure/dsp`, `AudioAnalysisResult`, `DspPerfMetrics`/`last_dsp`, y las dependencias `rustfft` y `crossbeam-channel`.
- **Se conserva el BPM como metadato:** columna, filtro, edición manual, `TBPM` y la importación desde VirtualDJ/Mixed In Key siguen funcionando. La app ya no calcula tempo ni tonalidad propios.
- **Pruebas:** el bloque Rust baja a **34 casos** (se retiran los tests del motor DSP); el frontend se mantiene en **32 archivos / 251 casos**.

### 🎤 Karaoke — Reorganización y Acceso al Estudio sin Letra

- **Configuración a la izquierda:** el botón `⚙️ Configuración` pasa al inicio de la barra de pestañas, a la izquierda de `Editor`, con el mismo tamaño, estilo e iconografía. El popover se abre hacia la derecha y conserva los perfiles de pantalla y la ayuda de atajos.
- **Pestañas centradas y fuente mayor:** la fila usa tres columnas; `Editor`, `Explorador` y `Reproductor` quedan centradas y suben de `14 px` a `15-16 px` (`text-[15px] sm:text-base`), manteniendo iconos y contenedor.
- **Consola inferior 4 + 4:** el **Álbum** sube al primer piso y se coloca junto a Tema, Grupo y Cantante. El segundo piso queda con Género, BPM, Camelot y Energía. Se conservan iconos, separadores y navegación al Explorador.
- **Letras de 500-1000 líneas:** las filas de TIMESTAMPS fuera del viewport usan `content-visibility: auto` con altura intrínseca de 58 px. Medición en desarrollo: 500 líneas abren en ~388 ms y teclean en 11-32 ms; 1000 líneas abren en ~648 ms y teclean en 19-44 ms, sin tareas largas.
- **Cierre seguro del estudio integrado:** con el estudio abierto, la **X de la ventana principal** cierra solo el estudio (con confirmación si hay cambios); un segundo clic, ya sin estudio, cierra la app. Antes, la X cerraba toda la aplicación.
- **Cola reubicada:** el botón `Cola (N)` pasa junto al rótulo **Ficha Fonográfica** y el BPM. El extremo derecho de la cabecera queda **solo** para `Herramientas`.
- **Calibrar en Herramientas:** se retira el botón **Calibrar** de la franja del escenario. El drawer **Herramientas** incorpora **Calibrar letra**, siempre disponible si hay pista: abre el estudio en `Texto` sin letra, `Sincronizar` si es plana o `Ajuste fino` si ya está sincronizada.
- **Estudio sin letra:** `Editar Timestamps` y `Grabar con Espacio` dejan de exigir líneas previas. Se puede abrir el estudio con una pista completamente vacía y escribir la letra desde cero; desde el Editor, `Calibrar letra` ya funcionaba así.
- **Escenario limpio:** la franja del Karaoke conserva únicamente las cuatro opciones de personalización: color del degradado, color de la letra, efecto de barrido y reanudar/pausar la animación fluida. No se elimina ninguna funcionalidad; las herramientas secundarias viven en **Herramientas**.

### 🎼 Calibración — Flujo «Solo Finales» y Cierre de Huecos

- **Cancelar ahora cancela:** los avisos de cambios sin guardar usan el diálogo asíncrono del plugin de Tauri. Antes, `window.confirm` era interceptado por el plugin y devolvía una promesa (siempre verdadera), así que **Siguiente**, **Volver** y el cierre de la ventana continuaban aunque pulsaras **Cancelar** y perdían el borrador. Ahora **Cancelar / Seguir aquí / Seguir editando** conserva la pista y el trabajo pendiente. El otro botón es explícito: **Descartar y cambiar** o **Descartar y cerrar**; **no guarda**. Para guardar se usa **Guardar** o **Guardar y siguiente**. Afecta también al reemplazo por portapapeles, al borrado global de tiempos, a la sustitución de letra de LRCLIB y al analizador de discrepancias.

- **Marcar final sin inicio:** el botón grande **Marcar final** y el botón pequeño **Final** de cada fila ya no exigen que la línea tenga inicio. Así se puede escuchar la canción una sola vez y marcar únicamente dónde termina cada verso.
- **Cerrar huecos con vista previa:** nuevo botón en el encabezado de la letra. **El inicio de la primera línea debe marcarse a mano**: `Cerrar huecos` no lo calcula y avisa si falta. Para el resto deriva cada inicio desde `final anterior + 20 ms`, conserva los inicios marcados a mano y estira finales para cerrar huecos de hasta 1 s. Antes de aplicar muestra un diálogo con los cambios, los huecos grandes que deja intactos y las líneas que seguirían sin inicio; `Esc` cancela y `Tab` se queda dentro del diálogo.
- **Guardado en progreso:** el guardado ya no se bloquea si queda una línea con final pero sin inicio. Ese final se serializa como texto + ancla y se recupera al cargar; la validación de sincronización completa queda para una eventual finalización/exportación.
- **Corrección del botón grande:** `Marcar final` ya no se detiene cuando la línea activa no tiene inicio; marca el final y avanza. La banderita `Final` de cada fila sigue marcando ese verso **sin avanzar**, para completar la misma línea sin perder la selección.
- **Renglones vacíos como espacios:** cada separación de estrofa se muestra en el estudio como una fila **Espacio** sin tiempos. Al activarla, **Insertar pasaje** o **Insertar nota** la convierten en `♪`/`♫` **en el mismo renglón** (aunque ya tenga un final marcado, que se conserva), sin añadir otra fila ni empujar las siguientes. El marcador **nace sin inicio** y se sincroniza después con los controles. Al guardar, un espacio sin marcar se serializa como línea en blanco.
- **Barrido completo:** el recorte por palabra deja 0.25 em de aire vertical para que las descendentes (`g`, `p`, `q`) y los acentos se pinten completos, sin quedar a medio colorear.
- **Validación física (2026-12-06):** el propietario probó en su PC de dos pantallas la apertura maximizada en el monitor secundario, la sesión compartida sin doble audio, el guardado de letras parciales, la inserción de `♪`/`♫` sin hora y el cierre con retorno de foco. También desconectó el monitor con la ventana abierta: la ventana volvió a la pantalla encendida, la música siguió y no se perdió ningún cambio.
- **Validación manual del estudio (2026-12-06):** el propietario validó las tres brechas pendientes: el **Inspector** conserva sus campos sin guardar al abrir y cerrar el estudio; la cola **Anterior/Siguiente** funciona con y sin cambios y respeta **Seguir aquí**; **Guardar** actualiza el tag y el campo de letra del inspector, y el cambio persiste al reiniciar. El cierre con cambios respeta **Seguir editando** y **Descartar y cerrar**. Las brechas manuales quedan cerradas.
- **Tecleo fluido con letras largas:** `updateLineText` conserva la identidad de las líneas que no se editan, de modo que las filas memoizadas de TIMESTAMPS no se re-renderizan en cada pulsación. Con 240 líneas, el tecleo bajó de tareas de ~100 ms por pulsación a ~20–30 ms sin tareas largas en desarrollo; no hace falta virtualizar a ese tamaño.
- **Atajos aislados:** mientras el estudio está abierto, la tabla de fondo, el `Espacio` global y los atajos de la barra (`Ctrl+F`, `Ctrl+O`, `Ctrl+Shift+C/V`) se ignoran. `Enter` dentro del estudio ya no dispara la reproducción de la pista seleccionada en la tabla de fondo.
- **Foco al pulsar una fila:** pulsar el número, el estado o el hueco de una fila de TIMESTAMPS enfoca su campo de texto; los botones y chips conservan su interacción. Así se puede escribir directamente sin apuntar a la caja exacta.
- **Cola desde el Editor:** `Calibrar letra` ya no limita la cola a la única pista seleccionada. Usa la **carpeta visible** y arranca en esa pista, de modo que `Anterior`/`Siguiente` y «Guardar y siguiente» funcionan igual que al abrir desde el Reproductor.
- **Validación de la prueba de esfuerzo (2026-12-06):** con 240 líneas, el propietario confirmó tecleo fluido, sin lag, congelación ni errores; `Enter` avanza dentro del estudio y los marcados siguen funcionando con el audio. La prueba A queda validada.
- **Validación del scope `asset` y de la cola (2026-12-06):** desde el Editor, `Calibrar letra` abre la carpeta visible en EN COLA; en la ventana independiente el audio suena al abrir, al pasar a la siguiente pista y al volver a la anterior, con seek. La prueba B queda validada.
- **Ayuda de atajos en Configuración:** el popover de `⚙️ Configuración` incluye una sección desplegable **Atajos del estudio** con `F2`, `Ctrl+Espacio`, `Enter`, `Espacio`, `[`/`]`, `Shift+[`/`]`, `L`, `Ctrl+Z`/`Ctrl+Y`, `Ctrl+Enter`/`Ctrl+S` y `Esc`. No es un modal; se consulta sin abrir el estudio.
- **Decisión del borrador (`TD-007`):** se mantiene **solo en memoria**. Si se cierra la aplicación sin guardar, el borrador se pierde; no se persiste en `localStorage`.
- **Pruebas:** `calibrationUtils` cubre la derivación de inicios, el estiramiento de finales, los huecos grandes, la primera línea manual, los espacios de estrofa, la conversión de un espacio en marcador y la identidad de las líneas no editadas al teclear. Se añade `confirm.test.ts` para el diálogo asíncrono (navegador, Tauri y fallo). El bloque queda en **32 archivos y 251 casos** de frontend; Rust se mantiene en **36 casos**.

### 🎼 Calibración — Editor de LETRA en Vivo y Redistribución

- **Nueva distribución:** la columna izquierda queda con **LETRA** arriba y **EN COLA** debajo; la derecha con **TRANSPORTE**, **VERSO ACTIVO** y **TIMESTAMPS** inmediatamente después. La columna derecha recibe algo más de ancho (`1fr` / `1.1fr`) para las filas con chips y acciones.
- **Editor de LETRA en vivo:** textarea controlado por el mismo `LyricLine[]` que usa TIMESTAMPS. Cada `Enter` crea una fila al instante; los renglones vacíos se convierten en espacios `♪`/`♫`. Editar una línea conserva sus timestamps y el tipo; insertar una línea en medio no desplaza los tiempos de las líneas que ya existían. El cursor marca la línea activa.
- **TIMESTAMPS a la derecha:** la lista de versos con sus chips, estados, acciones y borrado global se traslada al panel derecho. El título pasa a **TIMESTAMPS**. `Cerrar huecos` y `Borrar timestamps` viven en su encabezado.
- **EN COLA a la izquierda:** conserva la lista, el ventaneo, la navegación y **Guardar y siguiente**; solo cambia de columna y pasa a llamarse **EN COLA**.
- **Acento lima:** los títulos de LETRA, TIMESTAMPS, TRANSPORTE, BUCLE A-B, VERSO ACTIVO y EN COLA usan un lima brillante (`lime-700`/`lime-300`). La fila activa de TIMESTAMPS lleva borde lima, fondo translúcido y barra izquierda de 3 px; el número y el foco del texto también se tiñen de lima.
- **Sin duplicación:** LETRA y TIMESTAMPS comparten un único array; el editor no mantiene un borrador paralelo. `mergeLyricsText` conserva los metadatos al editar, añadir, insertar o eliminar líneas.
- **Pruebas:** se añade `lyricsDraft` con la reconciliación por índice, caminos rápidos y LCS, y se cubre `updateLyricsText` en el store. El bloque queda en **31 archivos y 240 casos** de frontend; Rust se mantiene en **35 casos**.

### 🎵 Consola Inferior — Metadatos Navegables y Energía

- **Energía visible:** la consola muestra `Energía N` con icono `Zap` cuando el archivo tiene un nivel válido (1–10).
- **Iconos por metadato:** Grupo (`Users`), Cantante (`Mic2`), Álbum (`Disc`), Género (`Music2`), BPM (`Activity`), Camelot (`KeyRound`) y Energía (`Zap`). El título del tema queda sin icono y sin clic.
- **Clic al Explorador:** cada metadato es un botón. Grupo abre el Explorador agrupado por `artist`; Cantante por `album_artist`; Álbum por `album`; Género por `genre`; BPM por `bpm`; Camelot por `key`; Energía por `energy`. Al llegar se limpian las facetas y se selecciona el valor exacto de la pista que suena.
- **Explorador ampliado:** el selector **Navegar Por** incorpora BPM, Camelot y Energía, con sus etiquetas y agrupaciones (`toFixed(1)` para BPM, `initial_key` para Camelot y `energy_level` para energía). Funciona tanto al abrir el Explorador desde otra pestaña como si ya estaba abierto.
- **Pruebas:** `grouping` cubre las nuevas agrupaciones y la omisión de valores ausentes. El bloque queda en **31 archivos y 242 casos** de frontend; Rust se mantiene en **35 casos**.

### 🧭 Alcance — Descartes de Producto

- **Reverb y pitch:** descartados por el propietario el 2026-12-06. No se implementarán.
- **Rendimiento:** se cierran las mediciones/validaciones pendientes (`P-L-01`, `P-L-03`, `P-L-04`, `P-L-05`). Las corridas se conservan como evidencia; el rendimiento en equipos Nivel A y el perfil `min` quedan como limitaciones aceptadas.
- **Red neuronal:** se mantiene en el backlog como investigación opcional; no bloquea la entrega.
- **Instalador NSIS:** sigue diferido hasta el cierre de la versión. No hubo cambios de código en este cierre de alcance.

### 🎼 Calibración — Ventana Independiente y Segunda Pantalla

- **Ventana propia:** botón **Abrir en ventana** / **Abrir en segunda pantalla** en la cabecera del estudio integrado. La sesión se transfiere a una ventana Tauri `lyrics-calibration` (1280×900, mínimo 960×640) que reutiliza el workspace y su propio audio.
- **Segunda pantalla:** si hay más de un monitor, la ventana se coloca en el primero distinto del principal y se maximiza allí; si no, se centra.
- **Una sola sesión:** la vista integrada se cierra al transferir; si la ventana ya existe, se enfoca y actualiza. `Calibrar letra` enfoca la ventana en lugar de abrir otra sesión integrada.
- **Estado compartido:** la sesión (pista, cola, borrador, modo, verso activo, tiempo, velocidad y bucle) vive en un `Mutex` en memoria en Rust; las letras de la cola se leen bajo demanda.
- **Guardado y cierre:** la ventana guarda y emite `lyrics-calibration-saved` a la principal; al cerrar emite `lyrics-calibration-closed` y la principal recupera el foco. El cierre con cambios sin guardar pide confirmación.
- **Corrección de arranque:** `open_lyrics_calibration_window` es un comando asíncrono para no bloquear el hilo principal; la ventana navega a `index.html?calibration=1` en lugar de quedarse en `about:blank`. Se añadió un mensaje de carga/error visible y un timeout de 8 s para la sesión.
- **Cierre de la ventana:** `close()` requiere `core:window:allow-destroy` además de `allow-close`; sin ese permiso, la ventana mostraba «window.destroy not allowed» al intentar cerrarse.
- **Capabilities:** `lyrics-calibration` comparte dialog/fs/asset y añade permisos de cierre, destrucción y foco.
- **Pruebas:** se añade una prueba Rust de serialización del payload. El bloque queda en **31 archivos / 242 casos** de frontend y **36 casos** de Rust.

## [0.8.0] — 2026-12-01

### 🎼 Calibración de Letras

- **Estudio integrado a pantalla completa:** nueva superficie para escribir, escuchar, marcar y ajustar cada verso en la misma fila, con chips de inicio/final editables, transporte con play/pausa, búsqueda, velocidad de `0.5×` a `1.5×`, bucle A-B y botones **Marcar inicio**/**Marcar final**. Los modos **Texto**, **Sincronizar** y **Ajuste fino** cambian el comportamiento de `Enter`: solo marca en Sincronizar y nunca pisa un tiempo existente. Atajos: `Espacio`, `F2`/`Ctrl+Espacio`, `[`/`]` (50 ms), `Mayús+[`/`]` (200 ms), `L`, `Ctrl+S`/`Ctrl+Enter` (también dentro de una fila), `Ctrl+Z`/`Ctrl+Y` y `Esc`. Se abre desde el Editor (**Calibrar letra**), el Reproductor (**Editar Timestamps**, **Grabar con Espacio**) y el Karaoke (**Calibrar**).
- **Audio propio y portal sin desmontar:** el estudio monta un `HTMLAudioElement` independiente y pausa el reproductor principal; la pista, la cola y las estadísticas no cambian. El portal `fixed inset-0` deja montados la tabla y el inspector, así que sus campos sin guardar sobreviven.
- **Cola con guardado:** la cola usa la selección, las pistas visibles o, en su defecto, la biblioteca, navega con `loadCalibrationEntry` bajo demanda (sin leer letras por adelantado) y confirma antes de cambiar de pista con cambios pendientes. En la última pista, **Siguiente** y **Guardar y siguiente** quedan deshabilitados; el botón **Guardar** normal se habilita solo si hay cambios.
- **Retiro del modo incrustado:** se elimina la calibración embebida de `KaraokeStage` (barra de edición y grabación al vuelo); el escenario normal conserva el render, el barrido y las preferencias sin cambios. `isRecordingTapSync` deja de usarse.
- **Guardado y sincronización con el editor:** `saveLyricsForTrack` escribe el LRC en el tag sin depender del reproductor; tras guardar se emite `CALIBRATION_SAVED_EVENT`, el inspector actualiza su campo de letra y la biblioteca y el reproductor refrescan su copia. Un fallo de guardado muestra el error y no cierra ni avanza.
- **Pruebas:** `calibrationUtils`, `calibrationQueue`, `calibrationKeyboard`, `calibrationEvents`, `focusTrap`, `openCalibration`, `lyricsPersistence`, `audioSource` y `useLyricsCalibrationStore`, además de la cobertura existente de `usePlayerStore.security`. El bloque queda en **30 archivos y 217 casos** de frontend; Rust se mantiene en **35 casos**.
- **Correcciones de la revisión final:** `+ Línea` y `Pegar letra` permiten crear la primera línea desde el estado vacío; `Mayús+Enter` inserta una línea y la enfoca; `Enter` deja el cursor al final (ya no selecciona el texto de la fila siguiente); la cola se ventanea a ±6 pistas y las filas y el panel están memoizados; el diálogo atrapa `Tab`/`Mayús+Tab` y restaura el foco al cerrar. La identidad de pista usa `isSamePath`, y un fallo al refrescar la interfaz ya no reporta como fallido un archivo escrito. El importador de archivos `.lrc` sigue en la fase de pulido.
- **Fase 2 pendiente:** la ventana independiente, la segunda pantalla, el comando Rust, las capabilities y los eventos entre ventanas **no están implementados**; quedan planificados en un documento aparte.

### 🎼 Calibración — Inicio, Final y Borrado

- **Inicio y final independientes:** cada línea guarda `time` y `endTime`; la fila muestra dos chips (`In …` / `Fin …`) editables a mano. El final se serializa como un ancla `[mm:ss.cc]` inmediatamente después de la línea y, al cargar, se pliega de vuelta en `endTime`. Un final anterior al inicio no se acepta.
- **Dos botones grandes:** **Marcar inicio** y **Marcar final** toman el tiempo vivo del audio y **avanzan a la siguiente línea**. El final queda deshabilitado hasta que la línea tenga inicio. Los botones pequeños `Inicio`/`Final` de cada fila permiten completar ambos extremos sin cambiar de selección.
- **Borrar timestamps:** botón en el encabezado de la letra con confirmación; borra todos los inicios y finales del borrador, conserva el texto y requiere **Guardar** para persistir.
- **Pasajes y notas:** se insertan **justo debajo de la fila activa**, sin reordenar ni reemplazar el contenido existente, y la nueva fila queda seleccionada.
- **Pruebas:** `calibrationUtils`, `lyricsService` y `useLyricsCalibrationStore` cubren el plegado/serialización de finales, el borrado global y la inserción de marcadores. El bloque queda en **30 archivos y 217 casos** de frontend; Rust se mantiene en **35 casos**.

### 🔒 Seguridad — Letras Remotas y Carátulas

- **Letra ligada a la pista:** la descarga de LRCLIB se asocia al `path` que originó la consulta. Si la pista cambia durante la espera, la petición se aborta y el resultado no se aplica ni se escribe; `saveSyncedLyrics` revalida la pista antes y después del parseo. Esto evita que la letra de A termine en el archivo de B y borre la letra local de B.
- **Ingesta acotada:** `AbortController` con 15 s de timeout, `Content-Type` JSON obligatorio, cuerpo máximo de 2 MB leído por stream y letra máxima de 64 KB. Si la pista ya tiene letra, se pide confirmación antes de reemplazarla.
- **Carátulas acotadas:** los adaptadores ID3/FLAC/MP4 rechazan carátulas de más de 16 MB antes de codificarlas; `cover_thumbnail_base64` impone 8192 px por lado y 128 MB de asignación al decodificador, y limita a 2 las miniaturas concurrentes.
- **CSP:** se añaden `object-src`, `base-uri`, `frame-ancestors` y `form-action` en `'none'`; `connect-src` deja de permitir `asset:`; se elimina la hoja de Google Fonts de `index.html` (ya estaba bloqueada por la CSP).
- **Escaneo por lotes:** el lote se sanea una sola vez (`lyrics` y `cover_base64` a `None`) antes de emitirse y de entrar al índice; se conservan `has_lyrics`/`has_cover`. El índice deja de persistir carátulas embebidas.
- **Audio de respaldo:** `read_audio_file` devuelve bytes crudos (`tauri::ipc::Response`) en lugar de `number[]`; la webview ya no materializa un arreglo JSON gigante.
- **Solo lectura:** el guardado restaura el atributo original del archivo aunque la escritura falle.
- **Carátula de carpeta:** quitar la portada incrustada ya no borra `cover.jpg`, `folder.jpg`, `cover.png` ni `folder.png` del directorio; solo se retira el arte embebido, para no destruir archivos compartidos que la app no creó.
- **Raíces de biblioteca:** `scan_directory`/`load_library_stream` registran la raíz canónica; las lecturas, escrituras, renombrados y análisis fuera de las raíces cargadas se rechazan. Se conservan hasta 8 raíces para colas antiguas.
- **Alcance `asset`:** el protocolo arranca sin scope estático y se amplía solo a la carpeta cargada (`allow_directory`), en lugar de `**` y `C:`–`H:`.
- **Índice:** tope de 256 MB al cargar, rechazo de `relative_path` absolutos o con `..`, guardado serializado con mutex y fallback a un directorio temporal del usuario si falta `LOCALAPPDATA`.
- **DSP:** la ventana de análisis se limita a 180 s incluso en modo `full` y a 12 millones de frames, el `sample_rate` se acota a 8–384 kHz y los canales a 1–8; solo puede correr una tanda de análisis a la vez y el canal de progreso es acotado (64).
- **Portapapeles:** máximo 500 pistas y 64 MB de carátulas/letras al copiar, al respaldar el destino y al construir el pegado; si se supera, se avisa y no se envía nada por IPC.
- **Pruebas de regresión:** `usePlayerStore.security.test.ts` cubre el binding de la letra, la cancelación del reemplazo y la revalidación del destino; Rust cubre los límites de dimensión de carátula, la respuesta binaria de audio y el saneado del lote; `lyricsService.test.ts` cubre el tope por `Content-Length`.
- **Pruebas:** 21 archivos y 161 casos de frontend; 35 de Rust.

### 🎯 Karaoke — Fin de Barrido por Verso

- **Fin manual:** cada verso puede fijar su final con un ancla de tiempo (`[mm:ss.xx]` sin texto). El barrido se detiene ahí y no sigue pintando durante un pasaje instrumental.
- **Fin automático:** sin ancla, el fin es el inicio de la siguiente línea menos 20 ms. El último verso usa la duración de la pista. Así las líneas consecutivas no necesitan configuración.
- **Editor:** con el estilo **Barrido** activo, botón destacado **Finalizar verso** en la franja de edición para cerrar el verso que suena (o el seleccionado), **Finalizar** en cada fila para ese verso concreto, chip **Fin MM:SS.cc** para ajustarlo a mano y **Auto** para volver al automático. El botón que cierra la edición pasa a llamarse **Salir**. El ancla asociada se etiqueta **Fin de la línea anterior**.
- **Compatibilidad:** se reutiliza el formato LRC existente; no hay campos nuevos, migración ni cambios en el parser de Rust.
- **Pruebas:** `karaokeUtils.test.ts` cubre resolución de fin, anclas, entrada de tiempo y selección del verso a finalizar; el bloque queda en 19 archivos y 153 casos.

### 🖌️ Karaoke — Barrido Progresivo de la Letra

- **Estilo alternativo:** además del resaltado de línea completa, la letra puede pintarse de izquierda a derecha mientras se canta. El texto pendiente queda en gris y el color elegido avanza con el reloj del audio.
- **Sincronización:** el barrido se ancla al tiempo real de reproducción y respeta pausa, seek y cambios de velocidad. Cada palabra se recorta por separado para que una línea partida en dos filas se pinte en orden de lectura.
- **Controles:** selector **Animación de la Letra** en los ajustes del Reproductor y botón rápido en la barra del escenario. La preferencia se guarda en `localStorage` y el resaltado sigue siendo el predeterminado.
- **Accesibilidad:** con `prefers-reduced-motion`, el verso se pinta completo de inmediato, sin animación.

### 📝 Documentación

- **Backlog:** se registra como pendiente la idea de una red neuronal de audio para afinidad musical y búsqueda de cantantes. Queda solo con viabilidad evaluada: no aprobada, no planificada y sin implementación. La ficha recomienda modelo opcional, embeddings locales y no fijar afinidades en código.

---

## [0.7.0] — 2026-11-28

### 🎤 Calibración de Estrofas con Letras Reales (PEND-005)

- **Umbrales calibrados:** una pausa abre estrofa cuando supera `max(2.5 × mediana, 5 s)`; el tope sigue en 6 líneas. Antes era `max(1.8 × mediana, 2.5 s)`, demasiado sensible a pausas musicales de 4–5 s.
- **Cortes largos equilibrados:** al partir una estrofa de más de 6 líneas se elige el mayor hueco que deje al menos dos versos a cada lado; si no existe, se parte por la mitad. Se corrigió un error que usaba el índice absoluto de la línea en lugar de su posición dentro del grupo.
- **Datos reales:** calibrado con 8 letras sincronizadas de la biblioteca (Grupo Celeste, Agrupación 2000, Juaneco y su Combo). En la muestra, las estrofas de una sola línea bajaron de 17 a 8 y ninguna supera las 6 líneas. «Recuerdos» quedó en `[4, 3, 4, 3, 1, 4, 3, 4, 3]`.
- **Pruebas:** 17 archivos, 105 casos. `stanzaUtils.test.ts` incluye una letra real completa y un caso de estrofa larga que empieza después de otra estrofa.

### 📊 Estadísticas por Categoría

- **Nuevo panel en la subpestaña Estadísticas:** cinco dimensiones (`Géneros`, `Cantantes`, `Grupos`, `Años`, `Sellos`), conmutador **Reproducciones / Pistas únicas**, búsqueda por nombre y límite **Top 10/20/50**.
- **Cálculo sin duplicar almacenamiento:** se deriva de `trackStats` y de la biblioteca actual. Una pista con varios valores separados por `;` suma su reproducción a cada categoría.
- **Acceso rápido:** el icono de gráfico de la cabecera **Top Más Reproducidas** abre la subpestaña Estadísticas.
- **Pruebas:** `libraryStats.test.ts`; el bloque queda en 18 archivos y 111 casos.

### 🧭 Explorador por Entidad y Afinidad Musical

- **Entidad activa:** cantante, grupo, álbum, género, año o sello. Las cuatro subpestañas se mantienen; la primera se etiqueta como Discografía, Contenido o Producciones según el filtro.
- **Estadísticas dinámicas:** se calculan solo sobre las pistas de la entidad y ocultan la dimensión equivalente al filtro (por ejemplo, Cantantes al filtrar por cantante). Los totales de cabecera, directorio y tarjetas usan la misma cifra.
- **Afinidad Musical:** compara entidades del mismo tipo. Para álbumes usa similitud coseno de la distribución de géneros, además de cantantes/grupos compartidos, sello, época y BPM. Los candidatos salen de la biblioteca completa; el perfil objetivo usa todas las pistas de la entidad, no las facetas activas.
- **Panel derecho:** se mantiene sin cambios, tal como pidió el propietario.
- **Pruebas:** `entityAffinity.test.ts`; el bloque queda en 18 archivos y 120 casos.

### 📋 Portapapeles de Etiquetas de un Solo Uso

- **Se vacía tras pegar:** después de pegar metadatos en las pistas destino, el portapapeles interno se limpia y el botón **Pegar** queda deshabilitado. Ya no es posible volver a pegar por accidente las mismas etiquetas.
- **Deshacer sigue disponible:** la acción **Deshacer pegado** conserva el respaldo de los metadatos anteriores de las pistas destino.
- **Si el pegado falla por completo**, el portapapeles se conserva para reintentar; si al menos una pista se escribió, se limpia para evitar una segunda aplicación accidental.

---

## [0.6.0] — 2026-11-28

> Incluye las dos recomendaciones del [backlog de producto](./backlog-producto.md), la nueva semántica de marcadores manuales de letra y la separación de metadatos multivalor por punto y coma.

### 🔎 Explorador — Filtros Facetados

- **Filtros combinables de género, década y sello:** tres facetas independientes con conteos contextuales; cada contador se calcula sobre las otras dos facetas activas. Se añadió el botón **Limpiar** y el estado se conserva en `explorerSession`.
- **Lógica pura y pruebas:** `facets.ts` deriva la década (`1973 → "1970s"`), aplica las tres facetas y construye los conteos; 6 casos en `facets.test.ts`.

### ⚙️ Letras — Motor Nativo (Fase 1)

- **Parser LRC en Rust (`parse_lyrics`):** misma semántica que `parseLrc` para timestamps estándar, comas, horas, múltiples marcas por línea, metadatos y letra plana interpolada. La carga de letras, la búsqueda online y el guardado sincronizado usan el núcleo nativo con respaldo automático a TypeScript.
- **Sin cambio visual:** el render del karaoke sigue siendo DOM + CSS con las mismas animaciones; la fase 2 canvas/WebGL queda diferida hasta una medición que la justifique (`DEC-034`).

### ✍️ Editor de Letras — Anclas, Pasajes y Notas Manuales

- **Anclas de tiempo:** una línea con timestamp y sin texto (`[00:21.95]`) ya no se convierte en `♪`. Se conserva como `anchor`, no se renderiza y no cuenta como estrofa; el corte de estrofa pendiente pasa al siguiente verso. Esto elimina los pasajes instrumentales falsos de las letras exportadas de Amazon Music (`DEC-036`).
- **Marcadores explícitos:** `♪` es un pasaje instrumental y `♫` una nota manual. El editor de timestamps incorpora los botones **♪ Pasaje** y **♫ Nota**, que insertan el marcador en el tiempo actual y lo ordenan por tiempo.
- **Nota manual, no calculada:** la nota empieza en su timestamp y dura hasta la siguiente línea con tiempo, o hasta el final. Se elimina la detección automática por `max(8 s, 2.5 × mediana)`; `instrumentalGap.ts` se sustituye por `noteAnimation.ts`, que solo conserva la entrada y el latido.
- **Persistencia:** `formatLinesToLrc` guarda `[mm:ss.xx]` para anclas, `[mm:ss.xx] ♪` y `[mm:ss.xx] ♫` para marcadores; el parser nativo de Rust y el de TypeScript comparten la misma semántica.

### 🔗 Metadatos Multivalor

- **Separador `;`:** los campos como género, sello, cantante, grupo, compositor y voz pueden contener varios valores separados por punto y coma (`;` o `；`). La app los separa, recorta espacios y elimina duplicados dentro del mismo campo para no contar dos veces la misma pista.
- **Filtros y agrupaciones:** una pista con `Cumbia; Chicha` cuenta en las dos facetas y aparece en los dos grupos. Lo mismo ocurre con `album_artist`, `artist`, `publisher` y los perfiles de artistas similares.
- **Estadísticas:** al reproducir una pista con varios cantantes o grupos, el play se suma a cada nombre, no al texto compuesto.
- **Tablas:** las columnas muestran los valores separados con `·`; el Inspector conserva el texto original con `;` para editarlo. Álbum y año siguen siendo valores únicos.
- **Pruebas:** `lib/multiValue.test.ts`, casos nuevos en `facets.test.ts`, `grouping.test.ts` y `similarityService.test.ts`.

### 🧪 Medición de Rendimiento

- **RN-D-0002 (EQ-D01, nivel C):** `E17` en perfil `full` durante 3 minutos dio **240 FPS, p95 4,2 ms, 0 tareas largas** y 62,9 MB de heap. `E3` dio 240 FPS / 4,3 ms con una tarea larga aislada de 53 ms. La fase 2 canvas/WebGL **no se justifica** en este equipo (`DEC-035`); se reevaluará solo si `E17` falla en una laptop nivel A/B.
- **RN-L-0004 (EQ-L01, laptop nivel B):** réplica dirigida de `RN-D-0002`. `E17` en perfil `full` durante 3 minutos dio **60 FPS enchufada y 59 FPS a batería**, con **p95 17,1 / 17,3 ms**, **0 tareas largas** y heap de **44,2 / 65,4 MB**: satura el refresco de 60 Hz en ambas condiciones. La fase 2 **tampoco se justifica en la laptop** (`DEC-035` ampliada). Además: `E1` 77 ms de mediana, `E2a` ≈30 pistas/s sobre el USB (informativo), `E2b` 1,17 s y `E3` **45 FPS enchufada / 28 FPS a batería**, con A/B sin mejora visual (`P-L-05`/`P-L-06`). El bloque a batería se midió al 75 % de carga.
- **Nivel `A-` (piso extendido):** el protocolo clasifica ahora por el componente que más limita. Una máquina con **RAM ≤ 8 GB** se trata como piso aunque tenga GPU dedicada antigua, en lugar de asignarle el nivel C por la etiqueta de la tarjeta.

### 🧪 Pruebas

- 17 archivos de prueba de frontend, 103 casos. Se añadieron `lib/multiValue`, `explorer/facets`, `explorer/similarityService`, `services/lyricsService` y `player/noteAnimation`; se retiró `player/instrumentalGap`.
- 26 pruebas de Rust, incluidas 9 del parser LRC nativo (anclas, `♪` y `♫`).

### 📚 Documentación

- Nuevo [`backlog-producto.md`](./backlog-producto.md) con las 5 recomendaciones y su estado; enlazado desde `README.md` y `roadmap.md`.

---

## [0.5.0] — 2026-11-27

> Incluye la rama `feat/visualizador-estrofa-fija`, integrada en `main` el 2026-11-27.

### ⚡ Energía DJ, Progreso en Lote y Portapapeles de Etiquetas (`feat`)

- **Campo dedicado `energy_level` (1–10):** lectura, visualización y edición de la etiqueta estándar extendida (`TXXX:EnergyLevel` en ID3v2/WAV/AIFF/WMA, `ENERGYLEVEL` en Vorbis/FLAC, `----:com.apple.iTunes:EnergyLevel` en MP4/M4A). Índice persistente elevado a `INDEX_SCHEMA_VERSION = 3` para reindexar colecciones previas automáticamente.
- **Columna `Energía` e Inspector:** nueva columna con insignia semántica por nivel (1–3 azul, 4–5 esmeralda, 6–7 ámbar, 8–10 rojo) junto a BPM y Key, más campo editable en la pestaña General del Inspector.
- **Limpiador de Comentarios Mixed In Key + Progreso en Vivo:** nueva pestaña **Limpiar Mixed In Key** en el Analizador de Discrepancias (y botón rápido **Limpiar MIK** en el Inspector) con barra de progreso en tiempo real (`actual / total` y porcentaje) compartida en `SaveProgressBanner` escuchando `save-metadata-progress`.
- **Copiar y Pegar Etiquetas en Orden (estilo TagScanner):** botones en barra (`Ctrl+Shift+C` / `Ctrl+Shift+V`) y modal `TagCopyPasteModal` para migrar álbumes completos (ej. MP3 → FLAC/WAV) copiando metadatos básicos, DJ, carátula incrustada, letras y campos Kumbia Sound con emparejamiento visual 1 a 1, reordenamiento manual y soporte de Deshacer.

### 🎤 Visualizador de Letras — Estrofa Fija

- **Fase 1:** `groupStanzas` agrupa versos por cortes explícitos, pausas, pasajes instrumentales y un tope de 6 líneas. Incluye mapa inverso línea → estrofa y 10 pruebas.
- **Fase 2:** nuevo render del modo normal con `StanzaLyricsView`, `StanzaView`, `LyricRow` memoizado e `InstrumentalPassage`, sobre el fondo Aurora y el texto centrado de `main`.
- **Fase 3:** `InstrumentalTimeline` con barra esmeralda `scaleX(1 → 0)`, cuenta de entrada de 3 s sincronizada con tres puntos que se apagan, nota musical flotante en el pasaje activo, reanclaje en seek/pausa/reanudación y fallback de texto con `prefers-reduced-motion`.
- **Fase 4:** se descarta el escenario plano y se restaura el fondo Aurora, sus 4 paletas, los controles de animación/visibilidad y el micro-espectro. Se elimina `ActiveMarker.tsx` (el rombo) y el énfasis pasa al propio verso activo. Ver `DEC-022`.
- **Fluidez del visor:** se elimina el bucle de seguimiento por fotograma y el `font-size` de la transición; `KaraokeStage` queda memoizado y `PlayerView` deja de suscribirse al store completo, por lo que el karaoke ya no se re-renderiza con cada `timeupdate`. La cabecera muestra solo `Estrofa N / total`.
- **Nota de huecos instrumentales:** `instrumentalGap.ts` deriva huecos y cola desde los inicios sincronizados, la duración y el BPM; `KaraokeNote.tsx` dibuja una nota SVG en el slot activo con entrada de 300 ms y latido senoidal. Sin escrituras en audio ni cambios en `parseLrc`.
- **Fondo Aurora vivaz y reactivo:** malla de 3 orbes saturados + hueco central, scrim de contraste, dos paletas nuevas (Cítrico Neón y Caramelo Neón) y pulso al espectro de audio escrito por rAF sobre variables CSS.
- **Color de la letra:** 6 opciones (Esmeralda, Tinta, Ámbar, Cielo, Rosa y Violeta) con botón rápido en el escenario y selector en el panel de herramientas; el resplandor del verso activo hereda el color elegido.
- **Nota instrumental:** ahora espera 3,5 s tras el inicio de la última línea para no ocultar la frase final de la canción.
- **Modo claro del fondo:** orbes más saturados y viñeta oscura tenue para evitar el aspecto lavado.
- Cada estrofa lleva cabecera monoespaciada con `Estrofa N / total` a la izquierda y el tiempo `MM:SS` a la derecha.
- El verso activo se distingue por color esmeralda, `font-black`, tamaño mayor, `scale-[1.03]` y resplandor; los contiguos se atenúan por distancia (70 %, 45 %, 20 % y oculto).
- **Se conserva el desplazamiento vertical de renglón a renglón de 420 ms**, el movimiento original preferido por el propietario; las estrofas se apilan dentro de ese flujo.
- Los modos de edición y grabación conservan su lista de versos y controles.
- El manejador global de `Espacio` ignora botones y enlaces para que activar un verso con teclado no alterne Play/Pausa.

### 🧭 Explorador — Retratos, Rendimiento y Modo Claro

- **Fotos de Artistas en Directorio Lateral y Ampliación Tipográfica (`ArtistAvatar.tsx`, `ExplorerView.tsx`):** Corrección del bug por el cual el listado lateral izquierdo siempre mostraba la carátula del primer disco en lugar de la foto personalizada cargada para el cantante o grupo. Se conectó `ArtistAvatar` con `artistPortrait.ts` (suscripción reactiva en vivo y caché) para proyectar prioritariamente el retrato del artista. Se incrementó el tamaño de los avatares a 48 px (`w-12 h-12`, `rounded-lg`) y la fuente de los nombres a `text-sm font-semibold`.
- **Retrato de artista en el Explorador:** foto local WebP de 512 px en `AppData/artists`, con respaldo a la portada del primer disco, acciones de previsualizar/cambiar/eliminar al pasar el ratón y sin escrituras en el audio. La previsualización funciona también con la portada de respaldo; la cabecera y la línea de grupo de la tarjeta se ampliaron. Nuevos comandos `read/save/delete_artist_portrait`.
- **Rendimiento del Explorador:** suscripciones con `useShallow` y `React.memo` para cortar los re-renders por `currentTime`/`trackStats`; avatares de la barra lateral en carga perezosa (IntersectionObserver); y miniaturas de carátula JPEG de 256 px cacheadas por hash en `AppData/covers` (comando `read_track_cover_thumbnail`).
- **Caché por bytes:** carátulas completas y miniaturas usan un LRU con presupuesto de **24 MB** y **8 MB** respectivamente, en lugar de un número fijo de entradas.
- **Modo claro del Explorador:** se completaron las variantes claras del encabezado, las pestañas, la tabla de temas, el carrusel, Voces Similares, Estadísticas y la barra lateral derecha; el modo oscuro conserva el aspecto anterior.
- **Explorador · Discografía:** el panel izquierdo prioriza la foto del artista cuando está cargada, la cabecera y las subpestañas crecen, y el carrusel abre con una tarjeta **Toda la discografía** que reproduce todos los temas sin alterar el conteo de producciones.
- **Explorador · Discografía (ajustes):** el panel izquierdo muestra la carátula del álbum y reserva la foto del artista para “Toda la discografía”; la tabla añade la columna **Género** y oscurece el texto del grupo para que sea legible.
- **Carrusel de producciones virtualizado:** solo se montan las tarjetas visibles más 4 de margen; espaciadores con el ancho exacto conservan la barra de desplazamiento. Con artistas de 50+ discos se evita crear y pintar decenas de carátulas fuera del viewport. El carrusel vuelve al inicio al cambiar de artista o de densidad.
- **Reagrupaciones diferidas hasta `finishLoading`:** durante el escaneo se conserva la última instantánea estable de pistas y los grupos, subgéneros y artistas afines se recalculan una sola vez al terminar, en lugar de hacerlo con cada lote.
- **Foto del artista como respaldo de álbum descartada (`DEC-032`):** un álbum sin carátula muestra el marcador genérico de vinilo; el retrato se reserva para la cabecera, los avatares y la tarjeta **Toda la discografía**.

### 🛠️ Auditoría de Perfil

- **PEND-005 resuelto (`DEC-030`):** `pantallas.md` §2.4 fija el contrato visual transversal (carátula 80/192 px, chip de selección, miniatura de 40 px, avatares de 48 px y cursor de 3 px).
- **PEND-013 resuelto (`DEC-029`):** matriz de formatos verificada; WAV/AIFF usan ID3 y OGG/OPUS están retirados. No quedan extensiones aceptadas sin adaptador.
- **PEND-014 resuelto (`DEC-028`):** documentada la escritura in-place sin `.bak`, con aislamiento y reporte por archivo, sin transacción multiarchivo.
- **PEND-016 resuelto (`DEC-031`):** enlaces y archivos citados verificados; se corrigió la cita histórica al plan de optimización migrado.
- **Criterios de versión:** `git.md` documenta el versionado semántico del producto y la obligación de mantener sincronizados `package.json`, `Cargo.toml` y `tauri.conf.json`.

### 🧹 Limpieza

- **Componente retirado:** `src/components/FooterBar.tsx` no tenía importadores desde la consolidación de la consola inferior; se eliminó junto con sus dependencias locales.
- **Ramas retiradas:** se borraron las ramas locales y remotas de experimentos descartados (`feat/lyrics-archivo`, `feat/lyrics-cabina`, `feat/lyrics-cine`, `feat/lyrics-rueda`, `feat/opcion-1-lienzo-seamless`, `feat/opcion-2-ficha-protagonista`, `feat/opcion-3-cancionero-doble-columna`, `feat/opcion-4-capsula-ritmica-reactiva`, `prueba-uiux5`) y la rama ya integrada `feat/visualizador-estrofa-fija`.

### 🧪 Pruebas

- 13 archivos de prueba de frontend, 93 casos. Se añadieron `stanzaUtils`, `instrumentalGap`, `auroraEnergy`, `artistPortrait`, `byteLruCache`, `mikCommentCleaner` y `tagClipboardUtils`.

### 📚 Documentación

- `pantallas.md` y `sistema-visual.md` describen el modo normal por estrofas y sus tokens.
- `catalogacion-y-metodologia.md` y `flujos-de-usuario.md` documentan que las letras y timestamps se crean en la app y se guardan en los metadatos.

---

## [0.4.0] — 2026-11-21

> Versión de definición de alcance: formatos, red, pruebas e instalador. Incluye cambios de comportamiento en el escaneo de bibliotecas.

### 🎵 Formatos (`fix` / `feat`)

- **OGG y Opus retirados (`DEC-014`):** ya no se escanean, no se listan y no se aceptan por IPC. Se eliminaron de `SUPPORTED_AUDIO_EXTENSIONS`, del escáner y del rescan incremental. El escáner ahora usa `is_valid_audio_extension()` como fuente única.
- **WMA/ASF declarado soporte básico oficial (`DEC-015`):** `.asf` se añadió a la allowlist. Se mantiene lectura/escritura de campos generales, carátula y letra simple; los campos fonográficos avanzados y discos no se escriben en WMA. El inspector deshabilita la pestaña **Avanzadas** y muestra un aviso para estos formatos.
- **CSV Kumbia Sound:** corregido el contrato documental a **31 columnas** (la fuente es `KUMBIA_SOUND_HEADERS`).

### 🌐 Red (`chore`)

- **MusicBrainz, AcoustID y `reqwest` retirados (`DEC-016`):** se eliminó `infrastructure/network/` y la dependencia HTTP. La aplicación vuelve a ser estrictamente local, salvo LRCLIB opcional.

### 🧪 Pruebas (`test`)

- **Vitest + `cargo test` (`DEC-018`):** incorporadas 28 pruebas de lógica pura en frontend (6 archivos) y 9 pruebas de dominio en Rust.
- Scripts nuevos: `npm test` y `npm run test:watch`.
- Cobertura inicial: agrupación del Explorador, jerarquía de carpetas, campos comunes del inspector, formato de karaoke, duración, CSV/Camelot, BPM, claves musicales y allowlist de seguridad.
- **Corrección detectada por las pruebas:** `getSingleNumberPrefix` no filtraba títulos como “10 Éxitos” por el tratamiento de tildes con `\b`; ahora normaliza a ASCII antes de evaluar palabras clave.

### 📦 Instalador (`docs`)

- **NSIS sin firma, diferido (`DEC-019`):** decisión registrada para uso personal y distribución reducida. No se genera instalador hasta que el propietario considere la aplicación “terminada”. `bundle.active` sigue en `false`.

### 📚 Documentación (`docs`)

- Actualizados `formatos-soportados.md`, `arquitectura.md`, `decisiones.md`, `problemas-conocidos.md`, `pruebas.md`, `despliegue.md`, `roadmap.md`, `requisitos.md`, `presentacion.md`, `pantallas.md`, `seguridad-y-datos.md`, `git.md` e `instalacion-y-entorno.md`.
- `TD-003`, `TD-005` y `TD-006` resueltos; `TD-004` aceptado como limitación documentada; `PEND-001` decidido y diferido; `PEND-002` a `PEND-004` resueltos.
- **Flujo real de letras y timestamps:** documentado que no existen LRC externos para esta fonoteca; el propietario crea la letra y los timestamps en la app y los guarda en los metadatos del audio. Se añadió `RIE-004` y `PEND-005` para la calibración de estrofas con esas letras.

---

## [0.3.1] — 2026-11-21

> Versión de mantenimiento arquitectónico y documental. **Sin cambios funcionales ni de rendimiento.**

### 🏗️ Arquitectura (`refactor`)

- **Puente IPC tipado único (`src/lib/ipc.ts`):** centraliza los 17 comandos de Tauri, sus argumentos y tipos de retorno, y expone `IPC_EVENTS` para los 10 eventos del backend. Se eliminaron las llamadas `invoke` dispersas en componentes, stores y servicios.
- **Extracción de módulos puros:** `explorer/grouping.ts`, `explorer/sessionState.ts`, `track-table/grouping.ts`, `inspector/fieldUtils.ts`, `player/karaokeUtils.ts` y `lib/format.ts`. La lógica de agrupación, sesión y formateo ya no vive dentro de componentes React.
- **Subcomponentes extraídos:** `SettingsMenu.tsx` (popover de perfiles), `CoverArtImage.tsx` y `ArtistAvatar.tsx` (carátulas del Explorador).
- **Reducción de componentes gigantes:** `ExplorerView.tsx` pasó de 2.074 a ~1.750 líneas; `TrackTable.tsx` de 1.511 a ~1.400; `HeaderToolbar.tsx` de 1.111 a ~985.
- **Dependencias sin uso eliminadas:** `@tanstack/react-table`, `clsx` y `tailwind-merge`. La tabla ya usaba `@tanstack/react-virtual`; los otros dos no se importaban en ningún archivo.

### 📚 Documentación (`docs`)

- **Sincronización con el código real:** versiones de manifiestos unificadas en `0.3.1`; React 18.3 (no 19); contrato IPC reescrito con los comandos y eventos vigentes; matriz de formatos corregida (OGG/Opus sin escritura, WMA parcial); árbol modular real de Rust y React.
- **Modelo de datos actualizado:** `AudioMetadata` completa (discos, propiedades técnicas, comentario, campos fonográficos) y mapeo real de `TXXX`/Vorbis/freeform MP4.
- **Requisitos ampliados:** `RF-020` (karaoke), `RF-021` (perfiles de pantalla), `RF-022` (filtros por carátula/letra) y `RNF-007` (blindaje IPC).
- **Registro de problemas:** nuevos `TD-003` (OGG/Opus), `TD-004` (WMA parcial), `TD-005` (red sin uso), `TD-006` (sin pruebas automatizadas), `RIE-003` (deriva docs↔código) y `PEND-002` a `PEND-004`.
- **Decisiones:** `DEC-014` (alcance OGG/Opus), `DEC-015` (alcance WMA), `DEC-016` (red) y `DEC-017` (puente IPC tipado, implementado).
- **Índice y gobernanza:** `docs/README.md` con el árbol real y el mapa de consulta actualizado; `GEMINI.md` reducido a puntero de `AGENTS.md` para eliminar duplicación.

### 🧠 Skills de OpenCode (`chore`)

- Instaladas cinco skills locales en `.opencode/skills/`: `kumbia-docs`, `kumbia-git`, `kumbia-catalogacion`, `kumbia-arquitectura` y `kumbia-performance-test`.
- Creado el catálogo canónico [`07-gestion/catalogo-skills.md`](./catalogo-skills.md) y enlazado desde `AGENTS.md` y `docs/README.md`.

---

## [0.3.0] — 2026-11-09

### 🛡️ Auditoría de Seguridad y Blindaje Defensivo (`fix(security)`)
- **Validación Estricta de Extensiones y Rutas en IPC Rust (`security.rs`, `library.rs`, `tags.rs`):** Creación del módulo centralizado `infrastructure::fs::security` para validar que toda ruta procesada por los comandos IPC (`read_audio_file`, `read_track_cover`, `read_tracks_metadata`, `save_tracks_metadata`) corresponda a un archivo regular existente con extensión de audio permitida (`.mp3`, `.flac`, `.m4a`, `.mp4`, `.aac`, `.wav`, `.wave`, `.ogg`, `.wma`, `.aiff`, `.aif`, `.opus`), bloqueando lecturas arbitrarias o modificaciones no autorizadas de archivos del sistema operativo, claves SSH o credenciales.
- **Prevención de Directory Traversal y Renombrado Atómico Blindado (`file_renamer.rs`, `renamer.rs`):** Implementación de verificación server-side previa a tocar disco en `execute_rename` y `rename_single_file` mediante `validate_safe_rename`. Se exige que el archivo de destino resida estrictamente en el mismo directorio del archivo de origen, impidiendo cruces de carpetas (`../`), movimientos cross-directory y sobreescrituras accidentales o maliciosas.
- **Límites de Asignación de Memoria y Protección contra DoS / OOM (`library.rs`, `virtualdj.rs`, `tags/mod.rs`):** Incorporación de techos máximos de memoria: cota de 350 MB para lectura de audio binario en `read_audio_file`, cota de 25 MB para cadenas de carátula en base64 en `decode_image_data`, y validación de extensión `.xml` con cota de 250 MB para bases de datos de Virtual DJ en `parse_virtualdj_database`.
- **Content Security Policy Estricta en WebView2 (`tauri.conf.json`):** Definición de política CSP restrictiva (`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: asset: https://asset.localhost; media-src 'self' data: blob: asset: https://asset.localhost; connect-src 'self' https://lrclib.net asset: https://asset.localhost;`), bloqueando inyección de scripts externos y restringiendo el tráfico de red exclusivamente a la API abierta de letras LRCLIB.
- **Sanitización contra Inyección de Fórmulas CSV CWE-1236 (`kumbiaSoundExport.ts`):** En `escapeCsvField`, se detectan y neutralizan valores de celdas que inicien con caracteres interpretables como fórmulas por suites ofimáticas (`=`, `+`, `-`, `@`, `\t`, `\r`), anteponiendo un apóstrofe para forzar su representación como texto literal plano.
- **Salvaguarda de Límites de Canales en Decodificación DSP (`decoder.rs`):** En el decodificador mono de Symphonia, se calcula el número de canales reales como `buf.spec().channels.count().min(channels).max(1)`, previniendo errores de desbordamiento de índice y panics de proceso ante pistas de audio con metadatos de cabecera discrepantes o corruptos.

### 🐛 Correcciones de Errores (`fix`)
- **Blindaje y Alto Contraste del Tooltip de Tiempo en Línea de Progreso en Modo Claro (`MusicBeeBottomPlayer.tsx`, `index.css`):** Corrección del bug donde el recuadro flotante de previsualización temporal sobre la línea de tiempo se apreciaba como un bloque totalmente negro en Modo Claro. La regla global `html.light .text-white` sobreescribía la tipografía a negro (`#0f172a`) sobre el fondo `bg-slate-900`. Se incorporó la clase blindada `.timeline-tooltip` con `color: #ffffff !important;` y estilo en línea forzado, garantizando que el timestamp (`01:23`) se lea con nitidez blanca sobre la cápsula oscura tanto en tema claro como oscuro.
- **Distribución Equitativa 50/50 entre Ficha Editorial y Lienzo de Karaoke en Reproductor (`PlayerView.tsx`, `KaraokeStage.tsx`, `pantallas.md`):** Rebalanceo del espacio vertical en la tarjeta del Reproductor para erradicar el desequilibrio donde el karaoke absorbía más del 70% del panel creando un gran vacío blanco superior. Ahora la Ficha Editorial (con su mini-cola flexible de 3 a 5 temas) y el Lienzo de Letras comparten equitativamente el 50% / 50% de la altura disponible (`flex-1 min-h-0`), reduciendo el padding muerto de karaoke de 64 px a 20–24 px y centrando el verso activo suavemente al 46% del viewport.
- **Preservación Total de Letras Parcialmente Sincronizadas y Prioridad de Marco USLT sobre SYLT (`id3_adapter.rs`):** Corrección de la pérdida aparente de versos restantes al reabrir archivos con letras sincronizadas parcialmente en el escenario de karaoke. Anteriormente, la lectura de etiquetas ID3v2 otorgaba prioridad absoluta al marco binario `SYLT`, el cual, por especificación técnica del estándar ID3, sólo puede contener pares `[milisegundos, texto]`; por ende, al existir un marco `SYLT` con marcas hasta cierto compás, el parser ignoraba completamente el marco `USLT` donde residía el texto maestro completo con las estrofas aún pendientes de sincronizar, provocando que la aplicación mostrara únicamente la mitad con tiempos y ocultara el resto. Se implementó una resolución inteligente en Rust que extrae tanto `USLT` como `SYLT`: si `USLT` contiene marcas LRC o cuenta con un número igual o superior de versos que `SYLT`, `USLT` asume la prioridad para garantizar que ninguna estrofa sea mutilada ni descartada.
- **Eliminación de Sobrecarga de Listeners de Teclado y Churn Reactivo a 60 FPS en Modo Grabación Tap (`KaraokeStage.tsx`):** Corrección de congelamientos y micro-bloqueos de la interfaz durante la sincronización de marcas de tiempo con la barra espaciadora. La función de captura de marcas `recordCurrentLineTimestamp` dependía directamente de la propiedad reactiva `currentTime`, la cual se actualiza hasta 60 veces por segundo durante la reproducción continua; esto provocaba que el hook `useEffect` desasociara y volviera a registrar continuamente el escuchador global `window.addEventListener('keydown')` en cada frame. Se desvinculó `currentTime` del arreglo de dependencias reactivas leyéndolo directamente desde el estado instantáneo de Zustand (`usePlayerStore.getState().currentTime`), se estabilizaron los callbacks mediante referencias mutables (`useRef`), y se redujeron las dependencias del listener a los modos de etapa (`stageMode` y `editingLineIndex`), asegurando una escucha de teclado sólida a 60 FPS sin recolección de basura innecesaria ni colapso del bucle de eventos en WebView2.
- **Corrección de Solapamiento, Apiñamiento y Truncado Itálico en Consola Inferior de Reproducción (`MusicBeeBottomPlayer.tsx`, `useSettingsStore.ts`, `pantallas.md`):** Corrección del problema visual en Modo Laptop donde la información del tema en reproducción se mostraba "acosada" o superpuesta a pesar de existir amplio espacio horizontal disponible a la derecha. Se eliminó la compresión negativa de caracteres (`tracking-[-0.015em]`) que provocaba colisión de glifos bajo escalados de DPI de Windows (125%), se añadió espaciado de seguridad derecho (`pr-1.5`) en los textos itálicos con truncado CSS para impedir que el remate inclinado del carácter '1' en títulos de álbum (como `04 B1`) fuera cercenado por `overflow: hidden` simulando ser una 'i', se corrigió la clase inválida de Tailwind `py-0.2` en el badge de género otorgando un relleno simétrico y nítido (`px-2 py-0.5`), se sustituyó la separación vertical rígida de 2px (`mt-0.5`) por un contenedor flexible con `gap-1` en laptop y `gap-1.5` en monitor, se ampliaron los límites de anchura máxima sin comprimir, y se atenuaron los puntos separadores (`text-slate-400/60 dark:text-white/20`) con espacios holgados (`gap-2.5` a `gap-3.5`) para garantizar una lectura desahogada y elegante.
- **Optimización de Rendimiento a 60 FPS en Escenario de Karaoke y Activación Universal del Profiler de Telemetría (`KaraokeStage.tsx`, `PlayerView.tsx`, `PerfDebugPanel.tsx`, `App.tsx`, `useFxStore.ts`):** Corrección del problema de micro-tirones y pérdida de fluidez en laptops durante la reproducción de karaoke. Se desvinculó la suscripción reactiva innecesaria de `currentTime` en modo de reproducción normal (evitando 4 re-renderizados completos por segundo del componente y forzados sincrónicos de reflow del DOM en cada compás), se eliminaron los filtros de desenfoque por software `filter: blur(...)` y sombras pesadas en modo Laptop (aprovechando la jerarquía óptica por opacidad nativa GPU a coste cero), se sustituyó `mask-image` por degradados de desvanecimiento CSS puros y se restringieron las transiciones a `transition-[opacity,transform,color]`. Asimismo, se activó el panel de telemetría y diagnóstico en vivo `PerfDebugPanel` en cualquier entorno (disponible siempre con el atajo global `Ctrl+Shift+P` y con botón directo en el panel de herramientas del reproductor) y se restauró el gobernador visual automático (`auto`) para detectar procesadores móviles.
- **Eliminación Definitiva de Creación Automática de Archivos `.lrc` Externos al Insertar o Guardar Letras (`id3_adapter.rs`, `flac_adapter.rs`, `mp4_adapter.rs`, `KaraokeStage.tsx`):** Corrección del comportamiento que generaba archivos hermanos `.lrc` en el directorio original del usuario cada vez que se importaba una letra (mediante carga de `.txt`/`.lrc`, pegado manual o sincronización en el escenario de karaoke). Las letras ahora se almacenan exclusivamente de forma interna en los contenedores de metadatos del archivo de audio (marcos `USLT` y binario `SYLT` en ID3v2 para MP3; comentario Vorbis `LYRICS` para FLAC; átomo `©lyr` para MP4), manteniendo limpio el disco duro y carpetas de música sin archivos secundarios huérfanos. Se preserva intacta la lectura de archivos `.lrc` externos existentes como mecanismo de contingencia de sólo lectura.
- **Restauración de Acciones de Copiar y Pegar, Botones de Portapapeles y Menú Contextual en Modal Expandido de Texto (`ExpandedTextModal.tsx`):** Corrección del problema en WebView2/Tauri donde el usuario no podía copiar ni pegar texto dentro del modal de edición expandida de letras o comentarios. Se eliminó la clase restrictiva `select-none` del contenedor backdrop que cancelaba la selección nativa del DOM, se añadió `select-text` y `style={{ userSelect: "text" }}` en el `<textarea>`, se incorporaron botones directos en la cabecera `[📋 Copiar]` (con feedback interactivo `¡Copiado!`) y `[📥 Pegar]` conectados a la API `navigator.clipboard`, y se implementó un menú contextual flotante personalizado para el clic derecho con opciones de Cortar (`Ctrl+X`), Copiar (`Ctrl+C`), Pegar (`Ctrl+V`), Seleccionar todo (`Ctrl+A`) y Limpiar, compensando la ausencia de menú nativo en WebView2 y blindando los eventos de teclado para evitar intercepciones externas.
- **Resolución de Desplazamiento Fuera de Cuadro y Preservación de Letras al Finalizar Edición de Karaoke (`KaraokeStage.tsx`, `usePlayerStore.ts`, `PlayerView.tsx`):** Corrección del bug donde la letra de la canción desaparecía del escenario visual tras pulsar *Guardar Cambios* y seguidamente *Finalizar*. El problema radicaba en que las estrofas en modo edición poseen herramientas y alturas superiores (~100 px vs ~35 px en normal); al salir de edición, la lista se contraía pero el valor de desplazamiento GPU (`translateY`) quedaba anclado a coordenadas lejanas fuera del viewport si `targetIndex` resultaba negativo. Ahora `exitMode` asegura la sincronización reactiva inmediata de `syncDraftLines`, recalcula el centrado en `requestAnimationFrame` al compás activo o al inicio (`0px`), añade fallback protector en `currentLines` para impedir pantallas vacías y blinda la fusión en `syncTrackMetadata` para evitar que campos no inicializados sobreescriban letras o carátulas con `undefined`.

### ✨ Funcionalidades Añadidas (`feat`)
- **Agrupación Inteligente de Singles 45 RPM por Prefijo Numérico de Álbum y Asignación de Badge `45` (`ExplorerView.tsx`, `pantallas.md`):**
  - *Agrupación por Prefijo Numérico del Álbum:* En la vista de Explorador (Discografía), los temas cuyos álbumes inician con un prefijo numérico de 1 a 3 dígitos (ej: `01 A1` y `01 B1`, `02 Lado A` y `02 Lado B`, `10`, `20`) se agrupan automáticamente bajo una misma producción fonográfica unificada correspondiente al disco físico single, resolviendo el caso de cantantes como Carlos Cortez donde antes se generaban tarjetas de álbum separadas por discrepancia de letra del lado.
  - *Etiquetado y Badge 45:* Todas las producciones detectadas como singles reciben la etiqueta y badge de **`45`** (o `45 (2 temas)` / `45 (1 tema)` en la tarjeta y escenario Hero), sustituyendo la etiqueta errónea de `LP`. Los LPs continúan identificándose con su badge distintivo `LP (X temas)` en ámbar.
  - *Prioridad de Metadato `release_format`:* Soporte para el campo de metadatos `release_format` (`45`, `Single`, `LP`, `EP`, `Cassette`, `CD`), el cual prevalece de forma explícita al clasificar y renderizar los badges de producción.
  - *Ordenación Fono-Física de Lados:* Las canciones dentro del single se ordenan respetando el Lado A antes que el Lado B mediante comprobación de `physical_side`, `track_number` y detección textual de `Lado A` / `A1` / `Lado B` / `B1`. En la tabla de canciones, la columna de numeración `#` despliega el lado físico (`A`, `B`) para singles.
- **Gradiente Aurora Animado Estilo Apple Music Detrás del Karaoke, 4 Paletas Bimodales, Control de Animación y Letra Gigante Centrada (`KaraokeAuroraBackground.tsx`, `PlayerView.tsx`, `KaraokeStage.tsx`, `useSettingsStore.ts`, `index.css`, `pantallas.md`):**
  - *Gradiente Aurora Animado Exclusivo de Letras:* Implementado el componente `KaraokeAuroraBackground` situado única y exclusivamente detrás del lienzo de karaoke, preservando la Ficha Editorial superior limpia y nítida. Cuenta con 3 orbes de gradiente fluidos animados por GPU (`transform: translate3d`, 60 FPS estables sin coste CPU) que emulan el fondo de Live Lyrics de Apple Music.
  - *4 Paletas Bimodales Adaptativas:* Soporte para 4 temas cromáticos con contraste WCAG AAA tanto en Modo Oscuro como en Modo Claro: `Esmeralda Kumbia`, `Aurora Violeta` (GTA VI / Tame Impala), `Atardecer Solar` y `Océano Neón`.
  - *Control de Animación (Pausa/Play) y Selector en Tiempo Real:* Controles integrados en el Drawer de Herramientas y en una botonera flotante discreta sobre el escenario en hover (`[✨ Paleta | ⏸]`), permitiendo al usuario ciclar entre paletas y congelar o reactivar el movimiento fluido en un clic.
  - *Tipografía Gigante Centrada:* Verso activo protagonista (`text-3xl` a `text-6xl`) alineado al centro exacto con resplandor suave y escalado simétrico, e insignia centrada para pasajes instrumentales.
  - *Mini-Cola Fija de 3 Pistas:* Restaurada la altura compacta fija de 3 pistas (~90 px laptop / ~114 px monitor) con scroll magnético `snap-y` en la Ficha Editorial.
- **Lienzo Editorial Seamless de Letras (Sin Caja) con Micro-Espectro Orgánico de Fondo (`PlayerView.tsx`, `KaraokeStage.tsx`, `pantallas.md`):** Rediseño estético integral del panel de karaoke en el Reproductor para erradicar la sensación de recuadro cerrado desaprovechado y vacío ("efecto caja dentro de caja"). Se eliminó el contenedor oscuro rígido con bordes y sombra interior (`border`, `bg-black/35`, `shadow-inner`), permitiendo que la letra flote directamente sobre el cristal líquido nativo de la tarjeta de reproducción con respiro continuo (`border-t border-white/[0.06]`). Se incorporó un micro-espectro acústico orgánico en el fondo que late suavemente al compás del audio sin invadir la lectura, se recalibró la jerarquía óptica para mostrar de 5 a 7 versos armónicos por estrofa (el activo en verde esmeralda al 100%, y los versos adyacentes graduados al 65%, 40% y 20% de opacidad), se implementó la detección de compases instrumentales con la insignia `[🎵 Pasaje Instrumental]`, y se integró un botón discreto de calibración rápida `[✏️ Calibrar]` sensible al hover.
- **Menú Desplegable de Configuración, Perfiles Laptop/Monitor con Reinicio Mandatorio y Pestañas Principales Ampliadas (`HeaderToolbar.tsx`, `useSettingsStore.ts`, `PlayerView.tsx`, `tauri.conf.json`, `index.html`):**
  - *Menú Desplegable de Configuración:* Incorporado un nuevo popover interactivo en la cabecera superior (`[⚙️ Configuración ⌄]`) con diseño Obsidian Glass para centralizar los perfiles de pantalla y hardware.
  - *Perfiles de Pantalla y Hardware:* Alternancia entre `Modo Laptop` (densidad compacta, tipografías calibradas y desactivación de filtros pesados para asegurar 60 FPS estables en laptops de 13"–15") y `Modo Monitor` (escala holgada, tipografías grandes y efectos visuales completos para monitores de 24"+).
  - *Modal de Reinicio Mandatorio:* Al cambiar de perfil se despliega un diálogo de confirmación que detalla las optimizaciones y ejecuta `window.location.reload()` para reiniciar limpiamente el motor gráfico y la asignación de memoria desde el inicio.
  - *Simplificación de Título de Ventana:* Actualizado el título nativo de la ventana en `tauri.conf.json` e `index.html` a `Kumbia Tag`, eliminando el subtítulo secundario repetitivo.
  - *Pestañas Principales Ampliadas y Ergonómicas:* Eliminada la caja de marca redundante del Renglón 1, iniciando la barra directamente con las secciones (`Editor`, `Explorador`, `Reproductor`) ahora visualmente más grandes (`px-4 py-2 sm:px-5 sm:py-2`, tipografía `text-sm sm:text-[14px]` en negrita, iconos de 18-20 px y contenedor con relieve interior), emulando la limpieza de TagScanner con la modernidad de KumbiaTag.
- **Cabecera Integrada, Ficha Subida al Tope y Mini-Cola Magnética en Reproductor (`PlayerView.tsx`, `KaraokeStage.tsx`):**
  - *Cabecera Integrada en la Tarjeta:* Integración de la botonera de controles (`[Laptop | Monitor]`, `[Herramientas]`, `[Cola]`) y distintivo con BPM dentro de una barra superior armónica en la propia tarjeta, eliminando botones flotantes superpuestos.
  - *Ficha Subida al Tope (Eliminación de Vacíos):* Eliminación de `justify-end` y transposición a flujo superior natural (`justify-start`), subiendo de inmediato el nombre del grupo orquestal, los metadatos y el título al inicio de la tarjeta sin franjas oscuras desaprovechadas.
  - *Mini-Cola Magnética de 3 Filas:* Calibración de la lista de canciones en 90 px para Modo Laptop (3 filas de 30 px) con `snap-y snap-mandatory`, asegurando que al rodar el ratón las canciones encajen limpiamente sin filas cortadas a la mitad.
  - *Expansión Flexible del Escenario de Karaoke (`flex-1`):* El teleprompter aprovecha todo el espacio inferior restante (~400 px), garantizando visualización espaciosa en modo normal y espacio holgado para banners y botones milimétricos en Modo Edición sin recortes en la parte inferior de la pantalla.
- **Alineación Descendente de la Ficha Editorial sobre la Mini-Cola (`PlayerView.tsx`):**
  - *Eliminación de Vacíos Centrales:* Ajuste en el contenedor del 50% superior reemplazando `justify-between` por `justify-end gap-2.5 sm:gap-3`, haciendo descender de forma natural el bloque de la Ficha Editorial (Grupo, metadatos y título) hasta situarse inmediatamente encima del recuadro del Resumen de Pista en Reproductor, logrando un bloque superior cohesionado, armónico y sin vacíos desaprovechados.
- **Calibración Proporcional 50% / 50% en el Reproductor Unificado (`PlayerView.tsx`):**
  - *Equilibrio Espacial Simétrico:* Ajuste de las proporciones internas del panel derecho para otorgar exactamente un $50\%$ de la altura vertical a la Ficha Editorial y Mini-Cola (`flex-1 min-h-0`), y el otro $50\%$ de la altura al recuadro de Karaoke/Letras animadas (`flex-1 min-h-0`), corrigiendo el exceso de espacio vacío que ocupaba el visor de letras y dando una presencia tipográfica más amplia, balanceada y armónica.
- **Fusión del Reproductor Inmersivo en Pantalla Unificada de Tres Pisos (`PlayerView.tsx`, `KaraokeStage.tsx`):**
  - *Arquitectura Unificada:* Eliminada la dicotomía de alternar entre pantallas separadas (Ficha vs Karaoke). Ahora la mitad derecha del reproductor integra armónicamente toda la experiencia en un solo lienzo simétrico.
  - *Ficha Editorial Superior (Flecha Roja):* Posicionada en la parte alta de la tarjeta; despliega el nombre del grupo orquestal (`font-serif italic font-bold`), metadatos lineales con separadores de colores (Cantante, Álbum, Año, Sello, Género) y título de la canción actual con sneak peek del tema siguiente en stencil gris.
  - *Recuadro Intermedio de Cola con Scroll (Zona Azul):* Bloque de altura fija (~114 px) para exactamente 3 filas visibles simultáneas, con scrollbar independiente que permite rodar la rueda del ratón y recorrer fluidamente toda la lista de reproducción (sea de 3, 24 o 100 temas) mostrando siempre de a 3 temas en todo momento. Incluye auto-scroll suave que acompaña el avance de la pista en curso y selección directa para reproducir con un clic.
  - *Recuadro Contenido Inferior de Letra Animada / Karaoke (Zona Verde):* Contenedor delimitado (`flex-1 min-h-[170px]`) que aloja el teleprompter interactivo. Al estar confinado en un recuadro inferior, el efecto de aparición lumínica en el centro y desvanecimiento progresivo hacia los bordes superior e inferior mediante máscara gradual se aprecia con máxima elegancia poética sin saturar la pantalla.
- **Lienzo a Todo lo Ancho, Ventana Focal Teleprompter y Movimiento Ascendente en Karaoke (`KaraokeStage.tsx`, `PlayerView.tsx`):**
  - *Expansión Horizontal Simétrica:* Eliminadas las restricciones estrechas (`max-w-2xl` y topes fijos) tanto en el escenario de Karaoke como en la Ficha Editorial, permitiendo que ambos aprovechen todo el ancho horizontal disponible (`w-full`) en perfecta simetría con la mitad izquierda de la carátula.
  - *Ventana Focal Concentrada (3-5 Versos):* Eliminada la visualización saturada de 18 líneas simultáneas; ahora el visor enfoca únicamente la frase que está sonando en el centro con tipografía gigante (`text-3xl` a `text-6xl`, peso *black*) y resplandor verde esmeralda (`text-emerald-500` / `text-emerald-400`), mientras las frases inmediatamente adyacentes (`distance === 1`) se mantienen atenuadas en gris suave (`opacity-45`) y las frases periféricas lejanas (`distance >= 3`) permanecen ocultas (`opacity-0 pointer-events-none`) para máxima claridad visual.
  - *Desplazamiento Ascendente Continuo:* Relleno dinámico vertical `py-[38vh]` y centrado al 48% que hacen que lo ya cantado suba con fluidez disolviéndose en la máscara de degradado superior (`transparent 0%` a `black 28%`), mientras que los versos que vienen entran suavemente subiendo desde la máscara inferior.
  - *Navegación Manual por Rueda del Ratón:* Al interactuar con la rueda de desplazamiento, se revelan temporalmente todas las estrofas en pantalla para permitir la lectura libre, recentrándose automáticamente en el verso activo a los 3.2 segundos de inactividad.
- **Rediseño Estético Simétrico, División en Estrofas y Efecto de Enfoque en Karaoke (`KaraokeStage.tsx`, `PlayerView.tsx`, `lyricsService.ts`, `usePlayerStore.ts`):**
  - *Lienzo Simétrico y Acabado de Cristal:* La tarjeta de letras se ajusta ahora con idéntica altura, márgenes y radio de esquinas (`rounded-2xl md:rounded-3xl`) que el contenedor de la carátula de álbum, impidiendo que la caja toque el piso sobre la consola inferior de reproducción.
  - *División Poética en Estrofas:* `parseLrc` y `formatLinesToLrc` ahora detectan y preservan líneas en blanco entre versos del metadato, renderizando saltos generosos entre estrofas (`mt-10 sm:mt-12`) para mantener la métrica natural del tema.
  - *Efecto de Enfoque Spotify/Apple Music:* La frase activa que va sonando en vivo se resalta con tipografía ampliada (`scale-[1.03]`, peso *extrabold*) en verde neón esmeralda (`text-emerald-400` / `text-emerald-600`), mientras que las demás frases permanecen en gris tenue (`text-slate-400`/`text-slate-500`) con desenfoque de profundidad y navegación *click-to-seek*.

### 📚 Documentación (`docs`)
- **Protocolo de Rendimiento Unificado y Bitácoras por Tipo de Hardware (`docs/06-calidad/rendimiento.md`, `bitacora-laptops.md`, `bitacora-pc-escritorio.md`):** Reorganización integral de toda la documentación de benchmarking en un único protocolo maestro (`rendimiento.md`) que unifica la nomenclatura de escenarios `ESC-01..06` y `E1–E16` a `E1–E19` (incorporando las pruebas `E17–E19` para las funciones de karaoke en v0.3.0). Separación del registro empírico en dos bitácoras canónicas especializadas (`bitacora-laptops.md` para equipos portátiles Nivel A/B y `bitacora-pc-escritorio.md` para estaciones de sobremesa Nivel C) con registro único de periféricos transversales (`DSK-01`). Migración cronológica completa sin pérdida de datos de las mediciones de octubre de 2026 (`RN-D-0001` en PC de escritorio; `RN-L-0001` y `RN-L-0002` en laptop), creación de la carpeta de exportaciones brutas `datos-crudos/` e incorporación de la regla mandatoria de activación del agente (Fase 0: sólo por orden explícita y bifurcación previa Laptop vs. PC).
  - *Eliminación de Controles Duplicados en Portada:* Removido el recuadro inferior izquierdo sobre la carátula (Play/Pausa y formato de audio) que duplicaba la barra de reproducción permanente.
  - *Zona Superior Limpia y Drawer de Herramientas del Reproductor:* Eliminadas las barras de herramientas fijas encima de la letra. Se incorporó una botonera flotante discreta en la esquina superior derecha (`[Ficha/Karaoke]`, `[Herramientas]`, `[Cola]`) y un panel lateral deslizante (**Herramientas y Ajustes**) que centraliza los modos de pantalla, calibración de timestamps, grabación al vuelo, búsqueda en LRCLIB, espectro FFT en vivo y acceso al Ecualizador AIMP de 20 bandas.
- **Filtros Multicriterio por Carátula e Imágenes y Letras de Canción (`HeaderToolbar.tsx`, `useLibraryStore.ts`, `TrackTable.tsx`):** Ampliación del menú desplegable `[Todos ⌄]` en la barra de herramientas superior para filtrar simultáneamente por formatos de audio, presencia de imagen/carátula (`Todas`, `Con carátula`, `Sin carátula`) y presencia de letras de canción (`Todas`, `Con letra`, `Sin letra`) con conteos en tiempo real, etiqueta inteligente (`"Con carátula"`, `"Sin letra"`, `"2 filtros"`), botón de restablecimiento rápido y sincronización completa con la tabla virtual y selecciones masivas.
- **Sincronización Reactiva en Caliente entre Editor y Reproductor/Karaoke (`usePlayerStore.ts`, `useLibraryStore.ts`, `PlayerView.tsx`, `KaraokeStage.tsx`):** Al modificar y guardar cualquier metadato (letras, carátula, título, artista) en el inspector (`MetadataEditor.tsx`), la información se propaga en vivo a la pista que está sonando y a la cola en memoria a través de `usePlayerStore.syncTrackMetadata`, recargando y re-parseando las letras al instante sin necesidad de reiniciar la aplicación.
- **Preservación Secuencial de Renglones sin Timestamp en Karaoke (`lyricsService.ts`, `KaraokeStage.tsx`):** Corrección en el parser de letras LRC (`parseLrc`) para conservar intactos todos los renglones divididos o añadidos en el editor de metadatos aunque carezcan de timestamp, asignándoles `time: -1` y visualizándolos en su posición exacta del documento con badge ámbar `Sin marca (Fijar)` y pre-escucha contextual desde el verso anterior (`[▶ Escuchar]`).
- **Editor Modal Frontal Extendido para Letra y Comentario (`ExpandedTextModal.tsx`):** Preservada la armonía visual del inspector manteniendo las casillas en su tamaño original compacto (`rows={4}`, `resize-none`) e implementado un modal frontal directo proyectado vía portal sobre toda la pantalla al pulsar `[⛶ Expandir]`, con contadores en vivo, carga/arrastre de archivos y atajos de teclado (`MetadataEditor.tsx`, `ExpandedTextModal.tsx`).
- **Botón Cancelar con Restauración Atómica y Guardado Seguro:** Agregado botón explícito `[✕ Cancelar]` en el modo edición de karaoke que descarta cambios y restaura el estado previo con snapshot seguro, reemplazando el botón ambiguo "Listo (X)" por `[✓ Finalizar]` (`KaraokeStage.tsx`).
- **Almacenamiento Dual Permanente (Metadatos Internos ID3/FLAC + Archivo .LRC Hermano):** Garantizada la escritura simultánea tanto en los marcos internos de audio (`USLT`/`SYLT` en MP3, `LYRICS` en FLAC/MP4) como en el archivo físico `.lrc` en el mismo directorio para máxima compatibilidad y portabilidad (`id3_adapter.rs`, `flac_adapter.rs`, `mp4_adapter.rs`).
- **Simplificación Visual y Eliminación de Ruido en Edición de Karaoke:** Removido el botón ambiguo "Fijar" de los versos que ya cuentan con marca de tiempo, dejando únicamente los controles esenciales (badge de tiempo, micro-pasos `±ms`, botón verde `[▶ Escuchar]` y eliminación `[✕]`); conservado únicamente en versos sin marca bajo la denominación explícita `[📍 Capturar tiempo actual]` (`KaraokeStage.tsx`).
- **Botón Exclusivo de Edición y Separación de Modos en Karaoke:** Desacoplamiento total entre el modo de calibración y el de grabación. En el nuevo **Modo Edición** (`[✏️ Editar Timestamps]`), la Barra Espaciadora opera con Play/Pausa estándar sin riesgo de sobreescribir versos; visualización en tiempo real del avance de la canción (`▶ SONANDO EN VIVO AHORA`) con auto-scroll activo; el botón `[▶ Escuchar]` reproduce de inmediato (`audio.play()`) partiendo del tiempo recién modificado (`-1.2s`); actualización reactiva en caliente sobre la cola del reproductor y guardado persistente en disco (`KaraokeStage.tsx`, `usePlayerStore.ts`, `App.tsx`).
- **Edición Manual Fina y Micro-Ajuste Milimétrico de Timestamps en Karaoke:** Añadida edición directa de tiempo por verso (formato `MM:SS.cc` o segundos numéricos con validación Enter/Esc), botones de ajuste fino para compensar reflejos tardíos (`-200ms`, `-50ms`, `+50ms`, `+200ms`), botón de fijado instantáneo al compás sonando (`📍 Fijar en MM:SS.cc`) y botón de reanudación inteligente de sesión (`[🎯 Continuar en #N]`) para retomar la sincronización tras verificar los primeros versos desde 00:00 (`KaraokeStage.tsx`).
- **Auto-Scroll Activo y Edición No Destructiva en Tap-to-Sync:** Corrección integral del seguimiento visual en el modo sincronizador; ahora el riel de letras desciende automáticamente manteniendo enfocado el verso a marcar al 38% del viewport, con libertad total de scroll con rueda del ratón y botón flotante de retorno rápido (`KaraokeStage.tsx`).
- **Reanudación y Preservación de Marcas Parciales:** Los timestamps marcados ya no se borran al salir o reingresar al modo sincronizador; la vista arranca automáticamente en el primer verso pendiente para continuar sesiones interrumpidas (`KaraokeStage.tsx`).
- **Corrección y Pre-escucha Individual por Verso:** Clic en cualquier estrofa para saltar a editarla directamente con pre-escucha automática del compás previo (`-1.5s`), botón para quitar marca individual (`X`), navegación con flechas del teclado y botón de reseteo integral (`Reiniciar Todo`) (`KaraokeStage.tsx`).
- **Motor de Karaoke Funcional y Ultraliviano:** Implementado escenario de letras sincronizadas en tiempo real con desplazamiento GPU `translate3d`, seguimiento de estrofa activa por índice binario $O(\log N)$, desenfoque visual de versos inactivos y salto temporal por clic (`seek`) a cualquier línea (`KaraokeStage.tsx`, `lyricsService.ts`).
- **Modo Estudio "Tap-to-Sync" con Barra Espaciadora:** Herramienta interactiva para generar timestamps al ritmo de la música en pistas inéditas sin necesidad de escribir números a mano; permite marcar versos con la barra espaciadora, deshacer marcas (`Ctrl+Z`), reiniciar y guardar permanentemente tanto en etiquetas del archivo (`USLT`/`SYLT`) como en archivo `.lrc` hermano (`KaraokeStage.tsx`, `usePlayerStore.ts`).
- **Búsqueda y Descarga Automática desde LRCLIB:** Consulta en un clic a la base abierta de letras LRCLIB para obtener timestamps y letras sincronizadas al vuelo (`lyricsService.ts`).
- **Conmutador de Vista en el Reproductor Inmersivo:** Botón superior en el reproductor para alternar instantáneamente entre la *Ficha Editorial* técnica y el escenario de *Karaoke* (`PlayerView.tsx`), y botón de acceso directo `[🎤 Karaoke]` en la consola inferior (`MusicBeeBottomPlayer.tsx`).

### ⚡ Rendimiento y Arquitectura (`perf`)
- **Arquitectura Basada en Eventos Nativos de Audio:** Eliminación total de bucles continuos `requestAnimationFrame` y mutaciones al DOM raíz; la detección de estrofa se evalúa en el evento nativo `timeupdate` disparando re-renderizados únicamente cuando el índice de línea cambia, garantizando 0% de sobrecarga de CPU y cero congelamientos en Windows WebView2.

### 📚 Documentación y Calidad (`docs`)
- **Formalización de Protocolos y Escenarios de Rendimiento para Karaoke (`rendimiento.md`, `pruebas.md`, `registro-mediciones/bitacora-laptops.md`, `pantallas.md`):** Incorporación formal del escenario estandarizado `ESC-07` / `E17` (*Teleprompter y Desplazamiento Continuo de Letras*) en el protocolo de benchmarking cuantitativo (meta obligatoria $\ge 55\text{ FPS}$ y $60\text{ FPS}$ constantes en laptops y monitores), receta de prueba manual en `pruebas.md`, documentación del panel Profiler universal en `pantallas.md` y registro empírico del Hito 5 en la constancia técnica de hardware portátil.

---

## [0.2.0] — 2026-11-03

### ✨ Funcionalidades Añadidas (`feat`)
- **Filtros Multicriterio por Carátula e Imágenes y Letras de Canción (`HeaderToolbar.tsx`, `useLibraryStore.ts`, `TrackTable.tsx`):** Ampliación del menú desplegable `[Todos ⌄]` en la barra de herramientas superior para filtrar simultáneamente por formatos de audio, presencia de imagen/carátula (`Todas`, `Con carátula`, `Sin carátula`) y presencia de letras de canción (`Todas`, `Con letra`, `Sin letra`) con conteos en tiempo real, etiqueta inteligente (`"Con carátula"`, `"Sin letra"`, `"2 filtros"`), botón de restablecimiento rápido y sincronización completa con la tabla virtual y selecciones masivas.
- **Sincronización Reactiva en Caliente entre Editor y Reproductor/Karaoke (`usePlayerStore.ts`, `useLibraryStore.ts`, `PlayerView.tsx`, `KaraokeStage.tsx`):** Al modificar y guardar cualquier metadato (letras, carátula, título, artista) en el inspector (`MetadataEditor.tsx`), la información se propaga en vivo a la pista que está sonando y a la cola en memoria a través de `usePlayerStore.syncTrackMetadata`, recargando y re-parseando las letras al instante sin necesidad de reiniciar la aplicación.
- **Preservación Secuencial de Renglones sin Timestamp en Karaoke (`lyricsService.ts`, `KaraokeStage.tsx`):** Corrección en el parser de letras LRC (`parseLrc`) para conservar intactos todos los renglones divididos o añadidos en el editor de metadatos aunque carezcan de timestamp, asignándoles `time: -1` y visualizándolos en su posición exacta del documento con badge ámbar `Sin marca (Fijar)` y pre-escucha contextual desde el verso anterior (`[▶ Escuchar]`).
- **Expansión de Género a Ancho Completo:** El campo *Género* en la pestaña General del Inspector pasa a ocupar el renglón completo de forma individual, permitiendo leer y editar cadenas compuestas o múltiples subgéneros separados por punto y coma sin truncamiento visual (`MetadataEditor.tsx`).
- **Comentario Multilínea Estilizado debajo de Letra:** Reubicación del campo *Comentario* directamente debajo del módulo de *Letra de la canción*, adoptando exactamente su misma proporción y estética de tarjeta (`rows={4}`), con botón de limpieza rápida `X`, advertencias de discrepancia `<Varios/sin cambiar>` y badge de guardado pendiente (`MetadataEditor.tsx`).
- **Reordenamiento Interactivo de Columnas (Drag & Drop):** Capacidad de reorganizar las columnas de la tabla de pistas arrastrando y soltando sus cabeceras horizontalmente con indicador de inserción visual, o utilizando los botones de desplazamiento rápido (`▲`/`▼`) en el menú contextual de columnas (`TrackTable.tsx`, `ColumnHeaderMenu.tsx`).
- **Importación de Letras desde Archivos `.txt` / `.lrc`:** Soporte completo para cargar letras de canciones directamente en el inspector mediante un botón dedicado *"Cargar .txt"* o arrastrando y soltando archivos de texto sobre el área de letra (`MetadataEditor.tsx`).
- **Detector de Versiones y Coincidencias por Letra:** Nueva sub-vista en la pestaña Explorador (*Versiones (Letras)*) que aplica algoritmos de normalización de texto y similitud por solapamiento de tokens (Jaccard) para descubrir temas con títulos o artistas cambiados que comparten la misma letra musical, con reproducción integrada y selección directa hacia el editor (`ExplorerView.tsx`, `LyricMatchesView.tsx`).
- **Atomización y Herencia de Voz en Sección B:** Eliminación de la duplicación de cantante en Sección A (Álbum) y consolidación en Sección B (Pista Particular), heredando automáticamente el valor de artista del álbum / cantante de la pista (`MetadataEditor.tsx`).

### 🐛 Correcciones de Errores (`fix`)
- **Herencia en Columnas "Compositor Real" y "Crédito Soporte":** Corrección de celdas vacías en la tabla del editor; ahora heredan automáticamente el valor de la columna *Compositor* (`composer`) tanto en renderizado como en ordenamiento (`TableColumns.tsx`, `TrackTable.tsx`).
- **Herencia en Columna "Voz":** Ahora hereda el valor de *Cantante* (`album_artist`) cuando `vocal_lead` no ha sido especificado explícitamente (`TableColumns.tsx`, `TrackTable.tsx`).
- **Prevención de Ordenamiento Accidental al Arrastrar:** Supresión del evento de clic para ordenar cuando se finaliza una operación de arrastrar y soltar de columnas (`TrackTable.tsx`).

---

## [0.1.0] — 2026-10-31

### ✨ Funcionalidades Añadidas (`feat`)
- **Filtros Multicriterio por Carátula e Imágenes y Letras de Canción (`HeaderToolbar.tsx`, `useLibraryStore.ts`, `TrackTable.tsx`):** Ampliación del menú desplegable `[Todos ⌄]` en la barra de herramientas superior para filtrar simultáneamente por formatos de audio, presencia de imagen/carátula (`Todas`, `Con carátula`, `Sin carátula`) y presencia de letras de canción (`Todas`, `Con letra`, `Sin letra`) con conteos en tiempo real, etiqueta inteligente (`"Con carátula"`, `"Sin letra"`, `"2 filtros"`), botón de restablecimiento rápido y sincronización completa con la tabla virtual y selecciones masivas.
- **Sincronización Reactiva en Caliente entre Editor y Reproductor/Karaoke (`usePlayerStore.ts`, `useLibraryStore.ts`, `PlayerView.tsx`, `KaraokeStage.tsx`):** Al modificar y guardar cualquier metadato (letras, carátula, título, artista) en el inspector (`MetadataEditor.tsx`), la información se propaga en vivo a la pista que está sonando y a la cola en memoria a través de `usePlayerStore.syncTrackMetadata`, recargando y re-parseando las letras al instante sin necesidad de reiniciar la aplicación.
- **Preservación Secuencial de Renglones sin Timestamp en Karaoke (`lyricsService.ts`, `KaraokeStage.tsx`):** Corrección en el parser de letras LRC (`parseLrc`) para conservar intactos todos los renglones divididos o añadidos en el editor de metadatos aunque carezcan de timestamp, asignándoles `time: -1` y visualizándolos en su posición exacta del documento con badge ámbar `Sin marca (Fijar)` y pre-escucha contextual desde el verso anterior (`[▶ Escuchar]`).
- **Indicador de Discrepancias y Vaciado Masivo en Selección Múltiple:** Detección de valores divergentes entre pistas seleccionadas mostrando `<Varios/sin cambiar>` con pastilla `‹varios valores›`, botón de limpieza `X` y selección inmediata al foco (`Input.tsx`, `MetadataEditor.tsx`).
- **Eliminación y Purga Fisiológica de Tags ID3 / FLAC:** Vaciado atómico de marcos cuando un campo de texto se vacía o se limpia en bloque, eliminando marcos ID3 (`COMM`, `TCON`, `CATALOGNUMBER`, `TPE1`, `TPE2`, `TALB`, etc.) y Vorbis Comments FLAC en lugar de almacenar cadenas vacías (`id3_adapter.rs`, `flac_adapter.rs`).
- **Ecualizador Gráfico de 20 Bandas estilo AIMP:** Ventana flotante Obsidian Glass con 20 filtros biquad Web Audio API, curva spline SVG interactiva, faders con frecuencias intercaladas (31 Hz a 22 kHz), preamplificación (-15 a +15 dB), presets musicales y reinicio con clic derecho (`EqualizerModal.tsx`, `equalizerService.ts`).
- **Sincronización con VirtualDJ:** Importación masiva de BPM y clave armónica Camelot desde `database.xml` con barra de progreso, estimación de tiempo restante y visor de discrepancias de ruta (`virtualdj.rs`, `VirtualDjModal.tsx`).
- **Catalogación Fonográfica y Exportador Kumbia Sound:** Pestaña colapsable *Avanzadas* con activación contextual según formato físico (`45`, `LP`, `EP`, `CASSETE`, `CD`) y exportación a un único archivo CSV unificado UTF-8 con 32 encabezados estrictos RFC 4180 (`kumbiaSoundExport.ts`, `ExportMetadataModal.tsx`).
- **Barra de Herramientas Moderna con Iconos y Tooltips:** Botones limpios de solo icono con descripción al pasar el cursor, botones de selección directa (`Ctrl+A`, `Esc`) y menú desplegable con selección múltiple de formatos de audio (`HeaderToolbar.tsx`).
- **Consola Inferior Permanente de Reproducción (MusicBee):** Barra inferior en dos niveles con miniatura interactiva de carátula (40×40 px), transporte joya, contador de tiempo con alerta serena en rojo (<30s), botón EQ y calificación de 5 estrellas doradas (`MusicBeeBottomPlayer.tsx`).
- **Reproductor Inmersivo:** Vista completa a pantalla dividida con carátula en alta definición, número de pista gigante, ficha editorial con colores diferenciados y visualizador de espectro FFT (`PlayerView.tsx`).
- **Analizador de Discrepancias Ortográficas:** Auditoría fonográfica por columnas con unificación canónica y pila de Deshacer (*Undo*) (`DiscrepancyAnalyzerModal.tsx`).
- **Gestor y Optimizador de Carátulas:** Tarjeta de carátula compacta/expandida, visor modal HD con zoom y botón exclusivo de guardado independiente de carátula (`MetadataEditor.tsx`).

### ⚡ Rendimiento y Optimizaciones (`perf`)
- **Virtualización Masiva a 60 FPS:** Adopción de `@tanstack/react-virtual` para renderizar únicamente las filas visibles, manteniendo el consumo de memoria RAM plano en colecciones de hasta 50.000 pistas.
- **Desacoplamiento de Hilos Tokio y Rayon:** Separación estricta de tareas de E/S de disco (Tokio) y procesamiento matemático intensivo DSP (Rayon).
- **Optimización de Selectores CSS:** Sustitución de selectores universales lentos por selectores acotados por clase (`perf-no-shadow`, `perf-no-blur`), elevando la tasa de refresco a más de 55 FPS sostenidos en laptops con gráficos integrados.
- **Compresión Preventiva de Imágenes:** Optimización de peso de carátulas para evitar congelamientos en el Explorador de Windows.

### 🐛 Correcciones de Errores (`fix`)
- **Previsualización de Carátula Frontal Directa en Tamaño Original:** Teletransportación mediante `createPortal` a `document.body` para centrar la carátula en toda la ventana de la aplicación sin encajonamiento en el panel lateral derecho (`aside`), renderizado nativo 1:1, alternancia interactiva de zoom (ajuste/100%), resolución completa de contrastes en modo claro y oscuro para el botón de cierre `X` y píldoras flotantes técnicas legibles en ambos temas (`FullCoverModal.tsx`, `CoverArtDropzone.tsx`).
- **Corrección Integral del Modo Claro y Armonización Cromática:** Resuelto problema de contraste en el globo flotante de carpetas (*FolderQuickScrubber*), barras de desplazamiento de la tabla, menú contextual de columnas, drawer de cola del reproductor y ventana del ecualizador AIMP (`FolderQuickScrubber.tsx`, `TrackTable.tsx`, `ColumnHeaderMenu.tsx`, `PlayerView.tsx`, `EqualizerModal.tsx`, `Button.tsx`, `index.css`).
- **Configuración de `default-run`:** Declarado `default-run = "kumbia-tag"` en `Cargo.toml` para eliminar ambigüedades al ejecutar `cargo run`.
- **Reproducción Binaria Segura:** Implementada estrategia de carga en dos fases con `@tauri-apps/plugin-fs` como respaldo binario para garantizar la reproducción cuando el protocolo de assets directo es restringido por el sistema operativo.

### 📚 Documentación (`docs`)
- **Migración Integral al Sistema Documental Maestro v1.0:** Estructuración de `docs/` en 7 carpetas canónicas conforme a `00-INSTRUCCION-MAESTRA.md` y el Perfil 03 (Aplicación de Escritorio).
- **Regla Obligatoria de Reporte al Usuario:** Establecida en `AGENTS.md` y `GEMINI.md` la presentación obligatoria de la **Guía de Comprobación Visual Directa (Antes vs. Ahora)** tras cada entrega de cambios significativos.

---

## 2. Actualizar cuando

- Se realice una nueva entrega o versión de KumbiaTag.
- Se agreguen nuevas funcionalidades, optimizaciones o correcciones de bugs.
- Se modifiquen o agreguen documentos en `docs/`.
