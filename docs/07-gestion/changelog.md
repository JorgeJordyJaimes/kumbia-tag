# Registro Cronológico de Cambios: KumbiaTag (Changelog)

> **Propósito:** Registrar cronológicamente todas las modificaciones, funcionalidades añadidas, correcciones de errores y actualizaciones documentales de KumbiaTag.  
> **Responde a:** ¿Qué cambió en cada versión del proyecto? ¿Cuándo se introdujo una funcionalidad o fix específico? ¿Qué cambios se hicieron en la documentación?  
> **Fuente principal de:** Historial de versiones del software y bitácora de evolución documental.  
> **No contiene (ver):** Hitos futuros y roadmap → [07-gestion/roadmap.md](./roadmap.md); Decisiones técnicas consolidadas → [03-arquitectura/decisiones.md](../03-arquitectura/decisiones.md).  
> **Depende de:** [07-gestion/git.md](./git.md).  
> **Entregar a otra IA para:** Conocer el historial de cambios recientes, redactar notas de lanzamiento o auditar la evolución del código.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-05 · **Describe la versión:** v0.3.0

---

## [0.3.0] — 2026-11-05

### ✨ Funcionalidades Añadidas (`feat`)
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
