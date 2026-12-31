# Especificación de Requisitos del Sistema: KumbiaTag

> **Propósito:** Definir los requisitos funcionales (`RF-NNN`) y no funcionales (`RNF-NNN`) verificables de KumbiaTag.  
> **Responde a:** ¿Qué hace exactamente la aplicación? ¿Cuáles son los criterios de aceptación medibles de cada función? ¿Qué garantías de rendimiento y memoria debe cumplir?  
> **Fuente principal de:** Catálogo oficial de requisitos funcionales (`RF-001` a `RF-025`) y no funcionales (`RNF-001` a `RNF-007`).  
> **No contiene (ver):** Casos de uso y atajos de teclado → [02-requisitos/flujos-de-usuario.md](./flujos-de-usuario.md); Arquitectura interna de software → [03-arquitectura/arquitectura.md](../03-arquitectura/arquitectura.md).  
> **Depende de:** [01-proyecto/glosario.md](../01-proyecto/glosario.md), [01-proyecto/dominio.md](../01-proyecto/dominio.md).  
> **Entregar a otra IA para:** Verificar cumplimiento de funcionalidad, diseñar pruebas de aceptación automatizadas o evaluar el impacto de un cambio.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.12.0

---

## 1. ⚙️ Requisitos Funcionales (`RF-NNN`)

| ID | Nombre | Descripción y Criterio de Aceptación | Estado |
| :--- | :--- | :--- | :--- |
| **`RF-001`** | **Carga Progresiva de Biblioteca** | El sistema escanea recursivamente una carpeta seleccionada mediante diálogo nativo o ruta manual, emitiendo lotes continuos de pistas y estadísticas de carpetas vía IPC streaming sin congelar la ventana. | CONFIRMADA · IMPLEMENTADO |
| **`RF-002`** | **Tabla Virtualizada de Pistas** | Despliegue de colecciones masivas de hasta 50.000 pistas mediante virtualización del DOM, soportando ordenamiento multicriterio y desplazamiento fluido a 60 FPS. | CONFIRMADA · IMPLEMENTADO |
| **`RF-003`** | **Búsqueda Global Omnipresente** | Filtrado en tiempo real activable con `Ctrl+F` que evalúa simultáneamente todas las columnas de metadatos (título, grupo, cantante, sello, año, BPM, Camelot, catálogo, letra); al limpiar la búsqueda se restaura el punto de navegación previo sin perder la selección. | CONFIRMADA · IMPLEMENTADO |
| **`RF-004`** | **Filtro Desplegable Multiformato** | Menú emergente de selección múltiple que permite filtrar la colección por uno, varios o todos los formatos de audio presentes (FLAC, MP3, WAV, etc.). | CONFIRMADA · IMPLEMENTADO |
| **`RF-005`** | **Selección Masiva Directa** | Botones superiores para seleccionar todo visible (`Ctrl+A`), deseleccionar (`Esc`) con contador dinámico e invertir selección activa. | CONFIRMADA · IMPLEMENTADO |
| **`RF-006`** | **Inspector de Metadatos Unificado** | Formulario ergonómico con un campo por fila en General (salvo Pista/Total y BPM/Key/Energía), letras y comentarios amplios con herramientas separadas, edición individual y por lote, y persistencia física garantizada en las cabeceras de los archivos de audio. | CONFIRMADA · IMPLEMENTADO |
| **`RF-007`** | **Catalogación Fonográfica Avanzada** | Pestaña desplegable *Avanzadas* con activación contextual según formato físico (`45`, `LP`, `EP`, `CASSETE`, `CD`) para campos exclusivos del soporte y banderas fonográficas, sin duplicar los metadatos generales, que se editan únicamente en General. | CONFIRMADA · IMPLEMENTADO |
| **`RF-008`** | **Exportación Kumbia Sound (CSV RFC 4180)** | Generación de un único archivo CSV unificado codificado en UTF-8 con delimitador coma/punto y coma y 31 encabezados estrictos en orden inmutable, alimentado por los campos generales y los exclusivos de Avanzadas sin columnas duplicadas. | CONFIRMADA · IMPLEMENTADO |
| **`RF-009`** | **Gestor y Optimizador de Carátulas** | Extracción, visualización HD (modal con zoom) y compresión automática de imágenes incrustadas para evitar saturación del Explorador de Windows. Botón de guardado independiente de carátula. | CONFIRMADA · IMPLEMENTADO |
| **`RF-010`** | **Análisis DSP de BPM** | **RETIRADA en v0.9.0.** El motor de tempo por DSP se eliminó; el BPM se importa desde VirtualDJ o se edita a mano. La columna, el filtro y el metadato `TBPM` se conservan. | RETIRADA · v0.9.0 |
| **`RF-011`** | **Importador de Metadatos VirtualDJ** | Módulo para parsear el archivo `database.xml` de VirtualDJ, comparar rutas con normalización de volúmenes e importar masivamente BPM y clave Camelot. | CONFIRMADA · IMPLEMENTADO |
| **`RF-012`** | **Ecualizador de 20 Bandas estilo AIMP** | Ventana modal de ecualización gráfica Web Audio API con 20 filtros biquad, preamplificación (-15 a +15 dB), curva spline SVG interactiva, presets y bypass. | CONFIRMADA · IMPLEMENTADO |
| **`RF-013`** | **Consola Inferior MusicBee** | Barra permanente de reproducción en dos niveles con barra de progreso de alto contraste (contorno azul cielo en temas claro y oscuro, tirador visible y búsqueda por clic), miniatura de carátula interactiva, transporte joya, volumen, contador de tiempo con alerta serena y ficha de metadatos con energía e iconos. Grupo, Cantante, Álbum, Género, BPM, Camelot y Energía abren el Explorador agrupado por ese valor. | CONFIRMADA · IMPLEMENTADO |
| **`RF-014`** | **Vista Reproductor Inmersivo** | Pantalla completa con arte de carátula nítido sin recortes, número de pista gigante, ficha editorial contrastada y visualizador de espectro FFT. | CONFIRMADA · IMPLEMENTADO |
| **`RF-015`** | **Analizador de Discrepancias** | Detección de variaciones ortográficas indeseadas, dobles espacios, erratas, caracteres corruptos y marcas Mixed In Key con unificación canónica y pila de Deshacer (*Undo*). El análisis se actualiza solo mediante el botón **Analizar discrepancias** (los resultados del último ciclo permanecen visibles y se avisa si los metadatos cambiaron); **Ignorar grupo** persiste al cambiar de columna, cerrar/reabrir el modal o cambiar de pestaña hasta el siguiente análisis, sin modificar archivos. | CONFIRMADA · IMPLEMENTADO |
| **`RF-016`** | **Renombrador Masivo de Archivos** | Módulo de renombrado en dos fases con plantillas de tokens (`{track} - {title}`) que garantiza transaccionalidad sin colisiones. | CONFIRMADA · IMPLEMENTADO |
| **`RF-017`** | **Remapeo Automático de Volúmenes** | Detección de cambios de letra de unidad en discos externos (`F:` en PC vs. `D:` en Laptop), actualizando las rutas de la biblioteca sin reiniciar el escaneo. | CONFIRMADA · IMPLEMENTADO |
| **`RF-018`** | **Persistencia de Letras Estáticas** | Soporte para almacenar y leer letras de canciones en metadatos (`USLT` en ID3, `LYRICS` en FLAC, `©lyr` en MP4) con indicador de presencia `has_lyrics`. | CONFIRMADA · IMPLEMENTADO |
| **`RF-019`** | **Indexación Persistente y Verificación Delta** | Serialización en SSD (`%LOCALAPPDATA%\KumbiaTag\indices\`) para arranque de biblioteca en $\le 0.8\text{ s}$ y verificación en segundo plano mediante `mtime` y `file_size` sin releer cabeceras ID3. | CONFIRMADA · IMPLEMENTADO |
| **`RF-020`** | **Karaoke Sincronizado y Calibración** | Reproducción de letras LRC con verso activo (resaltado completo o barrido progresivo de izquierda a derecha con fin manual o automático por verso), desplazamiento GPU, salto por clic, calibración por verso (`±ms`, fijado al compás), estudio integrado **accesible con o sin letra** y **ventana independiente con segunda pantalla**, grabación tap-to-sync con barra espaciadora y búsqueda opcional en LRCLIB. Persistencia en `USLT`/`SYLT` (MP3), `LYRICS` (FLAC) y `©lyr` (MP4). | CONFIRMADA · IMPLEMENTADO |
| **`RF-021`** | **Perfiles de Pantalla Laptop / Monitor** | Conmutador de densidad con recarga obligatoria que ajusta tipografías, espaciados y efectos visuales para pantallas de 13"–15" o monitores de 24"+. | CONFIRMADA · IMPLEMENTADO |
| **`RF-022`** | **Filtros por Carátula y Letra** | Menú multicriterio que combina formatos de audio con presencia/ausencia de carátula y de letra, mostrando conteos en tiempo real y sincronización con la tabla virtual. | CONFIRMADA · IMPLEMENTADO |
| **`RF-023`** | **Clasificación por Estrellas Persistente** | Bloque **Clasificación** de 0.5 a 5 estrellas en pasos de media estrella en el Inspector (General), columna **Estrellas** en la tabla del Editor con la nota por pista (`4`, `4.5`; celda vacía si no tiene) y guardado exacto en los tags del archivo (`POPM` + `TXXX:RATING` en ID3 para MP3/WAV/AIFF, `RATING` en FLAC/M4A, ID3 embebido en WMA; Windows Explorer redondea la media estrella a la estrella entera), con soporte de lote, limpieza y filtro por cada valor de media estrella o Favoritas (4★+) en el Explorador. | CONFIRMADA · IMPLEMENTADO |
| **`RF-024`** | **Resumen de Cobertura de Letras e Imágenes** | En la cabecera, junto al total de pistas, se muestra la cantidad de pistas con letra e imagen; al pasar el cursor o enfocar se despliega el resumen rápido y al hacer clic un modal ampliado. El modal de imágenes muestra grupos y álbumes con más pendientes y mayor cobertura, completos/pendientes y desglose por formato explícito (`LP`, `45`, `EP`, `Mini LP`, `Cassette`, `CD`; sin inferir formatos). El de letras muestra géneros con menor/mayor cobertura, géneros al 100 %, conteos y porcentajes, excluyendo por completo `Balada`, `Baion`, `Pandilla`, `Rock`, `Bolero` e `Instrumental` y clasificando cada pista por su género principal sin duplicarla. Ambos temas claros/oscuros. | CONFIRMADA · IMPLEMENTADO |
| **`RF-025`** | **Afinidad Musical con Portadas y Coincidencias Explicadas** | Las tarjetas de **Afinidad Musical** son más grandes y muestran la portada del álbum afín cuando existe (la carátula más repetida entre sus archivos) o el monograma de iniciales si no hay imagen; la cabecera explica el cálculo con los pesos de la vista y cada tarjeta detalla qué comparten (géneros, cantante, grupo, sello, época y BPM). | CONFIRMADA · IMPLEMENTADO |
| **`RF-026`** | **Promedio de Estrellas por Álbum y Grupo** | Cada cabecera de carpeta de álbum y de grupo en el Editor muestra un indicador compacto de 5 estrellas con relleno proporcional y el promedio numérico a un decimal, calculado sobre las pistas valoradas (0.5–5) de esa carpeta; el grupo pondera todas las pistas valoradas de sus subcarpetas (suma de valoraciones / cantidad de pistas valoradas), excluye las no valoradas y muestra `Sin valoraciones` si no hay ninguna; se actualiza al cambiar una valoración. | CONFIRMADA · IMPLEMENTADO |

---

## 2. ⚡ Requisitos No Funcionales (`RNF-NNN`)

| ID | Nombre | Especificación Cuantitativa y Criterio de Aceptación |
| :--- | :--- | :--- |
| **`RNF-001`** | **Rendimiento de Renderizado** | Tasa de refresco **≥ 55 FPS sostenidos** durante scroll vertical rápido en la tabla con 50.000 pistas cargadas en hardware de referencia (Ryzen 7 y Core i5). |
| **`RNF-002`** | **Cero Bloqueo de Interfaz (Zero-Freeze)** | Ninguna operación de lectura de archivos o guardado por lote puede bloquear el hilo principal de React por más de **16 ms**. |
| **`RNF-003`** | **Consumo de Memoria Controlado** | Consumo de memoria RAM del proceso frontend **< 500 MB** al cargar bibliotecas de 30.000 canciones gracias a virtualización estricta. |
| **`RNF-004`** | **Soporte Offline Absoluto** | Todas las funcionalidades nucleares (escaneo, etiquetado, reproducción, exportación) operan **100% offline**. La única función opcional que usa red es la búsqueda de letras en LRCLIB, que el usuario activa manualmente y cuya ausencia no degrada el resto. |
| **`RNF-005`** | **Resiliencia ante Desconexión** | Si una unidad de disco externa se desconecta durante la sesión, la app pasa a **modo solo lectura** con banner amigable sin abortar ni corromper el estado. |
| **`RNF-006`** | **Escritura Física Atómica** | Las operaciones de escritura en disco deben asegurar la integridad de la cabecera del archivo de audio mediante librerías nativas probadas (`id3`, `metaflac`, `mp4ameta`), preservando el flujo de audio intacto. |
| **`RNF-007`** | **Blindaje del Puente IPC** | Todo comando que recibe rutas valida que el archivo exista, sea regular y tenga extensión de audio permitida. Se prohíbe el cruce de directorios en renombrados y se imponen cotas de 350 MB (audio), 25 MB (carátula base64) y 250 MB (XML de VirtualDJ). |

---

## 3. Actualizar cuando

- Se agregue, modifique o retire una funcionalidad del sistema.
- Cambien los umbrales cuantitativos de rendimiento o memoria.
- Se implemente una nueva integración con software externo.
