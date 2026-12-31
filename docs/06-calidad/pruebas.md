# Estrategia de Pruebas y Validación: KumbiaTag

> **Propósito:** Definir el plan de pruebas automatizadas, pruebas de integración y protocolos de verificación manual para asegurar la estabilidad de KumbiaTag.  
> **Responde a:** ¿Cómo se prueba el software? ¿Qué comandos se ejecutan antes de hacer commit? ¿Cómo se valida que la escritura física de tags y la exportación a CSV no contengan regresiones?  
> **Fuente principal de:** Estrategia de pruebas unitarias, recetas de prueba manual y comandos de verificación de compilación.  
> **No contiene (ver):** Protocolo de medición de FPS y benchmarking → [06-calidad/rendimiento.md](./rendimiento.md); Seguridad e integridad de archivos → [06-calidad/seguridad-y-datos.md](./seguridad-y-datos.md).  
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md).  
> **Entregar a otra IA para:** Escribir nuevos tests unitarios, diseñar casos de prueba automatizados o validar un hito de entrega.  
> **Estado:** VIGENTE · **Última revisión:** 2026-12-06 · **Describe la versión:** v0.12.0

---

## 1. 🧪 Estrategia de Pruebas por Niveles

KumbiaTag implementa tres capas de verificación continua:

```mermaid
flowchart TD
    N1["1. Verificación de Compilación Estática\n(0 errores en TypeScript y Rust)"] --> N2["2. Pruebas Unitarias de Lógica Pura\n(Vitest + cargo test)"]
    N2 --> N3["3. Recetas de Verificación Manual\n(validación visual y escucha de audio)"]
```

### 1.1. Nivel 1: Verificación Estática Obligatoria
Antes de cada commit, es mandatorio ejecutar:
```powershell
# Verificación de tipos en TypeScript y bundle Vite
npm run build

# Verificación del analizador estático y préstamo de Rust
cargo check --manifest-path src-tauri/Cargo.toml
```

### 1.2. Nivel 2: Pruebas Unitarias de Lógica Pura
- **Frontend (Vitest):**
  ```powershell
  npm test          # ejecución única
  npm run test:watch
  ```
  Cubre `lib/multiValue`, `lib/pathMatch`, `lib/confirm`, `lib/libraryMetadataStats`, `explorer/grouping`, `explorer/facets`, `explorer/libraryStats`, `explorer/entityAffinity`, `explorer/affinityPresentation`, `track-table/grouping`, `track-table/navigationAnchor`, `inspector/fieldUtils`, `player/karaokeUtils`, `player/stanzaUtils`, `player/noteAnimation`, `player/auroraEnergy`, `lib/format`, `services/appUpdater`, `services/artistPortrait`, `services/byteLruCache`, `services/dominantCover`, `services/lyricsService`, `services/lyricsPersistence`, `services/audioSource`, `discrepancy-analyzer/mikCommentCleaner`, `tag-clipboard/tagClipboardUtils`, `tag-clipboard/clipboardLimits`, `stores/usePlayerStore.security`, `stores/useLyricsCalibrationStore`, `lyrics-calibration/calibrationUtils`, `lyrics-calibration/calibrationQueue`, `lyrics-calibration/calibrationKeyboard`, `lyrics-calibration/calibrationEvents`, `lyrics-calibration/focusTrap`, `lyrics-calibration/openCalibration` y `services/kumbiaSoundExport`.
  **Estado actual:** 50 archivos, 361 casos (incluye monogramas, referencia de letras, agrupación de producciones completas, facetas de calificación, columna **Estrellas**, cobertura de letras/imágenes y estadísticas por álbum/formato, promedio de estrellas en carpetas, afinidad explicada, portada dominante, exportación exacta, ancla de navegación y notas de actualización en texto plano).
- **Backend (Rust):**
  ```powershell
  cargo test --manifest-path src-tauri/Cargo.toml
  ```
  Cubre `Bpm`, `MusicalKey`, la allowlist/validación de `security.rs`, el parser LRC nativo (`domain/lyrics.rs`), los adaptadores de tags (incluido `POPM`/calificación y WAV) y el mapeo de calificación (`stars_to_popm`, `popm_to_stars`).
  **Estado actual:** 46 casos (incluye el hash dominante de carátulas y la calificación con medias estrellas).
- **No hay pruebas de componentes React ni E2E**; eso requeriría una decisión adicional. La interfaz del estudio de calibración (abrir/cerrar, navegación de la cola y sincronización del guardado con el inspector) queda como verificación manual.

### 1.3. Nivel 3: Verificación Manual
Las recetas de la sección 2 siguen siendo obligatorias para todo cambio visual, de audio o de flujo de usuario.

---

## 2. 📋 Recetas de Verificación Manual Crítica

| Componente | Qué Probar | Resultado Esperado |
| :--- | :--- | :--- |
| **Tabla Virtualizada** | Scroll vertical rápido a través de miles de canciones. | Desplazamiento suave continuo sin parpadeos blancos ni micro-pausas. |
| **Inspector de Tags** | Modificar Título, Sello y Catálogo; presionar `Ctrl+S`. | Los cambios se persisten en disco; al recargar la carpeta, los valores se mantienen intactos. |
| **Inspector: General en filas y Letras** | Seleccionar una pista con varios campos; intentar seleccionar con el ratón el texto de Compositor y luego de Director; revisar las tarjetas de Letra y Comentario. | Cada campo ocupa su propia fila (salvo Pista/Total y BPM/Key/Energía); el texto largo no choca con la `X`; los botones de letra/comentario quedan separados y los textareas son más altos y redimensionables; el formulario se desplaza verticalmente sin comprimir controles. |
| **Inspector: Avanzadas sin duplicados** | Abrir Avanzadas en una pista; comprobar que no repite Título, Grupo, Álbum, Año, Sello, Catálogo, Pista, Género, BPM, Key ni Comentario; editar Solo en 45/LP relacionado o Voz y guardar; exportar CSV. | Los campos generales solo se editan en General; Avanzadas solo muestra los exclusivos; al guardar se escriben ambos grupos; el CSV mantiene exactamente 31 columnas y el orden/mapping de siempre. |
| **Búsqueda: conservar carpeta y selección** | En el Editor, dentro de un álbum (p. ej. Sonido 2000), seleccionar una pista; buscar el nombre de un cantante; borrar la búsqueda; repetir varias búsquedas consecutivas y volver a limpiar. | La selección se conserva y la vista regresa exactamente a la carpeta/posición previa, no salta al inicio; las búsquedas consecutivas no alteran la lista ni el scrubber lateral derecho. |
| **Scrubber lateral de carpetas** | Arrastrar el deslizador derecho a distintas alturas y pulsar los botones superior e inferior. | El tooltip de carpeta coincide con la posición; arrastrar hacia abajo avanza de forma monótona; los botones llevan a `scrollTop = 0` y al final real de la lista. |
| **Resumen de Letras e Imágenes en Cabecera y Modal Ampliado** | Cargar una carpeta; pasar el cursor o enfocar los chips `X con letra` / `Y con imagen` y luego hacer clic en cada uno; revisar los grupos/álbumes con más pendientes y mayor cobertura, el desglose `LP`/`45`/`EP`/`Mini LP`/`Cassette`/`CD` solo cuando exista `release_format` y la sección de letras (géneros al 100 %, menor/mayor porcentaje, conteos); comparar con los filtros; repetir en modo claro y oscuro. | El hover conserva la tarjeta rápida (hasta 5 géneros/grupos) y el clic abre el modal con scroll, tarjetas, barras y listas ordenadas; las imágenes muestran completos/pendientes por grupo y álbum y por formato explícito (sin inventar formatos ni duplicar álbumes); las letras excluyen Balada, Baion, Pandilla, Rock, Bolero e Instrumental de todos los cálculos y muestran `Sin género` si falta; ambos modos y ambos temas son legibles. |
| **Promedio de Estrellas en Carpetas de Álbum y Grupo** | Clasificar pistas de dos álbumes de un mismo grupo con distinta cantidad de pistas (p. ej. 10 con 5★ y 20 con 3★) y dejar otras sin clasificar; revisar la cabecera del álbum y la carpeta principal del grupo; cambiar una valoración y guardar; probar un grupo sin valoraciones. | Cada álbum muestra su promedio propio con una estrella ámbar y el número a un decimal al lado; la carpeta principal del grupo muestra el promedio ponderado por archivo (p. ej. 3.7, no 4.0) incluyendo subcarpetas y excluyendo pistas sin nota; las cabeceras sin valoraciones muestran una estrella en contorno y `Sin valoraciones`; al guardar una valoración los promedios se actualizan; el tooltip indica el promedio y cuántas pistas valoradas lo forman. |
| **Afinidad Musical de Álbumes** | Abrir un álbum con carátula y revisar sus tarjetas afines; probar un álbum afín con varias portadas entre sus archivos y otro sin carátula. | Las tarjetas son grandes y explican los pesos; cada una lista qué comparte (géneros, cantante, grupo, sello, época y BPM); el álbum con carátula muestra la portada más repetida y el que no tiene conserva sus iniciales. |
| **Analizador de Discrepancias: análisis manual, ignorados y contraste** | Abrir el analizador, elegir **Género**, pulsar **Ignorar grupo** en un grupo y cambiar a **Cantante** y de vuelta a **Género**; cerrar y reabrir el modal; cambiar a la pestaña **Explorador** y volver al **Editor**; editar el género de una pista en el Inspector y guardar (`Ctrl+S`) sin reanalizar; finalmente pulsar **Analizar discrepancias**. Repetir en modo claro y oscuro revisando grupos, Paso 1 y Paso 2. | Al abrir se muestra el último análisis con su hora; el grupo ignorado desaparece y sigue ausente tras cambiar de columna, cerrar/reabrir y cambiar de pestaña, con el contador `(N ignorado(s))`; ignorar no modifica los archivos; tras editar metadatos los resultados y la hora anteriores siguen visibles junto al aviso `● metadatos cambiados` y el banner explicativo; al pulsar **Analizar discrepancias** se actualizan los resultados, se limpian los ignorados y vuelven a aparecer todos los grupos. En ambos temas se distinguen claramente los grupos, los pasos 1/2, la variante canónica (verde) de la que se reemplaza (naranja/ámbar) y los badges numéricos; no hay texto amarillo tenue sobre fondo claro ni controles ilegibles. |
| **Clasificación por Estrellas (medias estrellas)** | Seleccionar una pista, hacer clic en la mitad izquierda de la 4.ª estrella de **Clasificación** en el Inspector (debe marcar `3.5/5` y media estrella rellena), guardar (`Ctrl+S`) y revisar la columna **Estrellas** del Editor; recargar la biblioteca y abrir las propiedades del MP3 en Windows Explorer. Probar también `0.5`, `2.5` y `5`; repetir en selección múltiple y filtrar por **4 estrellas y media** y **Favoritas (4★ o más)** en el Explorador. | El tooltip de cada mitad indica `Marcar 3 estrellas y media` / `Marcar 4 estrellas`; el contador muestra `3.5/5`; la fila muestra `★ 3.5` y tras recargar se conserva; Windows Explorer muestra «4 estrellas» (redondeo de la estrella entera) mientras KumbiaTag conserva `3.5`; las pistas sin clasificar dejan la celda vacía; los filtros separan `4.5`, `4`, `3.5`… y Favoritas incluye `4`, `4.5` y `5`; **Limpiar** y guardar borra la clasificación y vacía la celda. |
| **Ecualizador AIMP** | Subir bandas de graves (31, 63 Hz) y hacer clic derecho sobre una banda. | El cambio tímbrico es audible al instante; el clic derecho devuelve la banda a $0.0\text{ dB}$. |
| **Sincronizador VirtualDJ** | Abrir `database.xml` con temas de la sesión. | Los valores de BPM y clave Camelot se completan en la tabla con sus colores distintivos. |
| **Carátulas HD** | Abrir modal de carátula en el inspector (icono de ojo). | Se abre el modal con zoom HD sin bloquear el hilo de la música. |
| **Escenario de Karaoke y Telemetría** | Reproducir tema con letra sincronizada en Modo Laptop; abrir Profiler con `Ctrl+Shift+P` o desde *Herramientas*. | El teleprompter se desplaza a 60 FPS fijos sin micro-tirones; el profiler registra métricas estables con 0 tareas largas. |
| **Explorador: jerarquía de género** | Navegar por **Géneros** y elegir un género (por ejemplo `Cumbia Fuzz`); repetir por **Cantantes**. Revisar el **directorio de la izquierda**, entrar a la entrada global del género y abrir una entidad de cada bloque. | La sección global muestra el total de canciones y una entrada titulada con el nombre del género; al seleccionarla, la pestaña **Canciones** muestra todas las coincidencias y **Reproducir todo** las encola. Debajo se conservan **Género principal** y **También aparece como género complementario**, cada bloque con su conteo; el género filtrado no se repite al navegar por Géneros. La tabla de temas del artista sigue igual que antes. Por **Sellos**, los logos del lote precargado (Infopesa, Midas…) se ven en el directorio, la cabecera y la tarjeta «Toda la discografía». |
| **Reproducción en formatos de calidad** | En la versión instalada, reproducir un MP3, un FLAC 44.1/16, un FLAC 96/24 grande (p. ej. *1987 - Mensaje de Amor*) y un WAV de 30 MB. | Todos arrancan casi al instante (≈0.2–0.5 s), sin diferencia perceptible entre MP3 y FLAC/WAV, aprovechando el protocolo `asset` directo (sin respaldo por IPC). |
| **WAV: misma vista en la app y en Windows** | Guardar un `.wav` desde el Editor (con acentos en título/artista) y abrir su carpeta en el Explorador de Windows en vista de detalles. | Explorer muestra los mismos título, artista, álbum, género, año y pista que la app, con los acentos correctos (sin `?` ni mojibake). La píldora del salto entre carpetas permanece dentro de la ventana al llevar el cursor al final de la barra. |
| **Editor: tabla y etiquetas** | Abrir una biblioteca en el Editor; arrastrar una cabecera (p. ej. *Género* sobre *BPM*); hacer clic en otra cabecera sin arrastrar; seleccionar una pista y alternar claro/oscuro en el inspector. | Las cabeceras se ven en MAYÚSCULA, negrita y centradas; tras *Compositor* aparece **DIRECTOR** con su valor. Al arrastrar, la columna destino se resalta y al soltar la columna queda en su nueva posición (el orden persiste); el clic sin arrastrar solo ordena los datos. Las etiquetas del inspector (Título, Cantante, Director Musical…) se leen en teal en ambos temas. |
| **Instalador: dependencias automáticas** | Ejecutar el `setup.exe` en una PC con la app ya instalada y con WebView2/VC++ presentes (y, si es posible, en una máquina limpia o tras desinstalar el redistribuible de VC++). | Con todo presente: instala sin tocar dependencias y el temporal `vc_redist.x64.exe` **no queda** en la carpeta de la app. Sin alguna dependencia: el mismo instalador la instala durante el proceso (puede pedir UAC) y la app arranca al terminar. Los datos previos se conservan. |
| **Actualizaciones automáticas** | En la **versión instalada**: abrir la app (comprobación silenciosa a los pocos segundos) y usar **Configuración → Actualizaciones → Buscar actualizaciones**. Publicar una versión de prueba mayor en GitHub Releases con su `.sig` y `latest.json`. | Sin novedad: «Ya estás en la última versión». Con novedad: aviso con la versión y botón **Descargar e instalar** con porcentaje; al terminar, la app se reinicia en la versión nueva y tus datos se conservan. En desarrollo, el botón explica que solo funciona en la versión instalada. |
| **Aviso de actualización en texto plano** | Publicar una versión de prueba cuyo `latest.json` contenga notas markdown (`##`, `**negrita**`, `- lista`, emojis) y abrir la app instalada. | El diálogo muestra el título de secciones en mayúsculas, viñetas `•` y texto limpio, sin `#`, `**`, backticks ni emojis; conserva el aviso, la versión y los botones **Actualizar ahora / Más tarde**. |
| **Estudio de Calibración de Letras** | Abrir desde el Editor (`Calibrar letra`) y desde el Reproductor → *Herramientas* (`Calibrar letra`, `Editar Timestamps` y `Grabar con Espacio`). Escribir, marcar con `F2`, ajustar con `[`/`]`, usar bucle y velocidad, guardar y cerrar con cambios. | El estudio cubre la ventana sin desmontar el editor; la tabla y sus campos sin guardar siguen detrás; `Enter` solo marca en `Sincronizar` y no pisa tiempos existentes; la cola navega con confirmación; el guardado actualiza el tag y el campo de letra del inspector. |
| **Letras largas (500-1000 líneas)** | Cargar un `.txt` de 500 o 1000 líneas en el Inspector, abrir el estudio, teclear en LETRA y TIMESTAMPS y desplazarse. | Sin tirones ni tareas largas; 500 líneas abren en ~0.4 s y 1000 en ~0.65 s; el tecleo ronda 11-44 ms; las filas fuera del viewport no se pintan hasta acercarse. |
| **Karaoke: reorganización y estudio sin letra** | Comprobar `⚙️ Configuración` al inicio de las pestañas, `Cola (N)` junto a *Ficha Fonográfica* y solo `Herramientas` en el extremo derecho. En el escenario, verificar que solo quedan degradado, color de letra, barrido y animación. Abrir una pista **sin letra**, entrar en **Herramientas → Calibrar letra** y escribir una línea. | La configuración abre el mismo popover (hacia la derecha); la Cola sigue abriendo su drawer; el estudio abre sin letra en modo `Texto` y permite escribir/guardar; el escenario no muestra botones de edición. |
| **Ventana de Calibración / Segunda Pantalla** | Con dos monitores, pulsar **Abrir en segunda pantalla** desde el estudio integrado; comprobar que la ventana se maximiza en el monitor secundario. Escribir, marcar, guardar, cerrar y reabrir. | La vista integrada se cierra; la ventana usa su propio audio y arranca en pausa en el mismo tiempo/verso; el guardado actualiza la ventana principal; al cerrar, la principal recupera el foco; no hay doble audio. |

> **Brechas de verificación manual cerradas (2026-12-06):** las tres interacciones que antes quedaban pendientes fueron validadas por el propietario: (1) abrir el estudio con el **editor de fondo** y comprobar que sus campos sin guardar sobreviven; (2) **Anterior/Siguiente** de la cola con y sin cambios pendientes, incluida la confirmación; (3) **Guardar** y comprobar que el tag y el campo de letra del inspector se actualizan. La lógica pura de líneas, cola, atajos, persistencia y eventos sigue cubierta por Vitest; no existen pruebas de componentes React ni E2E.

> **Resultado de la última verificación manual (2026-12-06):** el propietario validó en su PC de dos pantallas el flujo completo de la **Ventana de Calibración / Segunda Pantalla**: apertura maximizada en el monitor secundario, una sola sesión sin doble audio, guardado de una letra parcialmente sincronizada (inicios, finales y líneas sin tiempo), inserción de `♪`/`♫` sin hora en el mismo renglón, reapertura con los tiempos recuperados y cierre con retorno del foco a la ventana principal. También validó **desconectar el monitor** con la ventana abierta: la ventana vuelve a la pantalla encendida, la música sigue y el borrador no se pierde.

> **Incidencias de la ronda de brechas (2026-12-06):** pasaron el **Inspector con cambios sin guardar** y el **guardado en tag + Inspector**. La confirmación de **cambios sin guardar** falló inicialmente: al pulsar **Cancelar** en la cola o en **Volver**, la pista cambiaba o el estudio se cerraba porque el plugin de diálogo sustituye `window.confirm` por una promesa. Se corrigió con `confirmAction` asíncrono (`DEC-053`) y se revalidó con éxito: **Seguir aquí / Seguir editando** conserva la pista y el borrador; **Descartar y cambiar / Descartar y cerrar** avanza o cierra sin guardar.

> **Prueba de esfuerzo de 240 líneas (2026-12-06):** se detectaron dos problemas: teclear generaba tareas de ~100 ms por pulsación y, si el foco se perdía, `Enter` llegaba a la tabla de fondo y reproducía la pista seleccionada; el estudio podía quedar sin audio. Se corrigió preservando la identidad de las líneas no editadas, enfocando el texto al pulsar la fila y aislando los atajos de fondo (`DEC-054`). **Revalidado con éxito por el propietario:** 240 líneas, tecleo fluido, `Enter` avanza dentro del estudio, sin errores de audio ni congelaciones. Medición en desarrollo tras el arreglo: **20–30 ms por pulsación, sin tareas largas**; no hace falta virtualizar a ese tamaño.

> **Prueba B — scope `asset` y cola desde el Editor (2026-12-06):** tras corregir la cola del Inspector para usar la carpeta visible (`DEC-055`), el propietario validó en la ventana independiente el audio al abrir, al pasar a la **siguiente** pista y al volver a la **anterior**, además de reproducir y buscar dentro de la pista sin errores. El scope `asset` (o su respaldo binario) cubre la carpeta y el cambio de pista. Prueba B validada.

---

## 3. Actualizar cuando

- Se incorpore un framework de pruebas E2E automatizado (ej. Playwright o WebDriver).
- Se agreguen nuevos tests unitarios en crates de Rust.
- Cambie el protocolo de verificación previa a los commits.
