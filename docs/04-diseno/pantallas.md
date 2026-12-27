# Especificación de Pantallas, Vistas y Ventanas Modales

> **Propósito:** Describir la composición visual, distribución de elementos, estados interactivos y ventanas modales de KumbiaTag.  
> **Responde a:** ¿Cómo está organizada cada pantalla de la aplicación? ¿Qué elementos contiene la barra de herramientas y la consola de reproducción? ¿Cómo se comportan los modales?  
> **Fuente principal de:** Especificación anatómica de las 3 vistas principales (Editor, Explorador, Reproductor), la consola inferior MusicBee, las 6 ventanas modales y el estudio integrado de calibración de letras.  
> **No contiene (ver):** Tokens de diseño y colores → [04-diseno/sistema-visual.md](./sistema-visual.md); Atajos de teclado y flujos → [02-requisitos/flujos-de-usuario.md](../02-requisitos/flujos-de-usuario.md).  
> **Depende de:** [04-diseno/sistema-visual.md](./sistema-visual.md).  
> **Entregar a otra IA para:** Maquetar nuevas vistas, refactorizar componentes de interfaz o diseñar pruebas de regresión visual.  
> **Estado:** VIGENTE · **Última revisión:** 2026-12-06 · **Describe la versión:** v0.10.0

---

## 1. 🖥️ Arquitectura General del AppShell

La ventana de KumbiaTag se estructura verticalmente en cuatro estratos inmutables:

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  [⚙️ Config ⌄]          [ 📝 Editor ]   [ 🧭 Explorador ]   [ 🎧 Reproductor ]         6.863 pistas  [🌙] │ <- Renglón 1: Configuración, Pestañas Centradas y Tema
├────────────────────────────────────────────────────────────────────────────────────────┤
│  [📁] [🔄] | [☑️] [⬜] [🎛️] | [✨] [📈] [📊] [🎧 VDJ] | 📁 F:\Musica... [🔍 Buscar...]  │ <- Renglón 2: Barra de Acciones y Filtros
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                        │
│                               ÁREA DE CONTENIDO ACTIVO                                 │
│        (Tabla Virtualizada + Inspector / Explorador Facetado / Reproductor)            │
│                                                                                        │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  [🖼️] [🔀] [⏮] [▶] [⏹] [⏭] [🔁] 🔊 [===●] [EQ] 02:15/-01:10 [FLAC] • "Cariñito"...    │ <- Consola Inferior MusicBee
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### 1.1. Cabecera Superior, Navegación Principal y Menú de Configuración
- **Título de Ventana Limpio y Unificado:** La barra de título de la ventana nativa despliega exclusivamente el icono de vinilo y el texto `Kumbia Tag`, eliminando el subtítulo secundario `Modern Audio Tagger & DJ Analyzer` para una estética limpia y profesional idéntica a suites fonográficas como TagScanner.
- **Pestañas de Navegación Centradas y Ampliadas:** el renglón usa tres columnas (Configuración a la izquierda, pestañas al centro, contador y tema a la derecha). Las pestañas principales (`Editor`, `Explorador`, `Reproductor`) quedan centradas en la barra y aumentan su tipografía a `text-[15px] sm:text-base` en negrita, con iconos de 18-20 px y contenedor con relieve interior.
- **Menú Desplegable Popover de Configuración (`⚙️ Configuración ⌄`):** Botón ubicado en el **extremo izquierdo** de la fila; conserva tamaño, estilo e iconografía. El popover se abre hacia la derecha y centraliza las preferencias de pantalla, atajos y hardware:
  - *Modo Laptop (Compacto & Optimizado):* Aplica todas las reducciones para optimizar la experiencia en pantallas portátiles (13"–15"). Desactiva filtros pesados de desenfoque por software (`backdrop-blur`), reduce la carga de la GPU integrada a 60 FPS estables y calibra la escala y márgenes compactos.
  - *Modo Monitor (Escala Completa):* Escala amplia y holgada con efectos visuales completos y tipografías grandes para monitores de escritorio externos de 24"+.
  - *Modal de Reinicio Obligatorio:* Al alternar entre perfiles, la aplicación solicita confirmación y ejecuta el reinicio de la ventana (`window.location.reload()`) para reconfigurar el pipeline de renderizado y garantizar el máximo rendimiento desde el arranque.
  - *Atajos del Estudio (desplegable):* sección informativa dentro del popover con `F2`, `Ctrl+Espacio`, `Enter`, `Espacio`, `[`/`]`, `Shift+[`/`]`, `L`, `Ctrl+Z`/`Ctrl+Y`, `Ctrl+Enter`/`Ctrl+S` y `Esc`, para consultar el mapa sin abrir el estudio.

---

## 2. 📝 Pestaña [ Editor ]: Tabla Virtualizada e Inspector

### 2.1. Tabla de Pistas Virtualizada
- **Reordenamiento Interactivo de Columnas (Drag & Drop):** Las columnas pueden reordenarse libremente arrastrando y soltando sus encabezados de izquierda a derecha con indicador visual vertical de inserción esmeralda/azul, o mediante los botones de desplazamiento rápido (`▲`/`▼`) en el menú contextual de columnas (`ColumnHeaderMenu.tsx`).
- **Resolución y Herencia de Metadatos Fonográficos:** Las columnas especializadas como *Compositor Real* y *Crédito Soporte* heredan automáticamente el valor de *Compositor* (`composer`) si no poseen un valor biográfico específico. De igual manera, la columna *Voz* hereda de *Cantante / Artista del Álbum* (`album_artist`).
- **Columna Estrellas (`rating`):** ubicada entre *Energía* y *Formato*, muestra una insignia ámbar con estrella y el número de estrellas guardadas (1–5) de cada pista; las canciones sin clasificación dejan la celda vacía. Es ordenable, reordenable, ocultable y se autoajusta como el resto; las instalaciones existentes la reciben una sola vez tras *Energía* sin perder su orden ni columnas guardadas.
- **Cursor Activo Amarillo Fluorescente (`#FACC15`):** Barra indicadora de 3 px a la izquierda y fondo ligeramente iluminado en la fila activa, permitiendo al usuario saber exactamente dónde está parado.
- **Selección en Bloque:** Tinte translúcido suave que preserva la legibilidad cromática de las columnas (Camelot, Sello, Formato).
- **Pista en Reproducción:** Destacada con un LED esmeralda pulsante y texto verde brillante sobre cualquier nivel de selección.
- **Cabeceras de Carpeta Compactas:** Fila separadora con información sintética: `♪ Conteo pistas · 🖼 Conteo fotos · ≡ Conteo letras`.

### 2.2. Filtros Multicriterio de Colección (Barra Superior del Editor)
- **Menú Desplegable Popover Multicriterio (`HeaderToolbar.tsx`):** Ubicado en el renglón 2 de la barra de herramientas junto al buscador, sustituye el antiguo filtro plano de formatos por un centro unificado de filtrado en tres dimensiones independientes y combinables:
  1. *Formatos de Audio:* Selección múltiple de extensiones detectadas (`MP3`, `FLAC`, `WAV`, `M4A`, etc.) o `Todos los formatos`, con indicador cromático y conteo exacto de pistas por formato.
  2. *Carátula / Portada:* Selector radio de 3 estados: `Todas las pistas`, `Con carátula` (resaltado en verde esmeralda) y `Sin carátula` (resaltado en ámbar) con estadísticas calculadas en tiempo real.
  3. *Letras de Canción:* Selector radio de 3 estados: `Todas las pistas`, `Con letra` (verde esmeralda) y `Sin letra` (magenta/rosa), ideal para auditar rápidamente qué canciones tienen letra y cuáles faltan por sincronizar o escribir.
- **Etiqueta Dinámica y Pastilla Contadora:** El botón del filtro refleja de forma compacta el estado activo (ej. `"Todos"`, `"FLAC"`, `"Sin carátula"`, `"Con letra"`, `"2 filtros"`), iluminando su contorno con borde esmeralda e incorporando una micro-insignia numérica cuando conviven múltiples dimensiones activas.
- **Acción Rápida de Limpieza:** Botón de un solo clic `[↺ Restablecer todo]` tanto en la cabecera como en el pie del popover para volver a la visualización de la fonoteca completa sin alterar otros parámetros.
- **Integración con Tabla Virtual y Selección:** El motor de filtrado opera de manera coordinada sobre `TrackTable.tsx`, la barra espaciadora, `selectAll` (`Ctrl+A`), `invertSelection` y selecciones de rango por `Shift+Clic`.

### 2.3. Panel Inspector de Metadatos (Columna Derecha)
- **Tarjeta de Carátula Ergonómica:** Alterna entre modo compacto (80×80 px) y expandido (192×192 px). Incluye formato, resolución, peso en KB, botón modal HD (icono de ojo) y botón exclusivo *Guardar Carátula*.
- **Estructuración Atómica de Metadatos (Sección A y B):**
  - *Sección A (Lanzamiento / Álbum):* Enfocada exclusivamente en atributos de la edición física (Nombre del Álbum, Año Prensaje, Catálogo, Sello y checkboxes de tipo de edición). Se eliminó la duplicación del cantante a nivel de álbum.
  - *Sección B (Pista Particular):* Alberga la catalogación atómica del fonograma (Lado, Pista, Título, Grupo, Compositor Real, Crédito Soporte, Género, BPM, Camelot y *Voz / Cantante Principal*). El cantante hereda automáticamente el valor de artista del álbum / cantante de la pista.
- **Formulario y Distribución Ergonómica de Campos:** Disposición en dos columnas para campos complementarios (*Grupo / Cantante*, *Año / Pista*, *Sello / Catálogo*, *BPM / Camelot*, *Compositor / Director Musical*).
- **Género a Ancho Completo:** El campo *Género* ocupa su propia fila al 100% del ancho del panel inspector, garantizando la lectura clara de taxonomías extendidas o múltiples subgéneros combinados (ej. `Cumbia Acordeon; Cumbia Sonidera; Chicha`).
- **Clasificación por Estrellas (metadato persistente):** en la pestaña **General**, entre la carátula y la sección *Principal*, hay un bloque ámbar **Clasificación** distribuido en dos filas: la superior muestra el icono, el título, el contador `N/5` y los distintivos `● PENDIENTE` o `‹varios valores›`; la inferior contiene las 5 estrellas clicables (`Star` de 16 px) y a la derecha **Limpiar** (o `Sin clasificar` cuando la nota es 0), evitando solapamientos en el ancho estrecho del Inspector. Las estrellas se rellenan en `amber-400` hasta la nota y muestran contorno gris/ámbar al pasar el ratón. Un clic marca 1–5 estrellas; repetir la estrella activa o pulsar **Limpiar** deja 0. Muestra `N/5`, el distintivo `● PENDIENTE` si difiere de lo guardado y `‹varios valores›` en selección múltiple con notas distintas (al marcar una estrella se unifica en todas las pistas seleccionadas). Se guarda con el formulario `Guardar` en el archivo como **POPM** (escala Windows 1/64/128/196/255 en MP3/WAV/AIFF) o **RATING** (`1`–`5` en FLAC/M4A); Windows Explorer lo muestra como **Clasificación** en las propiedades del MP3. Las estrellas se retiraron de la consola inferior MusicBee.
- **Armonía Visual en Letra y Comentario con Botón Expandir Frontal:** Las casillas de *Letra de la canción* y *Comentario* conservan intacta su proporción limpia y compacta original de 4 filas (`rows={4}`, `resize-none`), sin empujar ni desalinear el resto de metadatos. Cada una incorpora en su cabecera un botón dedicado `[⛶ Expandir]` que abre el nuevo editor modal frontal de pantalla completa (`ExpandedTextModal.tsx`) para redacción cómoda y sin distracciones.
- **Importador de Letras desde `.txt`:** El área de texto de letras incluye un botón superior de carga directa de archivos `.txt` / `.lrc` y admite arrastrar y soltar (*drag & drop*) archivos de texto directamente sobre la caja, cargando el contenido en UTF-8 al instante.
- **Indicador de Discrepancias en Lote (`<Varios/sin cambiar>`):** En selección múltiple, cualquier campo con valores discrepantes entre las pistas seleccionadas muestra el texto itálico y distintivo `<Varios/sin cambiar>`, acompañado por la pastilla `‹varios valores›` y un botón rápido de limpieza `X`.
  - *Conservación selectiva:* Si se mantiene intacto `<Varios/sin cambiar>`, cada pista conserva sus valores originales sin alterarse.
  - *Vaciado y eliminación atómica:* Si el usuario borra el campo o hace clic en el botón `X`, al guardar se eliminan físicamente los marcos correspondientes en los tags ID3 (`COMM`, `TCON`, `CATALOGNUMBER`, etc.) y Vorbis Comments de FLAC a través de todas las pistas seleccionadas.
  - *Sobrescritura unificada:* Si el usuario escribe un nuevo valor, se unifica de manera homogénea en toda la selección.
  - *Selección al foco:* Al hacer clic en un campo con discrepancia, el texto se auto-selecciona para edición o borrado inmediato en 1 tecla.
- **Pestaña Desplegable "Avanzadas":** Se activa contextualmente según el formato físico seleccionado (`45`, `LP`, `EP`, `CASSETE`, `CD`) para catalogación fonográfica especializada.
- **Botón de Guardado:** Muestra el número exacto de cambios pendientes (`Guardar n cambios · Ctrl+S`) junto al botón *Descartar*.

### 2.4. Decisiones Visuales Transversales (Contrato de Diseño)

Estas cinco reglas aprobadas se aplican en todas las pantallas y no dependen del contexto de una sola vista. Cualquier cambio futuro debe actualizar esta sección y, si altera tokens, `sistema-visual.md` (ver `DEC-030`).

1. **Carátula del Inspector compacta/expandida:** 80×80 px en modo compacto y 192×192 px en modo expandido, con formato, resolución, peso, visor HD y botón independiente *Guardar Carátula*. Vive en el panel derecho del Editor.
2. **Chip de selección activa:** cuando hay pistas seleccionadas, la barra superior muestra un contador ámbar (`bg-amber-400/10`, borde `amber-500/30`, `text-[10px]` monoespaciado) con el número exacto. Desaparece al vaciar la selección; no ocupa espacio cuando vale cero.
3. **Miniatura de la consola inferior:** 40×40 px con la carátula real de la pista sonando. Al hacer clic navega al Reproductor Inmersivo; no es un botón de reproducción.
4. **Avatares con retrato:** 48 px (`w-12 h-12`, `rounded-lg`) en el directorio lateral del Explorador. Orden de resolución: retrato local del artista (`AppData/artists`) → **imagen precargada del lote** (`src/assets/entity-images/`, p. ej. logos de sellos) → **monograma de iniciales** con degradado tonal determinista y contraste alto en claro y oscuro. Solo los **álbumes** usan la carátula de una pista como respaldo (su portada es su imagen natural). Si cualquier imagen falla al cargar (`onError`), se pasa al siguiente candidato o al monograma: nunca aparece un icono de imagen rota. El retrato nunca se escribe en el audio.
5. **Cursor activo de 3 px:** barra amarilla fluorescente (`#FACC15`) de 3 px en el borde izquierdo de la fila activa de la tabla, con fondo ligeramente iluminado. No se sustituye por un borde completo ni por un cambio de tipografía.

---

## 3. 🧭 Pestaña [ Explorador ]: Auditorías y Detector de Versiones

- **Contexto de reproducción y referencia única (`lyricsReference.ts`, `trackContext.ts`):** la canción de referencia se deriva siempre de las stores existentes, nunca de un estado paralelo: prioridad para `currentTrack` del reproductor (aunque esté pausado) y, solo si no hay pista en el reproductor, para la única pista seleccionada en el Editor (`selectedPaths` con un elemento; con selección vacía o múltiple no hay referencia). Al entrar al Explorador sin un destino explícito (`explorerTarget` de la barra MusicBee o metadatos), si hay referencia se abre su contexto por defecto: **Álbum** si existe; si no, **Grupo** y después **Cantante**. Si ya se estaba viendo una entidad que contiene la pista, solo se selecciona la producción que la contiene. Un destino explícito prevalece sobre este contexto automático. Mientras el Explorador permanece abierto, cambiar de canción actualiza la referencia pero no arrastra la navegación. Cambiar de pestaña no pausa, reinicia ni altera la pista del reproductor.
- **Barra «Canción de referencia»:** encima de la cabecera de la entidad activa se muestra una franja con icono de estado (play/pausa/nota), título, artista y álbum de la referencia, y una insignia de origen: `En reproducción` (esmeralda, sonando), `Canción activa` (esmeralda, pausada) o `Selección del Editor` (azul cielo). A la derecha incluye botones de contexto **Álbum**, **Grupo** y **Cantante** (solo los campos disponibles, con su valor truncado y estado activo `aria-pressed` en esmeralda) que limpian facetas/búsqueda y abren la producción que contiene la pista; el botón **Coincidencias** abre la subpestaña `Versiones (Letras)`. En la tabla de canciones, la fila de la pista de referencia lleva la insignia `Referencia` (y borde esmeralda si además es la pista activa del reproductor; azul si solo es la selección del Editor).

El Explorador ofrece cuatro sub-vistas que se adaptan al filtro activo:
1. **Contenido: Discografía / Contenido / Producciones:** cambia de nombre según la entidad. Cantantes y grupos muestran su discografía; un álbum muestra su contenido; género, año, sello, BPM, Camelot y energía muestran sus producciones. Las cuatro subpestañas permanecen visibles.
   - **Criterios de agrupación:** el selector **Navegar Por** ofrece Cantantes, Grupos, Álbumes, Géneros, Años, Disqueras/Sellos, **BPM**, **Camelot** y **Energía**. Los tres últimos permiten llegar desde la barra de reproducción al grupo exacto de la pista que suena.
   - **Filtros facetados (Género, Década, Sello y Calificación):** cuatro selectores combinables en el panel izquierdo. Cada opción muestra un conteo contextual calculado sobre las otras tres facetas activas; el botón **Limpiar** restablece las cuatro y la selección de artista. Los filtros se aplican antes de agrupar y se conservan en `explorerSession`. Los valores separados por `;` se cuentan por separado: `Cumbia; Chicha` suma una pista a cada género y `Infopesa; Sono Radio` a cada sello. **Calificación:** el selector ofrece `Todas las calificaciones`, `★ Favoritas (4★ o 5★)`, `★ 5 estrellas`, `4`, `3`, `2`, `1` y `Sin clasificación`, cada uno con su conteo contextual; una pista de 4 o 5 estrellas cuenta a la vez en su valor exacto y en Favoritas. **Jerarquía de género:** el orden del campo define el papel; el primer valor es el **género principal** y los siguientes son **complementarios**. Al filtrar por un género, el **directorio izquierdo** abre una sección global **Todas las canciones con _género_** con el total de coincidencias y una entrada propia que reúne todas las canciones en cualquier posición; debajo se divide en **Género principal** y **También aparece como género complementario**; cada entidad cae en un solo bloque, los bloques sin resultados se ocultan y se respeta el orden y la búsqueda vigentes.
   - **Retrato del artista o grupo:** la cabecera muestra una foto local del artista (WebP de 512 px en `AppData/artists`) o la imagen precargada del lote; si no hay imagen, muestra el monograma de iniciales (misma paleta determinista que el directorio). Solo las entidades de tipo **Álbum** usan la portada del disco como respaldo; el resto de entidades (cantantes, grupos, sellos, géneros, años, BPM, Camelot, energía) nunca muestran una portada ajena. Al pasar el ratón aparecen las acciones de siempre: lupa para previsualizar la imagen en grande (solo si hay imagen), cámara para agregar o cambiar la foto y `×` para quitarla. El nombre se muestra más grande (`text-3xl` a `text-4xl`) junto con sus estadísticas en `text-sm`; en la tarjeta del disco, el cantante y el grupo suben a `text-sm` en monitor. La foto no se escribe en el audio ni en sus tags.
   - **Panel de la producción:** en **Toda la discografía** muestra la foto del artista o grupo; en un álbum concreto muestra su carátula (o el marcador de vinilo si el álbum no tiene portada).
   - **Listado de canciones:** columnas `#`, Título, Cantante/Grupo, **Género**, Formato, BPM, Key, Duración y Plays. El grupo se muestra en `slate-800`/`slate-200` para que no se pierda sobre el fondo. Junto al título, las pistas clasificadas muestran una insignia ámbar con una estrella y la nota (`★ 4`), con tooltip «Clasificación: N de 5 estrellas».
   - **Cabecera y subpestañas:** retrato de 80 px (56 px en laptop), nombre hasta `text-4xl` y subpestañas en `text-sm` con iconos de 16 px. El espacio adicional se toma del listado de discografía.
   - **Carrusel de producciones:** la primera tarjeta es **Toda la discografía**, con la foto del artista, el total de temas y reproducción completa. No suma al contador de producciones: el encabezado sigue mostrando solo las producciones reales.
   - **Directorio Lateral y Avatares de Entidad (`ArtistAvatar` / `LazyArtistAvatar` + `EntityMonogram`):** La barra lateral izquierda despliega avatares de 48 px (`w-12 h-12`) con esquinas redondeadas (`rounded-lg`). Carga prioritariamente el retrato fotográfico personalizado de la entidad (`AppData/artists`) mediante suscripción reactiva en tiempo real; si no hay retrato, usa la imagen precargada del lote (sellos). Sin imagen, muestra un **monograma** de iniciales calculado automáticamente por `entityMonogramUtils`: ignora apodos entre comillas y aclaraciones entre paréntesis (`Alberto Amorós Cortijo "Rocky"` → `AA`; `(Sin especificar)` → `SE`), usa una sola inicial para nombres de una palabra y asigna un tono estable por tipo + nombre (hash FNV-1a) entre 10 degradados de la paleta de la app, con texto oscuro sobre fondo claro y texto claro sobre fondo oscuro. Solo al navegar por **Álbumes** se usa la carátula como respaldo. Las tarjetas de **Afinidad Musical** reutilizan el mismo monograma en lugar de iniciales planas. La tipografía de los nombres en el listado asciende a `text-sm font-semibold` con ancho calibrado (`w-60 md:w-68` en laptop, `w-72 md:w-80` en monitor) para una lectura clara y ergonómica. **Con un género filtrado**, el directorio abre una sección global violeta de 10 px (**Todas las canciones con _género_**) con el total de temas y una entrada de colección titulada con el nombre del género que incluye un icono de lista, el conteo y un botón de reproducción; debajo inserta dos encabezados compactos: **Género principal** (fondo esmeralda tenue) y **También aparece como género complementario** (fondo azul cielo tenue), cada uno con icono de nota, el nombre del género y el conteo de cantantes, grupos, álbumes, géneros o sellos según el criterio activo. La sección global aparece siempre primero; el bloque complementario solo cuando tiene resultados. Al navegar por **Géneros**, el género filtrado no se repite en los bloques clasificados porque ya está en la entrada global. Al seleccionar la entrada global, el panel derecho muestra la pestaña **Canciones** con la tabla completa (todas las coincidencias en una sola lista), el botón **Reproducir todo** y sin carrusel de producciones.
   - **Rendimiento:** las carátulas se muestran como miniaturas JPEG de 256 px cacheadas en disco; la barra lateral carga los avatares de forma perezosa y las suscripciones a las stores son selectivas (`useShallow`), por lo que el Explorador no se re-renderiza con el `currentTime` del reproductor.
   - **Estadísticas:** el panel de la subpestaña 3 se calcula sobre las pistas de la entidad; no cuenta la biblioteca completa.
   - **Clasificación y Agrupación de Singles 45 RPM:**
     - *Detección por Prefijo Numérico del Álbum:* Si el nombre de álbum inicia con un prefijo numérico de 1 a 3 dígitos (ej: `01 A1`, `01 B1`, `02 Lado A`, `02 Lado B`, `10`, `20`), la vista extrae el prefijo normalizado (`01`, `02`, `10`) y agrupa ambos lados del disco (Lado A y Lado B) bajo una sola producción fonográfica unificada con la etiqueta y badge de **`45`** (en lugar de tratarlos como LPs independientes). Se descartan años de 4 dígitos (1900–2099) y compilaciones con palabras clave de LP (`años`, `aniversario`, `éxitos`, `volumen`, `cañonazos`, `antología`, `disco de oro`).
     - *Detección por Metadato `release_format`:* Si los archivos poseen el metadato explícito `release_format` (`45`, `Single`, `Sencillo`), se agrupan y etiquetan de forma prioritaria con badge `45`.
     - *Álbumes completos al navegar por entidad (`buildReleaseDiscKey`):* al agrupar por **Grupo**, **Cantante** o **Álbum**, la clave de producción usa la entidad activa como alcance y no el artista secundario variable de cada pista. Así un LP con temas cantados por distintos vocalistas (`album_artist` diferente por pista) se muestra como una sola producción con todas sus pistas; antes se partía en varios álbumes con el mismo título y solo aparecía un subconjunto de temas. En facetas generales (Género, Año, Sello, BPM, Camelot, Energía) se sigue usando el grupo/artista de la pista para no fusionar producciones homónimas de intérpretes distintos. La misma regla une los lados A/B de un 45 con vocalistas distintos.
     - *Badges Físicos de Vinilo y Colores:* El distintivo de formato proyecta `45 (X temas)` en estilo vinilo rojo/rosa (`bg-rose-950/80 text-rose-300 border-rose-500/40`), mientras que los LPs mantienen `LP (X temas)` en ámbar/oro (`bg-black/80 text-amber-300 border-amber-500/30`). En el carrusel de producciones, el badge superior de la carátula proyecta `45` de forma concisa.
     - *Ordenación Interna de Lados:* Las pistas de un 45 se ordenan automáticamente situando el Lado A antes del Lado B (verificando `physical_side` 'A'/'B', `track_number` o marcas `Lado A` / `A1` / `Lado B` / `B1` en títulos y nombres de archivo). En la columna `#` de la tabla de temas, se despliega el lado físico de vinilo (`A`, `B`) cuando está disponible.
2. **Afinidad Musical:** compara entidades del mismo tipo: cantantes con cantantes, grupos con grupos, álbumes con álbumes, géneros con géneros, años con años y sellos con sellos. Para álbumes pondera la distribución de géneros (similitud coseno), cantantes/grupos compartidos, sello, época y BPM; los factores ausentes se descartan y los pesos se renormalizan. Los candidatos salen de la biblioteca completa y el objetivo usa todas sus pistas, sin las facetas activas.
3. **Estadísticas:** resumen y panel de categorías filtrado a la entidad activa. Se oculta la dimensión equivalente al filtro (Cantantes, Grupos, Géneros, Años o Sellos) y se mantienen las demás; incluye el conmutador Reproducciones/Pistas únicas, búsqueda y Top 10/20/50. La cabecera, el directorio y las tarjetas usan la misma cifra de reproducciones. El icono de gráfico de la cabecera **Top Más Reproducidas** abre esta subpestaña.
4. **Versiones (Letras) — coincidencias atómicas por canción:** la subpestaña **Coincidencias de Letras** compara la letra de **una única canción de referencia** (la derivada por `lyricsReference.ts`: pista activa del reproductor o, sin ella, la única pista seleccionada en el Editor) contra el resto de temas de la biblioteca con letra. Nunca usa como conjunto de referencia el álbum, el grupo, el cantante ni la discografía de la entidad que se está navegando. La comparación normaliza minúsculas/acentos/puntuación/etiquetas LRC y mide el solapamiento Jaccard de palabras clave sin stopwords con umbral del **45 %** (`MIN_LYRIC_SIMILARITY`), ordenando las coincidencias de mayor a menor similitud y excluyendo la propia pista de referencia. Como el escaneo masivo quita el texto de las letras y solo conserva `has_lyrics`, `useLyricReferenceMatches` carga las letras necesarias bajo demanda con `readTracksMetadata` en lotes de 16 y las cachea en memoria; si la pista ya no declara `has_lyrics`, no reutiliza una letra cacheada. **Estados:** sin referencia válida no se ejecuta ninguna búsqueda (tarjeta «Selecciona una canción de referencia»); con referencia sin letra muestra «La canción de referencia no tiene letra» y un atajo **Abrir en Editor**; mientras carga muestra un indicador; con resultados muestra una tarjeta por coincidencia con botón de reproducir/pausar, similitud porcentual, metadatos, extracto de letra y un buscador que filtra por título, artista, álbum o letra. **Editar en Lote** selecciona la referencia y todas sus coincidencias y abre el Editor. Cambiar de canción en el reproductor mientras el Explorador está abierto actualiza la referencia y recalcula las coincidencias sin mover la navegación; navegar por álbum/grupo/cantante cambia solo el fondo (la canción de referencia y sus coincidencias no cambian).

---

## 4. 📻 Consola Inferior Permanente de Reproducción (MusicBee)

- **Miniatura Interactiva (40×40 px):** Muestra la carátula real del disco sonando. Al hacer clic, navega de inmediato a la vista del Reproductor Inmersivo.
- **Barra de Progreso con Contorno de Alto Contraste:** En el borde superior de la consola hay un área de clic de 12 px de alto con un riel centrado de 8 px (10 px al hover), borde de 2 px azul cielo (`sky-600` en modo claro y `sky-400` en oscuro con resplandor), fondo `slate-200`/`slate-800`, relleno degradado esmeralda y tirador circular blanco con borde azul siempre visible en la posición actual. El clic en cualquier punto busca esa posición, el hover muestra el tiempo destino y el título indica `tiempo actual / duración`.
- **Controles Joya:** Botones maquinados con pulsación táctil (`active:translate-y-[1px]`) para Play/Pause, Stop, Anterior, Siguiente, Aleatorio y Repetición.
- **Contador de Tiempo con Alerta Serena:** Formato `MM:SS / -MM:SS`. Cuando restan menos de 30 segundos, el tiempo restante adopta un color rojo nítido y fijo, eliminando animaciones parpadeantes molestas.
- **Botón Ecualizador (EQ) y Acceso a Karaoke:** Acceso directo a la ventana AIMP con badge iluminado si está activo, y botón dedicado de acceso directo al modo Karaoke (`[🎤 Karaoke]`).
- **Zona Central en Dos Pisos (Adaptativa y Anti-Solapamiento):**
  - *Distribución 4 + 4:* el piso superior concentra la identidad y el piso inferior los datos técnicos, con cuatro elementos visibles en cada uno.
  - *Piso 1 (Identidad Principal):* Título de la obra (`font-semibold`, hasta 420 px sin colisiones) • Grupo orquestal con icono `Users` (esmeralda) • Cantante solista con icono `Mic2` (azul cielo) • **Álbum** con icono `Disc` y estilo itálico. El título no es interactivo; Grupo, Cantante y Álbum son botones que abren el Explorador en su valor. Separadores visuales sutiles `•` (`text-slate-400/60 dark:text-white/20`) y tipografía sin compresión negativa (`tracking-normal`).
  - *Piso 2 (Catalogación Técnica):* Género con icono `Music2` dentro del badge morado • BPM con icono `Activity` • Camelot con icono `KeyRound` • **Energía** con icono `Zap` y el nivel `/10`. Todos son botones que abren el Explorador agrupado por ese metadato. El padding derecho compensatorio y los límites de ancho (`max-w`) evitan el recorte de caracteres.
  - *Navegación desde metadatos:* Grupo → Explorador agrupado por `artist`; Cantante → `album_artist`; Álbum → `album`; Género → `genre`; BPM → `bpm`; Camelot → `key`; Energía → `energy`. Al llegar se limpian las facetas, se selecciona el valor exacto y se muestra su contenido. El título del tema no tiene icono ni clic.
  - *Régimen de Densidad Laptop/Monitor:* Contenedor flexible con espaciado vertical calibrado (`gap-1` en laptop a `gap-1.5` en monitor) y espaciado horizontal holgado (`gap-2.5` a `gap-3.5`), aprovechando armónicamente todo el espacio vacío horizontal sin apiñar los elementos ni colisionar entre sí.
- **Clasificación por Estrellas (movida al Inspector):** las estrellas ya no están en la consola inferior; la calificación se edita en el bloque **Clasificación** del Inspector (§2.3), se guarda como metadato del archivo y se filtra en el Explorador (§3).

---

## 5. 🎧 Vista Reproductor Inmersivo (Pantalla Unificada)

- **Mitad Izquierda (Carátula de Álbum):** Carátula estática de gran tamaño al $100\%$ de nitidez dentro de un contenedor centrado con esquinas redondeadas (`rounded-2xl`) y sombra profunda, sin recortes ni zoom distorsionado. Se eliminaron los botones duplicados de reproducción y formato de la esquina inferior izquierda para mantener la pieza gráfica limpia y despejada. En la esquina superior derecha se proyecta el número de pista gigante (`#01`, `#02`) y en la superior izquierda el botón `[← Volver]`.
- **Mitad Derecha Unificada (Cabecera Integrada, Ficha Subida al Tope y Karaoke Expansivo):**
  - *Arquitectura Visual de Tres Pisos Cohesiva:* El panel derecho integra de forma fluida y natural sus tres niveles funcionales sin botones flotantes invasivos ni vacíos oscuros artificiales:
    1. **Cabecera Integrada de la Tarjeta:** Ubicada en el borde superior de la tarjeta; despliega el distintivo *"Ficha Fonográfica"* con indicador dinámico de BPM, el botón `[ListMusic Cola]` a su lado y, en el extremo derecho, **únicamente** el botón `[⚙️ Herramientas]`:
       - **Selector de Densidad (Laptop vs. Monitor):** Botonera segmentada con iconos alusivos que permite alternar entre `Modo Laptop` (diseño compacto con paddings de 10-14 px, tipografías calibradas, mini-cola de 90 px con snap por fila y teleprompter optimizado) y `Modo Monitor` (diseño holgado con tipografías `text-5xl` a `text-6xl`, mini-cola de 114 px y paddings amplios de 24 a 32 px para monitores de 24 a 32+ pulgadas). Se auto-detecta por altura de viewport (`window.innerHeight < 860`) y persiste en `localStorage` (`kumbia_player_density`).
       - Botón `[ListMusic Cola]` (movido junto al rótulo de la ficha): abre el drawer para añadir pistas desde la biblioteca o vaciar la lista.
       - Botón `[⚙️ Herramientas]` (único en el extremo derecho): abre el drawer con el estudio de letras, el ecualizador y LRCLIB.
    2. **Ficha Editorial Compacta con Mini-Cola de 3 Temas:** Dispuesta al tope con alineación superior natural sin vacíos muertos. Despliega el nombre del grupo orquestal (`text-2xl` a `text-4xl`), badges lineales de metadatos, título del tema (`text-xl` a `text-3xl`) y el recuadro interactivo de cola calibrado exactamente para 3 pistas visibles (~90 px en laptop / ~114 px en monitor) con scroll magnético `snap-y snap-mandatory` para navegación limpia e inmediata sin ocupar espacio excesivo.
    3. **Lienzo de Letras por Estrofas (Estrofa Fija sobre el Lenguaje Visual de main):** La letra se agrupa en estrofas, pero conserva el escenario inmersivo del reproductor: fondo Aurora, texto centrado y verso activo protagónico.
       - **Fondo:** malla de gradiente vivaz con 3 orbes saturados y un hueco central, **reactiva al espectro de audio** (escala 1.00–1.07 y opacidad 0.86–1.00 según los graves), con 6 paletas bimodales, control de pausa, scrim central que protege la letra y micro-espectro orgánico. El bloque «Fondo Aurora del Escenario» sigue disponible en el panel de herramientas.
       - **Agrupación:** `groupStanzas` divide la letra por cortes explícitos (`isStanzaStart`), pausas que superan `max(2.5 × mediana, 5 s)`, pasajes instrumentales (`♪`) y un tope de 6 líneas por estrofa. Las estrofas largas se parten por el mayor hueco que deje al menos dos versos a cada lado.
       - **Cabecera de estrofa:** fila monoespaciada de 14 px en `font-bold`, que muestra únicamente `Estrofa N / total`, alineada a la izquierda. Usa **rojo**: `red-700` al 75 % en estrofas inactivas y `red-600` en la activa (en oscuro, `red-300` y `red-400`). La fila se centra con un ancho máximo de `4xl`. Las estrofas cuyos versos quedan todos fuera del foco no muestran cabecera, para evitar títulos sueltos sin letra.
       - **Tipografía:** texto centrado con `tracking-tight`. El verso activo escala a `text-4xl → text-7xl` en monitor y `text-2xl → text-4xl` en laptop, en `font-black` esmeralda con resplandor (`drop-shadow`) y `scale-[1.03]`. El verso siguiente se muestra más pequeño, en `text-xl → text-4xl`, y crece al tamaño activo cuando le toca sonar.
       - **Graduación por distancia:** todo lo ya cantado queda en gris apagado (`slate-400`/`slate-500` al 25 %) y conserva el tamaño del verso siguiente, para no colapsar la altura de la lista. Hacia abajo, el siguiente baja a 80 % de opacidad, el segundo a 45 %, el tercero a 20 % y a partir del cuarto se oculta (visible al hacer scroll manual). En monitor, los dos primeros escalones ya no llevan desenfoque.
       - **Sin rombo:** el énfasis lo da el propio verso activo; no hay marca lateral.
       - **Movimiento:** se conserva el desplazamiento vertical de renglón a renglón con `translate3d` y 420 ms. El tamaño de los versos cambia de forma instantánea y el ancla se mide una sola vez, cuando el layout ya tiene su tamaño final. Las estrofas se apilan dentro de ese mismo flujo.
       - **Nota musical manual (`♫`):** se inserta con **Insertar nota** del estudio de calibración (§7) **sin tiempo**. Es una operación estructural: la nota no aparece hasta que el usuario le marca inicio/final con los controles habituales. Cuando tiene timestamp, empieza en su inicio y se mantiene hasta su final o la siguiente línea con tiempo. La nota entra en 300 ms (escala 0.85 → 1, opacidad 0 → 1) y late con una seno de período `60000 / BPM` (amplitud 0.06); sin BPM válido usa 4 s y 0.04. Solo se animan `transform` y `opacity` sobre un único elemento. **No se calcula por mediana ni por huecos:** si no hay un `♫` sincronizado, no aparece la nota.
       - **Color de la letra:** botón rápido en el escenario (junto a la paleta) y selector de 6 colores en el panel de herramientas. El color elegido se aplica al verso activo y a su resplandor; el resto de la jerarquía visual no cambia.
       - **Animación del verso:** dos estilos. **Resaltado** (predeterminado) ilumina la línea completa. **Barrido** pinta el verso de izquierda a derecha con el color elegido: el texto pendiente queda en gris, el borde avanza con el reloj del audio y cada palabra se recorta por separado para que una línea partida en dos filas se pinte en orden de lectura. El recorte vertical deja 0.25 em de aire arriba y abajo para que las descendentes (`g`, `p`, `q`) y los acentos se pinten completos. Se elige en **Animación de la Letra** del panel de herramientas o con el botón rápido del escenario, y la preferencia se recuerda entre sesiones. Con `prefers-reduced-motion`, el verso se pinta completo de inmediato.
       - **Fin del barrido:** cada verso termina en su ancla de fin si existe; si no, en el inicio de la siguiente línea menos 20 ms. El último verso usa la duración de la pista. Las anclas de tiempo manuales (`[mm:ss.xx]` sin texto) se conservan y se etiquetan **Fin de la línea anterior**; el escenario solo las lee, no las edita. La antigua franja de edición con **Finalizar verso**, el chip **Fin MM:SS.cc** y los botones **Salir/Cancelar** ya no existen: escribir y ajustar tiempos se hace en el estudio integrado (§7).
       - **Pasaje instrumental:** cápsula central esmeralda con nota musical (`Music2`, 16 px) que flota 3 px cada 3.2 s mientras el pasaje está activo; barra esmeralda de 4 px que se vacía con `transform: scaleX(1 → 0)` y cuenta de entrada de 3 s (tres puntos que se apagan + `Entra en N`) cuando el hueco es ≥4 s. La barra se reancla en seek, pausa y reanudación. Con `prefers-reduced-motion`, la nota y la barra quedan estáticas y la cuenta se sustituye por `Restan N s`.
       - **Sin edición incrustada:** el escenario no tiene modos de edición ni grabación propios. Escribir, marcar, ajustar y guardar ocurre en el estudio integrado de calibración (§7); aquí solo se reproduce la letra. La franja del escenario muestra **solo** las cuatro opciones de personalización: color del degradado, color de la letra, efecto de barrido y reanudar/pausar la animación fluida. El acceso al estudio vive en **Herramientas → Calibrar letra**.
       - **Marcadores manuales:** los pasajes `♪` y las notas `♫` se insertan desde las acciones por fila del estudio (§7) sin tiempo y se ordenan por tiempo una vez sincronizados, se pueden eliminar con **Eliminar línea**. Las anclas de tiempo (`[mm:ss.xx]` sin texto) que siguen a un verso se muestran como **Fin de la línea anterior** y fijan el final de su barrido; las demás se muestran como **Ancla de tiempo**. Ninguna se renderiza en el karaoke ni cuenta como estrofa, pero todas se conservan al guardar.
- **Drawer Lateral de Herramientas y Ajustes del Reproductor:** Panel deslizante derecho que agrupa de manera organizada:
  - Diseño de Pantalla: selector de densidad de pantalla (`Laptop` vs. `Monitor`) y conmutador para mostrar/ocultar el recuadro de 3 pistas en cola.
  - Herramientas de Letras: estado de sincronía y botón `[🎵 Calibrar letra]` **siempre disponible** (abre el estudio en el modo que corresponda; con la letra vacía abre el modo **Texto** para escribirla). Debajo, `[✏️ Editar Timestamps]` (modo **Ajuste fino**) y `[⚡ Grabar con Espacio]` (modo **Sincronizar**), disponibles también sin letra, y `[🔍 Buscar Letra Online (LRCLIB)]`. La búsqueda se aborta al cambiar de pista, descarta respuestas de más de 2 MB o letras de más de 64 KB y pide confirmación si la pista ya tiene una letra local.
  - Acústica y Espectro FFT: visualizador de espectro reactivo de 24 barras en tiempo real y botón directo al Ecualizador de 20 bandas (AIMP).
  - Preferencias: visor/ocultador del resumen de 3 pistas en la Ficha Editorial.
  - Diagnóstico y Rendimiento: botón directo `[🧪 Test de Rendimiento // Profiler]` para alternar el HUD de telemetría de FPS, tareas largas y aislamiento de efectos (con atajo global `Ctrl+Shift+P`).
- **Drawer de Cola de Reproducción:** Panel lateral deslizable para buscar temas en la cola, agregar canciones de la biblioteca o vaciar la lista.

---

## 6. 🪟 Catálogo de Ventanas Modales y Herramientas

| Modal / Panel | Componente React | Propósito y Contenido |
| :--- | :--- | :--- |
| **Profiler de Telemetría A/B** | `PerfDebugPanel.tsx` | HUD flotante de monitorización en vivo (`Ctrl+Shift+P`) con FPS instantáneo, min/avg/p95/1% low, tareas largas (>50ms), heap JS y conmutadores de aislamiento A/B de sombras, filtros, desenfoques y animaciones. |
| **Ecualizador AIMP** | `EqualizerModal.tsx` | Ventana Obsidian Glass de 20 bandas (31 Hz a 22 kHz), curva spline interactiva, faders intercalados, preamplificación, selector de presets y reinicio con clic derecho. |
| **Sincronizador VirtualDJ** | `VirtualDjModal.tsx` | Selector de `database.xml`, barra de progreso con tiempo restante, visor de coincidencias y discrepancias de ruta de audio. |
| **Exportador Kumbia Sound** | `ExportMetadataModal.tsx`| Generador de CSV RFC 4180 de 31 columnas para ingesta fonográfica masiva con validación previa de invariantes. |
| **Analizador de Tempo DSP** | `AnalyzerModal.tsx` | **Retirado en v0.9.0.** El BPM se importa desde VirtualDJ o se edita a mano. |
| **Renombrador Masivo** | `BatchRenamerModal.tsx` | Renombrador en dos fases con previsualización en vivo, tokens de formato y prevención de colisiones. |
| **Analizador de Discrepancias** | `DiscrepancyAnalyzerModal.tsx` | Auditoría ortográfica por columnas críticas con unificación canónica y pila de Deshacer (*Undo*). Incluye detector y reparador especializado de caracteres corruptos de reemplazo unicode (`\uFFFD` / ) y secuencias mojibake en títulos, metadatos y letras (Karaoke), con sugerencias automáticas de tildes en español y decodificación tolerante ANSI/Windows-1252. |
| **Visor de Carátula en Tamaño Original** | `FullCoverModal.tsx` | Lightbox flotante frontal directo renderizado vía portal en `document.body` para centrarse sobre toda la ventana de la aplicación, proyectando la carátula al 100% en tamaño original nativo o ajustada a pantalla con alternancia de zoom interactivo (1:1), controles armonizados para modo claro y oscuro, y cierre inmediato mediante fondo o Esc. |
| **Editor de Texto Extendido (Letra / Comentario)** | `ExpandedTextModal.tsx` | Ventana modal frontal directa renderizada vía portal en `document.body` sobre toda la aplicación (backdrop desenfocado, `z-[9999]`), con gran área de texto monoespaciada, contadores de líneas/caracteres, carga y arrastre de archivos `.txt`/`.lrc`, botones directos de portapapeles `[📋 Copiar]` y `[📥 Pegar]`, menú contextual flotante en clic derecho (Cortar, Copiar, Pegar, Seleccionar todo, Limpiar), soporte blindado de atajos (`Ctrl+C`, `Ctrl+V`, `Ctrl+X`, `Ctrl+A`, `Esc` para salir, `Ctrl+Enter` para aplicar) y sincronización inmediata con el inspector. |

---

## 7. 🎼 Estudio de Calibración de Letras (Fase 1 integrada)

Superficie de trabajo dedicada a escribir, marcar y ajustar la letra de una pista. Se abre integrada en la ventana principal o en una **ventana independiente** que puede colocarse en la segunda pantalla; ambas variantes comparten el mismo workspace, store y contrato de sesión.

### 7.1. Puntos de Entrada
| Origen | Control | Modo inicial |
| :--- | :--- | :--- |
| Inspector del Editor | Botón `[🎵 Calibrar letra]` junto a la cabecera de *Letra de la canción* | Solo aparece con **una única pista seleccionada**. El modo se elige según la letra: `Texto` sin letra, `Sincronizar` si es plana y `Ajuste fino` si ya está sincronizada. Envía el borrador del campo aunque no esté guardado. La **cola es la carpeta visible** y arranca en la pista seleccionada, para poder usar `Anterior`/`Siguiente`. |
| Reproductor Inmersivo → Drawer *Herramientas* | `[🎵 Calibrar letra]` | Acceso universal **siempre disponible** si hay pista, con o sin letra. El modo se elige según la letra: `Texto` sin letra, `Sincronizar` si es plana y `Ajuste fino` si ya está sincronizada. |
| Reproductor Inmersivo → Drawer *Herramientas* | `[✏️ Editar Timestamps]` | `Ajuste fino`. Disponible también sin letra; sirve para escribirla y ajustarla. |
| Reproductor Inmersivo → Drawer *Herramientas* | `[⚡ Grabar con Espacio]` | `Sincronizar`. Disponible también sin letra. |
| Escenario de Karaoke | Franja de personalización | Solo las cuatro opciones: color del degradado, color de la letra, efecto de barrido y reanudar/pausar la animación fluida. **Calibrar** se movió a *Herramientas*. |
| Estudio vacío (pista sin letra) | Botones `[Línea]` y `[Pegar letra]` en el encabezado de `LETRA`; el listado `TIMESTAMPS` ofrece `Escribir en LETRA` | `Línea` crea una línea vacía al final y deja el cursor en el editor. `Pegar letra` lee el portapapeles, lo interpreta como LRC o texto plano y enfoca el editor: modo `Ajuste fino` si trae tiempos, `Sincronizar` si es plana. Si hay cambios sin guardar, pide confirmación antes de reemplazar. |

Al abrirse, el reproductor principal se pausa y el estudio usa su propio `HTMLAudioElement`: la pista, la cola y las estadísticas del reproductor principal no cambian.

### 7.2. Contenedor a Pantalla Completa
- **Portal sin desmontar el fondo:** la superficie se renderiza con `createPortal` en `document.body` como capa `fixed inset-0 z-[9998]` con `role="dialog"` y `aria-modal="true"`. La tabla y el inspector siguen montados detrás, de modo que sus campos sin guardar sobreviven al abrir y cerrar el estudio.
- **Distribución:** dos columnas en ventanas de 1100 px o más. **Izquierda:** `LETRA` arriba y `EN COLA` debajo. **Derecha:** `TRANSPORTE`, `VERSO ACTIVO` y, justo debajo, `TIMESTAMPS`. La columna derecha recibe algo más de ancho (`1fr` / `1.1fr`) porque aloja las filas con sus chips y acciones. Por debajo de 1100 px se apilan en una sola columna con scroll.
- **Jerarquía cromática:** los títulos de sección usan lima (`lime-700` en claro, `lime-300` en oscuro) y la fila de timestamp que se está sincronizando lleva borde lima, fondo lima translúcido y una barra izquierda de 3 px. Así el foco de trabajo se distingue del resto de la interfaz.
- **Foco inicial y retorno:** al abrir, el foco entra en el contenedor para que las teclas no se pierdan en un campo oculto del editor de fondo. Al cerrar, vuelve al control que abrió el estudio.
- **Trampa de foco:** `Tab` y `Mayús+Tab` recorren solo los controles del diálogo y vuelven al extremo opuesto; el foco no escapa al editor de fondo.

### 7.3. Cabecera
- **Volver (`←`)**: cierra el estudio (`Esc`). Si hay cambios sin guardar, pide confirmación.
- **Progreso y pista:** `n / total` de la cola y, debajo, título y artista de la pista abierta.
- **Estado de guardado:** indicador `Pendiente` en ámbar con punto pulsante o `Guardado` en gris/esmeralda.
- **Selector de modo:** botonera segmentada `Texto` · `Sincronizar` · `Ajuste fino`.
- **Guardar:** botón esmeralda `Guardar` (atajos globales `Ctrl+S` y `Ctrl+Enter`, también mientras se escribe en una fila), deshabilitado mientras no haya cambios o mientras se está guardando. Muestra `Guardando…` con spinner.
- **Abrir en ventana / segunda pantalla:** botón con icono `MonitorUp` en la cabecera del estudio integrado. Si hay más de un monitor se etiqueta **Abrir en segunda pantalla**; si no, **Abrir en ventana**. Transfiere la sesión, cierra la vista integrada y abre la ventana independiente. No aparece dentro de la propia ventana.
- **Acciones de LETRA:** el encabezado del editor ofrece `Línea` (añade una línea vacía al final y deja el cursor en ella) y `Pegar letra` (reemplaza el borrador desde el portapapeles, con confirmación si hay cambios).
- **Acciones de TIMESTAMPS:** el encabezado del listado ofrece `Cerrar huecos` (deriva los inicios de los finales con vista previa, exige que la primera línea tenga inicio manual y no modifica nada hasta confirmar, §7.7) y `Borrar timestamps` (confirmación; conserva la letra y borra todos los inicios y finales del borrador). No hay botón `Importar LRC` en la Fase 1.

### 7.4. Editor de LETRA y lista de TIMESTAMPS

**LETRA (columna izquierda, arriba):**
- **Editor de texto:** área de escritura grande que muestra una línea por cada `LyricLine`. Escribir, pegar o borrar texto actualiza el mismo array que usa TIMESTAMPS; no hay un borrador paralelo.
- **Sincronización inmediata:** cada `Enter` crea una nueva línea en TIMESTAMPS al instante. Los renglones vacíos se convierten en filas **Espacio** listas para `♪`/`♫`.
- **Edición segura:** cambiar el texto de una línea conserva su `time`, `endTime`, tipo y marca de estrofa. Insertar una línea en medio no desplaza los timestamps de las líneas que ya existían.
- **Línea activa por cursor:** la fila de TIMESTAMPS correspondiente al renglón donde está el cursor se resalta y pasa a ser el verso activo; los botones grandes y `F2` actúan sobre ella.
- **Atajos dentro de LETRA:** `F2`/`Ctrl+Espacio` marcan el inicio del verso activo sin salir del editor; `Esc` desenfoca; `Ctrl+S`/`Ctrl+Enter` guardan. `Enter` inserta un salto de línea nativo.
- **Pie del editor:** muestra cuántas líneas hay y `Línea N` (o «Sin línea activa»).
- **Acciones:** `Línea` añade una línea vacía al final y deja el cursor en ella; `Pegar letra` reemplaza el borrador desde el portapapeles.

**TIMESTAMPS (columna derecha, debajo de VERSO ACTIVO):**
Cada fila muestra, de izquierda a derecha:
- **Número** de línea (`01`, `02`…).
- **Chips de tiempo (`MM:SS.cc`):** cada fila muestra **In** y **Fin**; `--:--.--` cuando ese extremo no está marcado. Al hacer clic en cualquiera se convierte en un campo en línea; `Enter` aplica el valor escrito y `Esc` cancela.
- **Estado:** `Completa`, `Inicio`, `Final`, `Sin marcar`, `Instrumental`, `Nota`, `Ancla` o `Espacio`, en mayúsculas pequeñas; verde cuando la línea tiene inicio.
- **Texto editable:** campo de una línea, sincronizado con LETRA. Al enfocar se selecciona la fila; al salir se confirma el borrador.
- **Acciones por fila:** `Escuchar desde aquí` (busca el tiempo de la línea y reproduce), `Inicio` (marca el inicio sin avanzar), `Final` (marca el final sin avanzar y **no requiere inicio**), `−50 ms`, `+50 ms`, `Borrar tiempo` (borra inicio y final), `Insertar pasaje` (`♪`), `Insertar nota` (`♫`) y `Eliminar línea`. Si la fila es un espacio vacío, el marcador se crea **en el mismo renglón**; si tiene texto (o es un ancla de tiempo), se inserta **justo debajo**. En ambos casos **nace sin inicio** y se sincroniza después con los controles.
- **Renglones vacíos:** cada salto de línea o separación de estrofa se muestra como una fila **Espacio** sin tiempos, con el placeholder «Espacio para ♪ / ♫». Si esa fila está activa, `Insertar pasaje` o `Insertar nota` la convierten en `♪`/`♫` **sin añadir otra fila**, aunque ya tenga un final marcado (se conserva). Si tiene texto o es un ancla de tiempo, el marcador se inserta debajo.
- **Letras largas (500-1000 líneas):** las filas fuera del viewport usan `content-visibility: auto` con altura intrínseca de 58 px. Las filas siguen en el DOM y conservan el foco, el scroll y la navegación por teclado; solo se omite su maquetación y pintura hasta que se acercan a la vista.
- **Fila activa:** borde lima, fondo lima translúcido y barra izquierda de 3 px; el número de línea también pasa a lima. Es la fila que se está sincronizando.
- **Enter en el campo de texto de la fila:** confirma el borrador y avanza el foco a la línea siguiente con el cursor al final. En modo `Sincronizar`, si la línea no tenía tiempo, la marca con el tiempo vivo; si ya tenía tiempo, lo conserva. En `Texto` y `Ajuste fino` nunca marca al confirmar. `Ctrl+Enter` guarda; `Mayús+Enter` inserta una línea nueva debajo; `Esc` desenfoca.
- **Filas memoizadas:** cada fila es `React.memo`; el `timeupdate` del audio no vuelve a pintar todo el listado.
- **Vacío:** sin líneas muestra «Aún no hay líneas. Escribe en LETRA para crear la primera.» y un botón `Escribir en LETRA`.

### 7.5. Transporte
- **Título y acento:** `TRANSPORTE` y `BUCLE A-B` usan el lima de sección (`lime-700`/`lime-300`). El botón de bucle se tiñe de lima cuando está activo.
- **Posición:** ocupa la parte superior de la columna derecha; debajo queda `VERSO ACTIVO` y, a continuación, `TIMESTAMPS`.
- **Play/Pausa (`Espacio`):** botón circular esmeralda de 48×48 px.
- **Detener:** botón circular de 40×40 px con icono cuadrado, a la derecha de Play/Pausa. Pausa la pista y la devuelve al inicio (`00:00.00`), conservando velocidad, volumen y bucle; queda deshabilitado mientras no hay audio cargado.
- **Tiempo:** `MM:SS.cc` actual y duración total.
- **Volumen:** grupo a la derecha de la fila de reproducción con botón de silencio (`Volume2`/`VolumeX`, que restaura el último volumen audible), deslizador de 0 a 100 % en pasos del 1 % y porcentaje actual. Afecta solo al `HTMLAudioElement` del estudio (el reproductor principal no cambia) y se conserva al navegar entre pistas de la sesión.
- **Barra de búsqueda (seek):** rango de 0 a la duración con paso de 10 ms.
- **Velocidad:** `0.5×`, `0.75×`, `1×`, `1.25×` y `1.5×`; la activa se resalta en esmeralda. Es una preferencia de la sesión, no cambia la velocidad del reproductor principal.
- **Bucle A-B:** el botón del panel activa un tramo de 4 s desde el tiempo actual (o lo quita si ya existe); la tecla `L` crea el tramo desde el verso activo hasta el siguiente verso con tiempo (o 4 s de respaldo). `Fijar A`, `Fijar B` y `Limpiar` ajustan el rango. Muestra `A MM:SS.cc → B MM:SS.cc` o `Sin bucle`. El transporte vuelve a A al llegar a B.
- **Marcar inicio / Marcar final:** dos botones grandes inferiores. **Marcar inicio** sobrescribe el inicio del verso activo con el tiempo exacto del audio y avanza a la siguiente línea; **Marcar final** guarda el final de esa misma línea y también avanza. **Marcar final no requiere un inicio previo**: es la base del flujo «solo finales». Los botones pequeños `Inicio`/`Final` de cada fila permiten marcar ambos extremos sin cambiar la selección. `F2`/`Ctrl+Espacio` marcan el inicio sin avanzar.
- **Verso activo:** tarjeta bajo el transporte, con título `VERSO ACTIVO` en lima, el texto y los tiempos `In MM:SS.cc · Fin MM:SS.cc` de la línea seleccionada, o «Sin verso seleccionado». Justo debajo empieza la lista `TIMESTAMPS`.

### 7.6. Panel EN COLA
- **Posición:** columna izquierda, inmediatamente debajo de `LETRA`. Conserva todas sus funciones y su scroll interno.
- **Título:** `EN COLA`, en el lima de sección.
- **Contenido:** lista compacta de la cola de calibración (la selección, las pistas visibles o, en su defecto, la biblioteca, sin cargar letras por adelantado), con número, título y artista; la pista abierta se resalta en lima y las pistas sin letra llevan un punto ámbar. La lista se ventanea a ±6 pistas alrededor de la actual y el panel está memoizado, de modo que el `timeupdate` no reconstruye miles de botones.
- **Progreso:** `n / total` en la cabecera del panel y `Mostrando X–Y de N` sobre la lista.
- **Navegación:** `Anterior`, `Siguiente` y `Guardar y siguiente`. Antes de cambiar de pista se confirma si hay cambios sin guardar. La pista se carga bajo demanda con `loadCalibrationEntry`, sin leer las letras de toda la biblioteca.
- **Última pista:** en la última entrada de la cola, `Siguiente` y `Guardar y siguiente` quedan deshabilitados; `Anterior` sigue disponible. El botón normal `Guardar` de la cabecera permanece operativo y solo se habilita cuando hay cambios pendientes. No hay un aviso especial de “Última pista”.
- **Sin destino:** si el estudio se abriera sin navegación conectada, los controles quedan deshabilitados con el aviso «Disponible al abrir el estudio desde el editor o el reproductor».

### 7.7. Modos de Trabajo
- **LETRA y TIMESTAMPS:** en el editor de LETRA, `Enter` siempre inserta un salto de línea y crea la fila correspondiente. Los modos descritos aquí gobiernan el `Enter` del campo de texto de cada fila de TIMESTAMPS. `F2`/`Ctrl+Espacio` marcan el inicio de la línea activa desde cualquiera de los dos.
- **Texto:** para pegar o escribir la letra; `Enter` solo confirma y avanza, sin marcar tiempos.
- **Sincronizar:** para marcar en cadena; `Enter` estampa únicamente el inicio de las líneas sin tiempo; los botones grandes `Marcar inicio`/`Marcar final` avanzan solos y los botones pequeños de la fila permiten completar ambos extremos sin cambiar de línea.
- **Ajuste fino:** para una letra ya sincronizada; se usan los ajustes de ±50 ms, el chip de tiempo, el bucle A-B y la velocidad reducida.
- **Flujo «solo finales»:** en cualquier modo se puede marcar únicamente el final de cada línea con **Marcar final** (no exige inicio). **El inicio de la primera línea debe marcarse a mano para `Cerrar huecos`**: esa función no lo calcula y, si falta, muestra un aviso y no abre la vista previa. **Guardar no depende de esto**: puedes guardar el trabajo en progreso sin cerrar huecos. Para el resto, deriva cada inicio desde `final anterior + 20 ms`, conserva los inicios marcados a mano y estira finales para cerrar huecos de hasta 1 s. Antes de aplicar muestra una vista previa con los inicios que generará, los finales que estirará y los huecos grandes que dejará intactos. Los huecos mayores se dejan intactos; para una pausa o un pasaje, marca a mano el inicio de la línea posterior antes de cerrar (o inserta `♪`/`♫` y marca su final). Si una línea sigue con final pero sin inicio, se conserva como trabajo en progreso: el guardado no se bloquea y el final se recupera al cargar.

### 7.8. Atajos de Teclado
| Tecla | Acción |
| :--- | :--- |
| `Espacio` | Reproducir / pausar |
| `F2` o `Ctrl+Espacio` | Marcar el inicio del verso activo con el tiempo actual (sin avanzar), también desde LETRA |
| `Enter` en LETRA | Insertar un salto de línea; la nueva línea aparece al instante en TIMESTAMPS |
| `Enter` en una fila de TIMESTAMPS | Confirmar la línea y avanzar el foco con el cursor al final |
| `Mayús+Enter` en una fila de TIMESTAMPS | Insertar una línea nueva debajo, seleccionarla y enfocar su campo |
| `Ctrl+S` o `Ctrl+Enter` | Guardar, también con el foco dentro de una fila |
| `[` / `]` | Ajustar el verso activo −50 ms / +50 ms |
| `Mayús+[` / `Mayús+]` | Ajustar −200 ms / +200 ms |
| `L` | Activar o quitar el bucle A-B |
| `Ctrl+Z` / `Ctrl+Mayús+Z` / `Ctrl+Y` | Deshacer / rehacer (dentro de una fila, `Ctrl+Z` es el undo nativo del texto) |
| `Esc` | Dentro de una fila, desenfoca el campo; fuera de un campo, cierra el estudio (con confirmación si hay cambios) |

Los atajos del estudio se capturan antes que los listeners globales de la ventana: `Ctrl+S` y `Ctrl+Enter` nunca llegan al `Ctrl+S` del inspector de fondo. Los corchetes se aceptan también con `AltGr`, porque en los teclados español y latinoamericano se escriben con esa combinación.

### 7.9. Guardado y Confirmaciones
- **Guardar trabajo en progreso:** LETRA y TIMESTAMPS comparten el mismo array `LyricLine[]`; no hay dos borradores ni líneas duplicadas. Se serializa ese array a LRC y se escribe en las etiquetas del archivo mediante `saveLyricsForTrack`. **No se exige que la letra esté completa**: se guardan inicios, finales, combinaciones y líneas sin tiempo. Los finales se guardan como anclas `[mm:ss.cc]` inmediatamente después de su línea; si una línea tiene final pero no inicio, se escribe su texto y luego el ancla, y `loadCalibrationLines` vuelve a asociarlo al cargar. Los renglones vacíos se guardan como líneas en blanco y, al volver a abrir el estudio, se reconstruyen como espacios editables para `♪`/`♫`. No usa la pista del reproductor principal. La validación de sincronización completa queda para una eventual finalización/exportación, no para el guardado normal.
- **Sincronización con el editor:** tras un guardado correcto se emite `CALIBRATION_SAVED_EVENT`; el inspector actualiza su campo de letra si la pista coincide y la biblioteca y el reproductor refrescan su copia. Los demás campos del inspector no se tocan.
- **Cambios sin guardar:** cerrar el estudio (`Esc` fuera de un campo de texto, o `Volver`) o cambiar de pista en la cola pide confirmación. Un error de guardado muestra una banda roja bajo la cabecera y no cierra el estudio ni avanza la cola. Con el estudio integrado abierto, la **X de la ventana principal cierra primero el estudio** (con confirmación si hay cambios); un segundo clic, ya sin estudio, cierra la app.

### 7.10. Ventana Independiente y Segunda Pantalla

- **Apertura:** el botón `Abrir en ventana` / `Abrir en segunda pantalla` transfiere la sesión a una ventana Tauri etiquetada `lyrics-calibration`, con URL `index.html?calibration=1`, tamaño inicial 1280×900 y mínimo 960×640.
- **Segunda pantalla:** si hay más de un monitor, la ventana se coloca en el primer monitor distinto del que ocupa la ventana principal y se maximiza allí. Si solo hay uno, se centra en la pantalla actual.
- **Desconexión de pantalla:** si se desconecta el monitor donde está la ventana, el sistema la devuelve a la pantalla que queda encendida; el audio sigue sonando y el borrador no se pierde (validado el 2026-12-06).
- **Una sola sesión:** al abrir la ventana, la vista integrada se cierra. Si la ventana ya existe, se enfoca y actualiza con la nueva sesión. Si la ventana está abierta, pulsar `Calibrar letra` en la ventana principal la enfoca en lugar de abrir una segunda sesión integrada.
- **Transferencia:** se envían pista, cola compacta, índice, borrador completo, modo, verso activo y el estado de reproducción (tiempo actual, velocidad y bucle A-B). Las letras de las demás pistas se leen bajo demanda.
- **Audio:** la ventana usa su propio `HTMLAudioElement`; el reproductor principal se pausa al abrir y no se comparte fuente ni cola. La ventana arranca en pausa, en el mismo tiempo, velocidad y verso.
- **Guardado:** la ventana guarda con `saveLyricsForTrack` y emite `lyrics-calibration-saved` a la ventana principal; esta actualiza biblioteca, reproductor e inspector sin recargar el formulario.
- **Cierre:** `Volver`/`Esc` o el botón de cerrar del sistema piden confirmación si hay cambios sin guardar. Al cerrar, la ventana emite `lyrics-calibration-closed` y la principal recupera el foco.
- **Cola:** conserva la navegación, el guardado y siguiente y la lectura bajo demanda. El estado de la sesión transferida vive en memoria en Rust; no se guarda en disco.

---

## 8. Actualizar cuando

- Se agregue una nueva pestaña principal o ventana modal a la aplicación.
- Se modifique la distribución de controles en la barra de herramientas o consola de audio.
- Cambie la anatomía visual del inspector de metadatos o reproductor inmersivo.
- Cambie el estudio de calibración de letras o la ventana independiente / segunda pantalla.
