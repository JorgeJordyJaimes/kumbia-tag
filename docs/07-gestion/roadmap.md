# Hoja de Ruta del Proyecto: KumbiaTag (Roadmap)

> **Propósito:** Trazar la evolución del software, los hitos completados y las funcionalidades planificadas para KumbiaTag.  
> **Responde a:** ¿En qué estado se encuentra el proyecto? ¿Qué capacidades ya están implementadas? ¿Qué sigue en el plan de desarrollo antes de construir el instalador final?  
> **Fuente principal de:** Estado de hitos de desarrollo, características planificadas y hoja de ruta del instalador asistido.  
> **No contiene (ver):** Historial cronológico de cambios pasados → [07-gestion/changelog.md](./changelog.md); Backlog de recomendaciones de producto → [07-gestion/backlog-producto.md](./backlog-producto.md); Problemas conocidos y deuda técnica → [07-gestion/problemas-conocidos.md](./problemas-conocidos.md).
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md).  
> **Entregar a otra IA para:** Planificar la siguiente iteración de desarrollo, estimar esfuerzos o alinear prioridades con el propietario.  
> **Estado:** VIGENTE · **Última revisión:** 2026-12-06 · **Describe la versión:** v0.10.0

---

## 1. 🏁 Hito 1: Núcleo MATA y Catalogación Fonográfica (100% COMPLETADO)

- [x] **Arquitectura Base:** Tauri v2 + Rust + React 18 + TypeScript con desacoplamiento Tokio/Rayon.
- [x] **Tabla Virtualizada:** Despliegue a 60 FPS con `@tanstack/react-virtual` para colecciones de hasta 50.000 pistas.
- [x] **Inspector de Metadatos Unificado:** Formulario ergonómico en dos columnas y persistencia física en disco.
- [x] **Catalogación Fonográfica Avanzada:** Sección *Avanzadas* con activación contextual según formato físico (`45`, `LP`, `EP`, `CASSETE`, `CD`).
- [x] **Exportación Kumbia Sound:** Generador de CSV unificado RFC 4180 de 31 columnas para ingesta directa.
- [x] **Motor de Audio y Reproductor:** Consola permanente MusicBee y vista de Reproductor Inmersivo.
- [x] **Ecualizador de 20 Bandas AIMP:** Curva spline interactiva, cascada de 20 filtros biquad, preamplificación y presets musicales.
- [x] **Sincronizador VirtualDJ:** Importación masiva de BPM y clave armónica Camelot desde `database.xml`.
- [x] **Gestor de Carátulas:** Extracción, visor HD con zoom y compresión automática preventiva.
- [x] **Analizador de Discrepancias:** Corrección ortográfica y tipográfica por columnas con botón Deshacer (*Undo*).
- [x] **Renombrador Masivo:** Renombrado transaccional en dos fases con plantillas de tokens.

---

## 2. 🧱 Hito 1.5: Consolidación Arquitectónica y Documental (100% COMPLETADO)

- [x] **Puente IPC tipado único:** comandos y eventos centralizados en `src/lib/ipc.ts` con `IPC_EVENTS`.
- [x] **Módulos puros extraídos:** agrupación del Explorador, jerarquía de carpetas de la tabla, utilidades del inspector, karaoke y formato de duración.
- [x] **Subcomponentes desacoplados:** menú de configuración, carátulas y avatares del Explorador.
- [x] **Dependencias limpias:** retiradas `@tanstack/react-table`, `clsx` y `tailwind-merge`.
- [x] **Documentación sincronizada:** contrato IPC, modelo de datos, matriz de formatos, requisitos, decisiones, problemas conocidos y árbol modular.
- [x] **Skills de OpenCode:** catálogo local con cinco skills del proyecto.
- [x] **Alcance de formatos definido:** OGG/Opus retirados; WMA/ASF declarado soporte básico oficial.
- [x] **Red retirada:** MusicBrainz, AcoustID y `reqwest` eliminados.
- [x] **Pruebas unitarias:** Vitest + `cargo test` con 37 casos iniciales.

---

## 3. 🚀 Hito 2: Enriquecimiento de Herramientas y Ajustes de Audio (ACTUAL)

- [x] **Visualizador de Letras — Estrofa Fija (Fases 1–4):** agrupación de estrofas, cabecera con tiempo, realce del verso activo sobre el escenario Aurora de `main` y pasaje instrumental con cuenta de entrada. Medición `E17` completada en EQ-D01 y EQ-L01; fase 2 descartada (`DEC-035`).
- [x] **Rendimiento del Explorador:** carrusel de producciones virtualizado (solo tarjetas visibles más margen), reagrupaciones diferidas hasta `finishLoading` y descarte explícito del retrato como portada de álbum ([`DEC-032`](../03-arquitectura/decisiones.md)).
- [x] **Editor de letras con marcadores manuales:** anclas de tiempo, pasajes `♪` y notas `♫` insertables desde el editor; la nota dejó de calcularse por mediana (`DEC-036`).
- [x] **Calibración de estrofas con letras reales:** umbral `max(2.5 × mediana, 5 s)`, tope de 6 líneas y cortes largos equilibrados; validado con 8 letras sincronizadas (`DEC-038`, cierra PEND-005).
- [x] **Metadatos multivalor:** género, sello, cantantes, grupos, compositores y voz se separan por `;` para contar, agrupar y comparar; el valor original se conserva en el tag (`DEC-037`).
- [x] **Estadísticas de biblioteca por categoría:** géneros, cantantes, grupos, años y sellos, con reproducciones/pistas únicas, búsqueda y Top 10/20/50 (`DEC-039`).
- [x] **Explorador por entidad y afinidad musical:** pestañas adaptativas, estadísticas filtradas y afinidad entre entidades del mismo tipo, con distribución de géneros para álbumes (`DEC-040`).
- [x] **Barrido progresivo de la letra en karaoke:** estilo alternativo al resaltado, con avance anclado al audio, recorte por palabra y preferencia persistida (`DEC-041`).
- [x] **Fin de barrido por verso:** ancla manual o automática (siguiente línea − 20 ms), con chip de edición y compatibilidad total con el LRC existente (`DEC-042`).
- [x] **Estudio de Calibración de Letras (Fase 1 integrada):** superficie a pantalla completa en portal, filas editables con chip de tiempo, transporte con bucle y velocidad, cola con guardado, audio propio y aviso de guardado al editor; retira la calibración incrustada del karaoke (`DEC-044`).
- [x] **Calibración — Ventana independiente y segunda pantalla (Fase 2):** sesión compartida en Rust, ventana Tauri con el mismo workspace, colocación maximizada en la segunda pantalla, audio propio, guardado/cierre entre ventanas y una sola sesión activa (`DEC-051`).
- [x] **Calibración de letras — inicio/final y borrado global:** dos chips por fila, botones grandes `Marcar inicio`/`Marcar final` con avance, botones pequeños de fila sin avance, marcadores debajo de la fila y borrado global con confirmación; el final se guarda como ancla LRC compatible (`DEC-045`).
- [-] **Efectos de Audio Complementarios en AIMP:** descartado por el propietario el 2026-12-06. No se implementará la reverb por convolución.
- [-] **Control de Pitch / Velocidad Fina:** descartado por el propietario el 2026-12-06. No se implementará el ajuste fino de velocidad.
- [x] **Refinamiento de Filtros Facetados:** filtros combinables de género, década y sello con conteos contextuales en el Explorador; estado de sesión y limpieza global. Ver [`backlog-producto.md`](./backlog-producto.md).

> **Cierre de alcance (2026-12-06):** el propietario descartó reverb, pitch y las mediciones/validaciones de rendimiento pendientes. El Hito 2 queda cerrado funcionalmente. El **instalador NSIS de v0.9.0 quedó generado**; siguen abiertas la investigación de la red neuronal (backlog #6) y el paquete de imágenes precargadas (backlog #7), que no bloquean el uso diario.

---

## 4. 📦 Hito 3: Instalador NSIS y Auto-Detección de Hardware (IMPLEMENTADO v0.9.0)

> **Decisión tomada:** NSIS, sin firma de código, para uso personal. El instalador de v0.9.0 se generó con instalación por usuario, idioma español y accesos directos. Ver [`DEC-019`](../03-arquitectura/decisiones.md).

- [x] **Setup Wizard NSIS en Español:** asistente estándar de NSIS, instalación por usuario y acceso directo en el menú Inicio.
- [ ] **Auto-Detección Silenciosa de Hardware en Instalador:** queda como evolución futura; la app ya elige Laptop/Monitor en runtime y lo persiste.
- [x] **Configuración de Iconos y Rutas de Sistema:** icono actual de la app, accesos directos y carpeta `KumbiaTag` en el menú Inicio.
- [x] **Manejo de SmartScreen:** documentado en `despliegue.md` y el README; el instalador no está firmado.
- **Salida:** `src-tauri/target/release/bundle/nsis/KumbiaTag_0.9.0_x64-setup.exe` (3.84 MiB).

---

## 5. 🔮 Hito 4: Exploración de Letras Nativas Ultralivianas

- [x] **Motor de Letras Nativo — Fase 1:** parser LRC y carga de letras en Rust (`parse_lyrics`), con respaldo TypeScript y **sin cambios en el render DOM/CSS actual**. Medición en EQ-D01 (`RN-D-0002`): `E17` 240 FPS, p95 4,2 ms y 0 tareas largas; la fase 2 canvas/WebGL **no se justifica en nivel C** (`DEC-035`) y queda pendiente de reevaluar en laptop nivel A/B.

---

## 6. Actualizar cuando

- Se complete un hito de desarrollo o se entregue una funcionalidad planificada.
- Se agregue un nuevo requerimiento prioritario a la hoja de ruta.
- Se inicie la fase de construcción del instalador final.
