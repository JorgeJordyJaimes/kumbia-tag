# 🎵 Manual Maestro del Proyecto: KumbiaTag (MATA)
> **Modern Audio Tagger & DJ Analyzer (MATA) // Suite de Escritorio de Alto Rendimiento**  
> *Guía Maestra de Funcionalidades, Flujo de Trabajo, Decisiones Consolidadas y Arquitectura para Ingenieros y Usuarios*

---

## 1. 🎯 Visión General y Propósito del Proyecto

**KumbiaTag** es una suite de escritorio nativa de alto rendimiento construida con **Tauri v2 + Rust** en el backend y **React 19 + TypeScript + Tailwind CSS** en el frontend. Su misión es la **gestión masiva, catalogación fonográfica, análisis armónico para DJs (BPM y Rueda Camelot), etiquetado simultáneo y reproducción de audio de alta fidelidad** de colecciones musicales complejas, con especialización en los géneros de la cumbia peruana, chicha, música tropical y discografías en soporte físico (1968–2005 y contemporáneo).

### 1.1. El Problema que Resuelve
* **Limitaciones del software clásico:** Herramientas tradicionales como *Mp3tag*, *Tag&Rename* o *Foobar2000* cuentan con interfaces anticuadas, carecen de análisis armónico y rítmico automático de BPM y sufren limitaciones severas al manejar discografías complejas de música tropical.
* **Congelamiento de bibliotecas masivas:** Aplicaciones como *MusicBee* o *iTunes* consumen excesiva memoria o sufren bloqueos (*hangs*) cuando se cargan colecciones de más de 10.000 a 50.000 pistas distribuidas en unidades de disco locales o secundarias (`D:`, `F:`, etc.).
* **Propuesta de valor:** KumbiaTag combina la **velocidad extrema y el procesamiento multihilo de Rust** en el backend con una **interfaz gráfica moderna, fluida y virtualizada en React** que nunca se bloquea, incluso ante decenas de miles de canciones.

---

## 2. 🎛️ Flujo de Trabajo y Estructura de la Interfaz

La aplicación se organiza en **tres vistas principales de trabajo**, una **barra superior de operaciones en dos renglones** y una **consola inferior permanente de reproducción estilo MusicBee**:

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│  KumbiaTag     [ 📝 Editor ]       [ 🧭 Explorador ]       [ 🎧 Reproductor ]     [☀️/🌙] │ <- Renglón 1: Navegación, Isla de Pestañas y Tema
├──────────────────────────────────────────────────────────────────────────────────────────┤
│  [📁 Examinar...] [🔄] [Ruta] F:\Musica... [🔍 Buscar...] [✨ Discrepancias] [📈 BPM]  │ <- Renglón 2: Operaciones, Búsqueda, Herramientas,
│  [☑️ Seleccionar todo] [⬜ Deseleccionar]  |  Audio: [TODOS (12)] [FLAC]  Fotos: [Todo]  │               Selección Masiva y Filtros Dinámicos
├──────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                          │
│                               ÁREA DE CONTENIDO ACTIVO                                   │
│            (Tabla Virtualizada / Agrupaciones Facetadas / Reproductor Inmersivo)         │
│                                                                                          │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│  [▶] [⏮] [⏭]  "Cariñito" • Los Hijos del Sol  [========●========]  🔊 [===●]  ⭐⭐⭐⭐   │ <- Consola Inferior MusicBee Permanente
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. 📝 Pestaña [ Editor ]: Gestión Masiva y Herramientas Avanzadas

### 3.1. Tabla de Pistas Virtualizada de Alto Rendimiento
* **Virtualización `@tanstack/react-virtual`:** Capaz de desplegar más de 50.000 pistas a 60 FPS con scroll suave y consumo constante de RAM.
* **Barra Seleccionadora Amarillo Fluorescente:** La fila o celda activa se destaca con un color fluorescente brillante para evitar que el usuario se desoriente en colecciones densas.
* **Diferenciación Cromática de Columnas:**
  * **Sello (`publisher`):** Coloreado distintivo para identificar de inmediato la casa disquera (Infopesa, Discos Horóscopo, Sono Radio, etc.).
  * **Álbum (`album`):** Estilo visual propio para contrastar frente al título y al intérprete.
  * **Camelot Key:** Cada valor muestra el color oficial de la **Rueda de Camelot estilo Virtual DJ** (verde, rojo, azul, amarillo, naranja, violeta).
  * **BPM:** Animación de carga y resaltado exclusivo durante el análisis de tempo.
* **Indicador de Letras Incrustadas (`has_lyrics`):** Cada pista muestra un símbolo distintivo si cuenta con letra incrustada en sus metadatos, y las cabeceras de carpetas contabilizan cuántos archivos tienen letra.
* **Selección Múltiple Completa:** Soporta clic simple, adición discontinua con `Ctrl` y selección de rangos con `Shift`.

### 3.2. Barra Superior de Búsqueda, Acciones y Selección
* **Búsqueda Global Omnipresente:** Filtra en tiempo real sobre **todas las columnas de la tabla** (título, cantante/solista, grupo/orquesta, director, compositor, álbum, sello, catálogo, género, año, BPM, Camelot, letra y nombre de archivo).
* **Botón "Seleccionar todo":** Selecciona instantáneamente todas las canciones visibles que coinciden con la búsqueda o filtro de formato activo (`Ctrl+A`).
* **Botón "Deseleccionar":** Limpia la selección (`Esc`), mostrando un contador dinámico con la cantidad de pistas seleccionadas (ej. `Deseleccionar (28)`).
* **Botón "Analizar BPM":** Configuración y ejecución de análisis DSP rítmico.
* **Botón "Discrepancias":** Abre el Analizador y Corrector Ortográfico de metadatos.

### 3.3. Panel Inspector de Metadatos Unificado
* **Formulario Ergonómico en Pares:** Se eliminaron las pestañas "Principal" y "Extendido"; todos los campos se editan en un formulario fluido agrupando campos afines de dos en dos (*Año / Pistas*, *Sello / Catálogo*, *BPM / Clave*) para reducir drásticamente el desplazamiento vertical.
* **Orden de Campos:**
  * Título, Artista (Grupo/Orquesta), Artista del Álbum (Cantante Solista).
  * Álbum, Año, Género, Pista / Total Pistas.
  * Comentarios.
  * **Sello Discográfico (`publisher`).**
  * **Catálogo (`catalog_number`):** Ubicado estrictamente debajo de Sello.
  * **BPM e Initial Key:** Sincronizados y editables.
  * **Compositor y Director/Conductor.**
  * **Letra de la Canción (`lyrics`):** Ubicada al final del formulario.
* **Progreso de Guardado:** El botón de guardar muestra el avance en tiempo real (`Guardando n de m etiquetas...`).
* **Persistencia Física Garantizada:** Al guardar (individual o en lote múltiple), el sistema escribe físicamente el BPM y todos los cambios en el archivo en disco (`ID3v2 TBPM`, `FLAC BPM`, `MP4 tmpo`, `WMA TBPM`).

### 3.4. Gestor y Optimizador de Carátulas
* **Selector de Tamaño Compacto y Expandido:** Permite alternar entre miniatura ergonómica compacta (80×80 px) y vista previa grande (192×192 px), ahorrando más de 100 píxeles verticales en el inspector.
* **Compresión Inteligente Automática:** Al cargar carátulas pesadas (ej. 2048×2048 px de 3 MB), el sistema las optimiza y comprime automáticamente para evitar que el Explorador de Windows colapse o se ralentice al entrar a la carpeta.
* **Botón Exclusivo "Guardar Carátula":** Permite guardar exclusivamente la carátula sin alterar ni sobreescribir las etiquetas de texto.
* **Telemetría Técnica y Previsualización HD:** Muestra formato, resolución en píxeles y peso en KB/MB, con un botón modal (icono de ojo) para previsualizar la carátula en tamaño completo con zoom.

---

## 4. 🔎 Analizador de Discrepancias y Corrector Ortográfico

Herramienta diseñada para limpiar y estandarizar bibliotecas con inconsistencias históricas:
1. **Auditoría por Columnas:** Permite analizar *Cantante*, *Grupo*, *Álbum*, *Género* y *Sello*.
2. **Detección Automática de Variantes:** Detecta dobles espacios invisibles, disparidades de tildes y erratas tipográficas (ej. `Los Mirlos ` con doble espacio, `Cumbia Fuzz` vs. `Cumbia Fuzzz`).
3. **Paso 1 (Versión Canónica):** Sugiere la versión más frecuente o permite escribir manualmente una nueva versión corregida.
4. **Paso 2 (Selección Granular):** Permite marcar o desmarcar qué variantes específicas reemplazar y cuáles preservar intactas (para evitar alterar bandas homónimas legítimas).
5. **Botón Deshacer (*Undo*):** Memoria transaccional con pila de deshacer para revertir correcciones accidentales directamente en disco.

---

## 5. ⏱️ Motor de Análisis Acústico DSP (BPM & Camelot)

* **Enfoque Exclusivo en BPM:** El motor en segundo plano calcula el tempo de alta precisión mediante la combinación de **STFT, Flujo Espectral (Spectral Flux) y Autocorrelación**, con corrección de octava rítmica (70–180 BPM).
* **Camelot Manual Asistido:** La tonalidad Camelot no se sobreescribe durante el análisis DSP automático, permitiendo que el usuario introduzca la clave con precisión asistido por herramientas externas para DJs (Virtual DJ, Mixed In Key).
* **Codificación Visual Virtual DJ:** Las celdas de Camelot Key muestran el color oficial de la rueda armónica de Virtual DJ.

---

## 6. 📁 Motor de Renombrado Masivo Transaccional

* **Parser de Plantillas:** Permite componer patrones como `%track% - %artist% - %title% [%bpm% BPM]`.
* **Formateadores:** Soporta modificadores `$upper()`, `$lower()`, `$caps()`.
* **Two-Phase Commit:** Previsualización en tiempo real (*Dry-Run*) que valida colisiones en disco antes de tocar el sistema de archivos.

---

## 7. 🧭 Pestaña [ Explorador ]: Catálogo y Discografía

* **Agrupación Multidimensional:** Desglosa la biblioteca instantáneamente por:
  * *Cantantes Solistas* (`track.artist`)
  * *Grupos y Orquestas* (`track.album_artist`)
  * *Álbumes y Producciones* (`track.album`)
  * *Sellos Discográficos* (`track.publisher`)
  * *Géneros y Años*
* **Desambiguación Fonográfica:** Mantiene separadas las discografías de agrupaciones con cantantes compartidos o álbumes homónimos.
* **Orden Físico:** Respeta la jerarquía material:
  $$\text{LP} \longrightarrow \text{Single (45 RPM)} \longrightarrow \text{EP} \longrightarrow \text{Cassette} \longrightarrow \text{CD}$$

---

## 8. 🎧 Pestaña [ Reproductor ] y Consola MusicBee

* **Consola Inferior Permanente:** Barra horizontal ergonómica con controles de transporte, fader de volumen, tiempo transcurrido/restante, badge cromático de formato, flujo de metadatos (`Tema • Grupo • Album • Cantante • Genero • BPM`), calificación por estrellas y espectro reactivo.
* **Consola con Miniatura de Carátula:** Muestra la portada en miniatura de la canción que está sonando en la barra inferior fija de la app.
* **Vista Reproductor Inmersiva:** Carátula en gran escala, vinilo giratorio y número de pista en tamaño gigante reubicado en la esquina superior derecha (`#02`).
* **Ficha Editorial con Paleta Cromática Mnemotécnica:** Los metadatos de la cabecera en el reproductor conservan su rica diferenciación de colores contrastados (Cantante en cian `text-sky-400`, Álbum en violeta `text-purple-300`, Año en coral negrita `text-rose-400`, Sello en ámbar `text-amber-400` y Género en naranja `text-orange-400`) para una asociación visual instantánea.
* **Estado del Módulo Karaoke:** El renderizado interactivo en tiempo real de letras fue retirado de la interfaz por saturación de CPU/GPU, pero las letras incrustadas se conservan y se gestionan desde el editor de metadatos.

---

## 9. 🎨 Sistema de Temas: Modo Oscuro y Modo Claro

* **Modo Oscuro (Por Defecto):** Estética *Hardware Maquinado & Obsidian Glass*, con chasis negro OLED (`#050505`), tarjetas `#0B0F12` y acentos joya esmeralda/ámbar/cyan.
* **Modo Claro (Light Mode):** Paleta luminosa de alta legibilidad (`#ffffff`, `#f8fafc`, bordes `#e2e8f0`, texto `#0f172a`), con todas las ventanas emergentes (modales) totalmente adaptadas y libres de bloques oscuros residuales.
* **Selector Rápido:** Botón Sol / Luna en la cabecera superior para alternar instantáneamente entre temas.


---

## 10. ⚡ Motor de Telemetría y Profiler de Rendimiento (`Ctrl+Shift+P`)

* **Panel de Diagnóstico Flotante:** Accesible globalmente con el atajo de teclado **`Ctrl + Shift + P`** o mediante el badge en la esquina inferior derecha.
* **Métricas en Vivo:** Muestra FPS en tiempo real (con anillo de 600 fotogramas), percentiles de frame ($p50, p95, p99$), conteo de tareas largas (*Long Tasks* $>50\text{ ms}$) y consumo de memoria Heap de JavaScript.
* **Interruptores A/B para Aislar Cuellos de Botella:** Permite activar y desactivar instantáneamente capas visuales en la laptop (`fx-off`, `blur-off`, `grad-off`, `anim-off`, `hover-off` y `ALL-OFF`) para descubrir empíricamente si la lentitud proviene del fill-rate de la GPU o de la lógica de React.
* **Exportación JSON:** Descarga directa de informes de telemetría (`perf-<equipo>-<fecha>.json`) para comparativas de rendimiento documentadas.
* **Diagnóstico de Almacenamiento (Disco F:\):** Desacoplamiento explícito entre el cuello de botella de E/S física al escanear/guardar en discos extraíbles mecánicos USB (`F:\Musica`) y la velocidad de renderizado de la interfaz en RAM.
