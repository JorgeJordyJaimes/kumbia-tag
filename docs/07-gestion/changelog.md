# Registro Cronológico de Cambios: KumbiaTag (Changelog)

> **Propósito:** Registrar cronológicamente todas las modificaciones, funcionalidades añadidas, correcciones de errores y actualizaciones documentales de KumbiaTag.  
> **Responde a:** ¿Qué cambió en cada versión del proyecto? ¿Cuándo se introdujo una funcionalidad o fix específico? ¿Qué cambios se hicieron en la documentación?  
> **Fuente principal de:** Historial de versiones del software y bitácora de evolución documental.  
> **No contiene (ver):** Hitos futuros y roadmap → [07-gestion/roadmap.md](./roadmap.md); Decisiones técnicas consolidadas → [03-arquitectura/decisiones.md](../03-arquitectura/decisiones.md).  
> **Depende de:** [07-gestion/git.md](./git.md).  
> **Entregar a otra IA para:** Conocer el historial de cambios recientes, redactar notas de lanzamiento o auditar la evolución del código.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## [0.1.0] — 2026-10-31

### ✨ Funcionalidades Añadidas (`feat`)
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
- **Previsualización de Carátula Frontal Directa en Tamaño Original:** Rediseñado el modal de previsualización (`FullCoverModal.tsx`) eliminando el marco de ventana rígido para proyectar el arte original directamente al frente en pantalla completa con proporción nativa 1:1, alternancia de zoom interactivo en imágenes de gran resolución (ajustado / 100% original), píldora flotante con metadatos técnicos (formato, WxH px, peso) y acceso desde todos los botones de ojo del inspector (`CoverArtDropzone.tsx`).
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
