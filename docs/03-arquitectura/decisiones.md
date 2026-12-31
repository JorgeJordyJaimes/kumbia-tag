# Registro Canónico de Decisiones de Arquitectura y Producto

> **Propósito:** Registrar formalmente las decisiones técnicas, de arquitectura y de diseño de producto tomadas en KumbiaTag, con su contexto, justificación y consecuencias.  
> **Responde a:** ¿Por qué el sistema está construido así? ¿Qué alternativas se evaluaron y por qué se descartaron? ¿Qué decisiones están vigentes o reemplazadas?  
> **Fuente principal de:** Registro de decisiones (`DEC-001` a `DEC-074`).  
> **No contiene (ver):** Arquitectura técnica del sistema → [03-arquitectura/arquitectura.md](./arquitectura.md); Requisitos del producto → [02-requisitos/requisitos.md](../02-requisitos/requisitos.md).  
> **Depende de:** [03-arquitectura/arquitectura.md](./arquitectura.md).  
> **Entregar a otra IA para:** Comprender el porqué detrás del código antes de proponer refactorizaciones o cambios estructurales que violen decisiones previas.  
> **Estado:** VIGENTE · **Última revisión:** 2026-12-21 · **Describe la versión:** v0.11.0

---

## 1. 📜 Catálogo de Decisiones de Arquitectura (`DEC-NNN`)

### `DEC-001` · Adopción de Tauri v2 + Rust en sustitución de Electron
- **Fecha:** 2026-10-15 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Las herramientas de escritorio basadas en Electron consumen habitualmente más de 1 GB de RAM al manejar 20.000 canciones y sufren latencia perceptible en la interacción con el sistema de archivos.
- **Decisión:** Utilizar **Tauri v2** con backend nativo en **Rust** y frontend web ligero en React.
- **Consecuencias:** Consumo de memoria reducido en más de un $70\%$, acceso seguro a librerías de bajo nivel y ejecución de código nativo sin sobrecarga de NodeJS en producción.

---

### `DEC-002` · Virtualización Obligatoria con `@tanstack/react-virtual`
- **Fecha:** 2026-10-18 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Renderizar 50.000 nodos de fila en el DOM saturaba el subárbol de React, congelando la interfaz por más de 10 segundos al hacer scroll.
- **Decisión:** Adoptar `@tanstack/react-virtual` para renderizar única y exclusivamente las filas visibles en pantalla (ventana activa de ~30 elementos).
- **Consecuencias:** Tasa de refresco constante a 60 FPS con memoria DOM plana sin importar si la biblioteca tiene 1.000 o 50.000 temas.

---

### `DEC-003` · Reimplementación Ultraliviana de Karaoke Basada en Eventos Nativos
- **Fecha:** 2026-10-22 (Revisado: 2026-11-05) · **Estado:** `SUPERADA · REIMPLEMENTADO`
- **Contexto:** Las iteraciones previas con bucles `requestAnimationFrame` a 60/120 FPS y mutaciones masivas al DOM raíz provocaban saturación térmica y congelamientos en WebView2.
- **Decisión:** Reemplazar el bucle continuo por una arquitectura 100% reactiva y liviana: evaluación de índice de estrofa dentro del evento nativo `timeupdate` (4 Hz) con búsqueda binaria $O(\log N)$, desplazando el riel con `translate3d` por GPU únicamente cuando cambia el verso activo. Incorporar el modo estudio "Tap-to-Sync" para marcado con barra espaciadora y consulta en línea a LRCLIB.
- **Consecuencias:** Consumo de CPU plano del 0% en reposo, renderizado suave, estabilidad garantizada y resolución completa de la deuda técnica `TD-001`.

---

### `DEC-004` · Análisis DSP Exclusivo para BPM y Preservación de Camelot
- **Fecha:** 2026-10-24 · **Estado:** `OBSOLETA · REEMPLAZADA por DEC-057`
- **Contexto:** Los algoritmos automáticos de estimación de tonalidad matemática fallan frecuentemente ante guitarras distorsionadas de chicha con afinaciones no estándar.
- **Decisión:** El motor DSP analiza exclusivamente el **BPM**; la clave armónica **Camelot** se preserva intacta y se sincroniza desde bases de datos especializadas para DJs (VirtualDJ) o se ingresa manualmente.
- **Consecuencias:** Cero sobreescritura accidental de clasificaciones armónicas profesionales de DJs.

---

### `DEC-005` · Desacoplamiento Estricto de Concurrencia: Tokio vs. Rayon
- **Fecha:** 2026-10-25 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La ejecución simultánea de escaneo de archivos en disco y cálculo de FFT bloqueaba los hilos del sistema operativo.
- **Decisión:** Asignar las tareas de E/S al runtime asíncrono **Tokio** y las tareas de cálculo matemático matemático al threadpool paralelo **Rayon**, comunicándolos mediante `crossbeam-channel`.
- **Consecuencias:** Cero bloqueos de ventana (*zero-freeze*) y cancelación instantánea de operaciones.

---

### `DEC-006` · Inspector Unificado en Pares Ergonómicos
- **Fecha:** 2026-10-26 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La división del inspector en pestañas "Principal" y "Extendido" obligaba al usuario a realizar múltiples clics innecesarios para editar un catálogo o sello.
- **Decisión:** Unificar todos los campos en un formulario fluido agrupando campos afines de dos en dos (*Año/Pistas*, *Sello/Catálogo*, *BPM/Clave*).
- **Consecuencias:** Reducción de más de un $50\%$ en clics y desplazamiento vertical en el panel lateral.

---

### `DEC-007` · Compresión y Optimización Automática de Carátulas
- **Fecha:** 2026-10-27 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La inclusión de fotos de portada sin comprimir (3 a 5 MB) colapsaba el Explorador de Windows al generar miniaturas en carpetas con álbumes editados.
- **Decisión:** Redimensionar y comprimir automáticamente las imágenes incrustadas antes de escribirlas en las cabeceras de audio.
- **Consecuencias:** Cargas instantáneas en Windows Explorer y prevención de corrupción de tags por imágenes sobredimensionadas.

---

### `DEC-008` · Diferimiento de la Detección de Hardware al Instalador Asistido
- **Fecha:** 2026-10-29 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El botón flotante de rendimiento en la esquina inferior derecha saturaba visualmente la interfaz y no correspondía al flujo de trabajo del usuario.
- **Decisión:** Retirar el botón flotante de la UI. La auto-detección de componentes de hardware se ejecutará automáticamente durante el instalador final (.msi / setup wizard). En desarrollo y PC la app opera por defecto en perfil `FULL`.
- **Consecuencias:** Barra de herramientas limpia y diseño despejado.

---

### `DEC-009` · Ecualizador Gráfico de 20 Bandas estilo AIMP con Web Audio API
- **Fecha:** 2026-10-29 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El usuario requería una herramienta de modelado sonoro de alta precisión con la estética clásica de AIMP para sintonizar vinilos históricos.
- **Decisión:** Implementar un ecualizador de 20 bandas (LowShelf 31Hz, HighShelf 22kHz, 18 Peaking con Q=1.4) con curva spline SVG interactiva, rampa lineal de ganancia y presets musicales.
- **Consecuencias:** Cero latencia, respuesta sonora cálida y visualización en tiempo real sin impacto en la CPU.

---

### `DEC-010` · Sistema de Catalogación Fonográfica y Exportador Kumbia Sound (CSV RFC 4180)
- **Fecha:** 2026-10-29 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Se realizaba doble trabajo manual al ingresar metadatos en los archivos de audio y luego transcribirlos en hojas de cálculo para la ingesta musicológica.
- **Decisión:** Implementar pestaña desplegable *Avanzadas* con activación contextual según formato físico (`45`, `LP`, `EP`, etc.) y exportador directo a CSV unificado de 32 encabezados estrictos.
- **Consecuencias:** Eliminación del doble trabajo manual e integración directa con Kumbia Sound.
- **Nota de vigencia (v0.4.0):** el contrato actual de `KUMBIA_SOUND_HEADERS` tiene **31 columnas**. La cifra de 32 correspondía a una versión previa del exportador; la fuente principal es `src/services/kumbiaSoundExport.ts`.

---

### `DEC-011` · Barra de Herramientas Superior con Iconos y Menú Multiformato
- **Fecha:** 2026-10-29 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Los botones con texto largo ocupaban demasiado espacio horizontal impidiendo visualizar la ruta de la carpeta.
- **Decisión:** Convertir los botones a solo icono con tooltips descriptivos al pasar el ratón, agregar botones de selección masiva directa (`Ctrl+A`, `Esc`) e implementar menú desplegable multiselección de formatos de audio.
- **Consecuencias:** Barra moderna, limpia y funcional idéntica a consolas de edición profesionales.

---

### `DEC-012` · Regla de Reporte: Guía de Comprobación Visual Directa (Antes vs. Ahora)
- **Fecha:** 2026-10-30 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El propietario necesita validar de inmediato en pantalla cada cambio sin tener que descifrar explicaciones abstractas de código.
- **Decisión:** Toda entrega de cambios importantes por parte del agente debe incluir obligatoriamente en el chat un reporte estructurado por módulos con contraste exacto **Antes vs. Ahora** (tamaños en px, colores, atajos y ubicación).
- **Consecuencias:** Verificación visual y funcional en segundos garantizada.

---

### `DEC-013` · Indexación Persistente en SSD Local y Detección por Número de Serie de Volumen
- **Fecha:** 2026-10-30 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Las bibliotecas fonográficas ubicadas en discos mecánicos USB (`5400 RPM`) tardaban más de 60 segundos en escanearse por la latencia física de búsqueda del cabezal, y el cambio de letra de unidad (`F:` en PC vs. `D:` en Laptop) invalidaba las rutas relativas.
- **Decisión:** Implementar `LibraryIndex` serializado en el SSD del sistema (`%LOCALAPPDATA%\KumbiaTag\indices\`) con doble archivo `.json` y `.bak`. Asociar el índice al número de serie de hardware del volumen (`GetVolumeInformationW`) para remapear letras automáticamente y ejecutar un rescan incremental diferencial (*Background Delta*) basado en `mtime` y `file_size` sin releer cabeceras ID3.
- **Consecuencias:** Arranque de biblioteca en menos de $0.8\text{ segundos}$ ($800\times$ más rápido), inmunidad a cambios de puerto USB y cero congelamientos en la interfaz.

---

### `DEC-014` — Retiro de OGG y Opus
- **Fecha:** 2026-11-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La allowlist aceptaba `.ogg` y `.opus`, pero no existía adaptador de escritura; la UI podía intentar guardar y fallar.
- **Decisión:** Retirar ambos formatos del escaneo, del rescan incremental y de `SUPPORTED_AUDIO_EXTENSIONS`. No se listan ni se aceptan por IPC en v0.4.0.
- **Consecuencias:** `TD-003` queda resuelto. Si en el futuro se implementa un `TagRepository`, deberán reincorporarse con pruebas y documentación.

---

### `DEC-015` — Soporte Básico Oficial de WMA/ASF
- **Fecha:** 2026-11-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El adaptador ASF/WMA escribe solo campos básicos mediante ID3 embebido e ignora campos fonográficos y discos. El propietario conserva archivos WMA temporales que migrará a WAV/FLAC.
- **Decisión:** Declarar WMA/ASF como soporte básico oficial: lectura/escritura de campos generales, carátula y letra simple. Añadir `.asf` a la allowlist. No se completará el adaptador nativo ASF por ahora.
- **Consecuencias:** `TD-004` queda aceptado como limitación documentada. Los campos fonográficos avanzados no se guardan en WMA.

---

### `DEC-016` — Retiro de MusicBrainz, AcoustID y `reqwest`
- **Fecha:** 2026-11-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Los módulos de red eran stubs sin comando asociado y `reqwest` generaba una advertencia de dependencia sin uso. El propietario publicará las letras en su propio sitio web en una fase futura.
- **Decisión:** Eliminar `infrastructure/network/` y la dependencia `reqwest`. La aplicación vuelve a ser estrictamente local, salvo LRCLIB opcional.
- **Consecuencias:** `TD-005` queda resuelto. Cualquier enriquecimiento futuro exigirá una nueva `DEC` con consentimiento, CSP y manejo de API keys.

---

### `DEC-017` — Puente IPC Tipado Único
- **Fecha:** 2026-11-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Las llamadas `invoke` estaban dispersas en componentes, stores y servicios, con nombres de comando y payloads repetidos y sin una fuente única.
- **Decisión:** Centralizar todos los comandos en `src/lib/ipc.ts`, exponer `IPC_EVENTS` para los eventos y prohibir `invoke` fuera de ese módulo. Los tipos que cruzan el puente viven en `src/types/bindings.ts`.
- **Consecuencias:** Un cambio de firma se hace en un solo lugar; los componentes quedan desacoplados de Tauri. Regla registrada en `arquitectura.md` §3.3.

---

### `DEC-018` — Toolchain de Pruebas Unitarias: Vitest + `cargo test`
- **Fecha:** 2026-11-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** No existían pruebas automatizadas; toda verificación dependía de compilación y revisión manual.
- **Decisión:** Adoptar **Vitest** para lógica pura del frontend y `cargo test` para el dominio Rust. No se añaden pruebas E2E ni de componentes en esta fase. Scripts: `npm test` y `npm run test:watch`.
- **Consecuencias:** 6 archivos de prueba en frontend (28 casos) y 9 pruebas Rust. `TD-006` queda resuelto. Cualquier prueba de componentes o E2E requerirá una nueva decisión.

---

### `DEC-019` — Instalador NSIS sin Firma, Implementado
- **Fecha:** 2026-11-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO` (v0.9.0)
- **Contexto:** El propietario distribuirá la aplicación de forma personal y a un círculo reducido de amigos, sin fines de lucro y sin presupuesto para firma de código.
- **Decisión:** Usar **NSIS** con asistente en español, instalación por usuario, sin firma digital. El instalador se genera con `bundle.active: true`, `targets: ["nsis"]`, `productName: "KumbiaTag"` y `mainBinaryName: "kumbia-tag"`. La auto-detección de hardware/perfil dentro del instalador no se implementó: la app elige el perfil Laptop/Monitor en runtime.
- **Consecuencias:** El instalador de v0.9.0 queda en `src-tauri/target/release/bundle/nsis/KumbiaTag_0.9.0_x64-setup.exe` (3.84 MiB). Windows SmartScreen mostrará la advertencia de «editor desconocido»; se documenta en `despliegue.md`. La auto-detección de hardware en el instalador queda como evolución futura.

---

### `DEC-020` — Letras y Timestamps Creados en la App; Sin Dependencia de LRC Externos
- **Fecha:** 2026-11-22 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La fonoteca está formada por música poco conocida o inédita. No existe un corpus externo fiable de `.lrc`; el propietario construye la letra y los timestamps manualmente mientras escucha, usando los modos Calibrar y Grabación al Vuelo.
- **Decisión:** La fuente de verdad de letras y timestamps es la que se crea dentro de KumbiaTag y se guarda en los metadatos del audio (`USLT`/`SYLT`, `LYRICS`, `©lyr`). LRCLIB es una ayuda opcional, no un requisito. Las estrofas se pueden marcar con una línea en blanco; si no existen, se agrupan por pausas.
- **Consecuencias:** La agrupación de estrofas se calibra con las letras del propietario, no con LRC externos. Se registran `RIE-004` y `PEND-005`. El diseño del visualizador debe tolerar marcas manuales, letras parcialmente sincronizadas e instrumentales.

---

### `DEC-021` - Escenario Lírico Plano sin Aurora ni Paletas
- **Fecha:** 2026-11-22 · **Estado:** `OBSOLETA · SUSTITUIDA POR DEC-022`
- **Contexto:** El visualizador por estrofas prioriza lectura estable y movimiento de renglón a renglón. El fondo Aurora, sus cuatro paletas y el micro-espectro competían con la letra y añadían controles que ya no aportaban a la lectura.
- **Decisión:** El escenario lírico usa un fondo plano único (`#F7F8F7` claro / `#050505` oscuro) en reproducción, calibración y grabación. Se elimina `KaraokeAuroraBackground.tsx`, el estado `karaokeGradient*` de `useSettingsStore`, el bloque «Fondo Aurora del Escenario» del panel de herramientas y los keyframes `aurora-*`.
- **Consecuencias:** Se revirtió tras la revisión del propietario: el escenario plano no le representaba. Ver `DEC-022`.

---

### `DEC-022` - Estrofa Fija sobre el Lenguaje Visual de main; sin Rombo
- **Fecha:** 2026-11-22 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La primera versión de la Estrofa Fija (fondo plano, peso 500, alineación izquierda, rombo) fue rechazada por el propietario: prefiere el escenario inmersivo de `main`. Sin embargo, conserva la separación por estrofas, la cabecera con tiempo y el realce del verso que se canta.
- **Decisión:** El modo normal mantiene el fondo Aurora, las 4 paletas, el micro-espectro, el texto centrado y el realce por distancia de `main`. Sobre esa base se añaden las estrofas con cabecera `Estrofa N / total` + `MM:SS`. El rombo se elimina: el verso activo se distingue por color esmeralda, `font-black`, tamaño mayor y resplandor. El pasaje instrumental conserva la barra, la cuenta de 3 s y la nota flotante, ahora en una cápsula esmeralda central.
- **Consecuencias:** Se restauran `KaraokeAuroraBackground.tsx`, el estado `karaokeGradient*` y los keyframes `aurora-*`. `ActiveMarker.tsx` se elimina. La agrupación y las pruebas de `stanzaUtils` se conservan intactas. El movimiento vertical de 420 ms no cambia.

---

### `DEC-023` - Nota Instrumental Derivada, sin Marcas en el LRC
- **Fecha:** 2026-11-23 · **Estado:** `OBSOLETA · SUSTITUIDA POR DEC-036`
- **Contexto:** Hay letras que terminan mucho antes del final del tema y pasajes instrumentales largos entre versos. La última frase quedaba congelada y el video parecía detenido.
- **Decisión:** La nota se deriva en memoria: un hueco existe cuando la distancia entre dos inicios de verso supera `max(8 s, 2.5 × mediana)`, y hay cola cuando `duración − inicio del último verso` supera ese umbral. La nota ocupa el slot activo 3,5 s después del inicio de la última línea, para no ocultar la frase final; luego esta pasa al slot anterior, atenuada. No se escriben marcas en el LRC ni en los tags, y `parseLrc` no cambia.
- **Consecuencias:** `instrumentalGap.ts` concentra la lógica pura y sus pruebas; `KaraokeNote.tsx` anima un solo elemento por rAF. Sin BPM válido, el latido usa 4 s y amplitud 0.04.

---

### `DEC-024` - Retrato de Artista Local en AppData, fuera del Audio
- **Fecha:** 2026-11-25 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La cabecera del Explorador mostraba la portada del primer disco como identidad del artista. No representa al intérprete y obliga a leer una carátula completa solo para el avatar.
- **Decisión:** El retrato se guarda como WebP de hasta 512 px en `%APPDATA%/com.kumbiatag.app/artists/{slug}-{hash}.webp`. Se asigna desde la cabecera con un selector de archivo y se elimina con `×`. Si no existe, se usa la portada del primer disco como respaldo. No se escribe en los tags ni se modifica el audio.
- **Consecuencias:** Nuevos comandos `read_artist_portrait`, `save_artist_portrait` y `delete_artist_portrait`; servicio `artistPortrait.ts` con caché en memoria y componente `ArtistPortrait`. No afecta al rendimiento del listado: es una imagen por artista, no por pista.

---

### `DEC-025` - Miniaturas de Carátula JPEG Cacheadas por Hash
- **Fecha:** 2026-11-25 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El Explorador decodificaba carátulas a resolución completa (hasta 1500 px) para avatares de 36–100 px, disparando cientos de lecturas del disco USB y consumiendo memoria.
- **Decisión:** El backend genera una miniatura **JPEG de hasta 256 px** por cada carátula, cacheada en `%APPDATA%/com.kumbiatag.app/covers/{hash}.jpg` con la clave derivada del hash FNV-1a de los bytes originales. El formato es JPEG (no WebP) por compatibilidad universal y porque el codificador WebP de `image` solo admite lossless. La carátula completa sigue disponible para el reproductor y el inspector.
- **Consecuencias:** Comando `read_track_cover_thumbnail`, módulo `infrastructure/cover_thumb.rs` y cachés en memoria con presupuesto de bytes (24 MB para carátulas completas y 8 MB para miniaturas) en `coverCache.ts`. Varias pistas que comparten carátula comparten una única miniatura.

---

### `DEC-026` - Fondo Aurora Vivaz y Reactivo al Audio
- **Fecha:** 2026-11-25 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El gradiente Aurora era demasiado tenue y estático; el escenario se percibía plano y la música solo tenía reflejo visual en el micro-espectro.
- **Decisión:** Sustituir los orbes suaves por una malla de **tres orbes saturados + un hueco central**, con un scrim radial que protege la legibilidad. Añadir dos paletas (**Cítrico Neón** y **Caramelo Neón**) y una reacción al espectro (graves y medios) escrita por rAF sobre variables CSS (`--aurora-pulse`, `--aurora-energy`), sin re-renderizar React. Respeta `prefers-reduced-motion` y el interruptor de pausa.
- **Consecuencias:** `auroraEnergy.ts` (puro, con pruebas) y `KaraokeAuroraBackground.tsx`. El fondo escala 1.00–1.07 y su opacidad 0.86–1.00 según el audio; el texto se mantiene legible por el hueco y el scrim centrales. En modo claro los orbes usan tonos 300/400 y una viñeta oscura tenue para evitar el aspecto lavado.

---

### `DEC-027` - Color del Verso Activo Configurable
- **Fecha:** 2026-11-25 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El color del verso activo estaba fijado en esmeralda. El propietario pidió poder cambiarlo con un botón, igual que ya se cambia la paleta del fondo.
- **Decisión:** Se añaden 6 colores de letra (Esmeralda, Tinta, Ámbar, Cielo, Rosa y Violeta) persistidos en `localStorage`. El color se aplica al verso activo y a su resplandor (`drop-shadow`), manteniendo intacta la jerarquía de grises de los versos inactivos. Se puede ciclar con un botón flotante en el escenario o elegir desde el panel de herramientas.
- **Consecuencias:** `lyricColors.ts`, `karaokeLyricColor` en `useSettingsStore`, prop `lyricColor` en `LyricRow`, `StanzaView` y `StanzaLyricsView`, además del selector en `PlayerView`. El resplandor usa el color elegido en lugar del esmeralda fijo.

---

### `DEC-028` - Escritura de Etiquetas sin Respaldo Automático y Aislamiento por Archivo
- **Fecha:** 2026-11-27 · **Estado:** `CONFIRMADA · IMPLEMENTADO` · **Resuelve:** PEND-014 (auditoría de perfil)
- **Contexto:** La auditoría observó que no existía una política escrita sobre respaldos y atomicidad al escribir etiquetas. La aplicación ya escribe in-place con `id3`, `metaflac`, `mp4ameta` y el adaptador WMA propio, pero el documento de seguridad hablaba de "escritura atómica" sin precisar su alcance.
- **Decisión:** Se mantiene la escritura **in-place** sin archivos `.bak` automáticos. La garantía es de **aislamiento por archivo**: cada pista se valida, se escribe y se reporta de forma independiente; un fallo en una pista no revierte ni corrompe las anteriores ni detiene el lote. No existe una transacción de sistema de archivos que abarque varias pistas. Antes de guardar se valida la ruta y la extensión, se ordena el lote por carpeta para reducir *head thrashing* y se retira el atributo de solo lectura en Windows. El usuario conserva la responsabilidad de respaldar su fonoteca antes de operaciones masivas.
- **Consecuencias:** `seguridad-y-datos.md` pasa a distinguir "aislamiento por archivo" de "transacción atómica multiarchivo". La copia previa automática se descarta por costo de almacenamiento y de E/S en colecciones de varios terabytes. Cualquier cambio futuro a escritura con *copy-on-write* o papelera requiere una nueva `DEC` y actualizar ese documento.

---

### `DEC-029` - Matriz de Formatos sin Extensiones Huérfanas
- **Fecha:** 2026-11-27 · **Estado:** `CONFIRMADA · IMPLEMENTADO` · **Resuelve:** PEND-013 (auditoría de perfil)
- **Contexto:** La auditoría marcaba WAV, OGG y OPUS como "aceptados sin adaptador". La verificación contra el código mostró que WAV/WAVE y AIFF/AIF comparten el adaptador ID3, y que OGG/OPUS ya se habían retirado del escaneo y de la allowlist en `DEC-014`.
- **Decisión:** La matriz de `formatos-soportados.md` es la fuente única. **Ninguna extensión se acepta sin un `TagRepository` registrado**, salvo que se declare explícitamente como solo lectura y se documente. Añadir un formato exige adaptador, registro, allowlist en `security.rs`, verificación con archivos reales, pruebas y actualización de la matriz.
- **Consecuencias:** Se corrigen las referencias obsoletas de la auditoría. El escaneo y los comandos IPC comparten `is_valid_audio_extension()`; OGG/OPUS no reaparecen sin una nueva decisión.

---

### `DEC-030` - Decisiones Visuales Transversales Documentadas por Pantalla
- **Fecha:** 2026-11-27 · **Estado:** `CONFIRMADA · IMPLEMENTADO` · **Resuelve:** PEND-005 (auditoría de perfil)
- **Contexto:** La auditoría detectó que algunas decisiones visuales aprobadas vivían dispersas entre secciones y otras no estaban descritas (por ejemplo, el chip contador de selección). Eso dificultaba comprobar si una pantalla respetaba el lenguaje visual acordado.
- **Decisión:** `pantallas.md` incorpora una sección de **decisiones visuales transversales** que fija, con su ubicación exacta, las cinco reglas aprobadas: carátula compacta/expandida del Inspector (80×80 / 192×192 px), chip ámbar de selección activa en la barra, miniatura de 40×40 px en la consola inferior, avatares de 48 px con retrato → portada → iniciales y cursor activo amarillo de 3 px. Las secciones por pantalla siguen siendo la descripción funcional; esta sección es el contrato visual que deben cumplir.
- **Consecuencias:** Cambiar cualquiera de esas reglas exige actualizar `pantallas.md` y, si afecta tokens, `sistema-visual.md`. La tabla de la auditoría de perfil queda cerrada.

---

### `DEC-031` - Verificación de Enlaces y Archivos Citados
- **Fecha:** 2026-11-27 · **Estado:** `CONFIRMADA · IMPLEMENTADO` · **Resuelve:** PEND-016 (auditoría de perfil)
- **Contexto:** La auditoría citaba archivos ausentes (`karaoke.md`, `catalogo-skills.md`, planes de optimización y `README.md`). La verificación mostró que `catalogo-skills.md` y `README.md` existen, el contenido de karaoke vive en `pantallas.md` y las bitácoras de optimización se migraron a `registro-mediciones/`. Quedaba una referencia histórica a `2026-10-laptop-post-optimizacion.md`.
- **Decisión:** Todo enlace relativo de `docs/` debe resolver a un archivo existente y toda cita de un documento debe apuntar a su ubicación vigente. Los documentos históricos se corrigen con una nota de migración, no se dejan como enlaces rotos. La comprobación de enlaces se ejecuta antes de publicar cambios documentales.
- **Consecuencias:** Se corrige la cita del changelog y se mantiene el verificador de enlaces como parte de la revisión previa. No se crea `karaoke.md`: su contenido canónico permanece en `pantallas.md`.

---

### `DEC-032` - El Retrato del Artista no Sustituye la Portada de un Álbum
- **Fecha:** 2026-11-27 · **Estado:** `CONFIRMADA · DESCARTADA LA ALTERNATIVA`
- **Contexto:** Se propuso usar la foto del artista como respaldo visual en las tarjetas de álbumes sin carátula. El propietario descartó la idea por completo.
- **Decisión:** La foto del artista se usa solo en la cabecera del artista, en los avatares del directorio lateral y en la tarjeta **Toda la discografía**. Un álbum sin carátula muestra el marcador genérico de vinilo; nunca la foto del artista. `CoverArtImage` no incorpora ese respaldo.
- **Consecuencias:** Se elimina la propuesta del roadmap de mejoras del Explorador y no debe reintroducirse sin una nueva decisión del propietario.

---

### `DEC-033` - Filtros Facetados por Género, Década y Sello
- **Fecha:** 2026-11-27 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El Explorador solo permitía un filtro secundario de género. Con 6.800+ pistas, acotar por época o sello exigía cambiar la agrupación principal y perder el contexto.
- **Decisión:** Se añaden tres facetas independientes y combinables (género, década y sello) con **conteos contextuales**: el número de cada opción se calcula sobre las pistas que ya cumplen las otras dos facetas. La lógica vive en `facets.ts` (pura y probada), el estado en `explorerSession` y la UI en el panel izquierdo con un botón **Limpiar** global. Una pista sin año o sin sello no entra en esa faceta, pero sigue visible con las facetas en `Todos`.
- **Consecuencias:** La agrupación principal (`Navegar por`) se aplica después del filtrado. Cambiar de agrupación limpia las facetas para evitar combinaciones confusas. Ver `backlog-producto.md` #3.

---

### `DEC-034` - Motor de Letras Nativo en Dos Fases
- **Fecha:** 2026-11-27 · **Estado:** `CONFIRMADA · FASE 1 IMPLEMENTADA`
- **Contexto:** `TD-001` documentó la sobrecarga del visor original. El visor actual ya eliminó el bucle por fotograma y conserva el render DOM/CSS, por lo que portar todo a canvas/WebGL sin medir sería un riesgo visual alto.
- **Decisión:** Se implementa primero la **fase 1**: parser LRC en Rust (`domain/lyrics.rs`) y comando `parse_lyrics`, usados en la carga de letras, la búsqueda online y el guardado sincronizado, con respaldo automático a `parseLrc` si el IPC no está disponible. **El render sigue siendo DOM + CSS**, de modo que el aspecto y las animaciones no cambian. La fase 2 (canvas/WebGL o WASM de render) queda diferida y solo se hará si el escenario `E17` no cumple los umbrales después de probar las reducciones baratas del fondo Aurora.
- **Consecuencias:** El parser nativo y el de TypeScript deben mantener la misma semántica; las 7 pruebas Rust cubren timestamps, metadatos, múltiples marcas, horas, letra plana y líneas sin tiempo. Cualquier cambio de parsing debe actualizar ambos lados. Ver `backlog-producto.md` #5.

---

### `DEC-035` - Fase 2 del Motor de Letras No Justificada (EQ-D01 y EQ-L01)
- **Fecha:** 2026-11-27 · **Estado:** `CONFIRMADA · MEDIDA`
- **Contexto:** La fase 2 del motor de letras (render canvas/WebGL) se dejó condicionada a una medición. Se ejecutó `E17` en EQ-D01 (nivel C) y, para cerrar el límite de esa conclusión, se replicó en EQ-L01 (laptop, nivel B) durante 3 minutos con la pista «Recuerdos» de Grupo Celeste, perfil `full` y build release con telemetría.
- **Evidencia:** `RN-D-0002` registra **240 FPS**, **p95 4,2 ms**, **0 tareas largas** y heap JS de 62,9 MB (techo del monitor de 240 Hz). `RN-L-0004` registra **60 FPS enchufada / 59 FPS a batería**, **p95 17,1 / 17,3 ms** y **0 tareas largas** en la laptop con Radeon 610M, saturado el refresco de 60 Hz. `E3` también quedó en 240 FPS / 4,3 ms en EQ-D01; en EQ-L01 quedó en 45 FPS enchufada / 28 FPS a batería, pero el análisis A/B mostró que no es un coste de efectos visuales.
- **Decisión:** **No implementar la fase 2 canvas/WebGL.** Se conserva el render DOM/CSS y la fase 1 nativa de parsing. Añadir un motor de render nuevo no aportaría una mejora medible ni en el equipo de escritorio ni en la laptop, y elevaría el riesgo de regresión visual.
- **Consecuencias:** El ítem 5b del backlog queda como `[-]` (no justificado en EQ-D01 **ni en EQ-L01**). La conclusión cubre ahora los niveles B y C. Solo se reevaluaría si `E17` falla en un equipo **nivel A** (8 GB) real. El hallazgo de `E3` en la laptop (nivel `min` más lento que `full`) se trata aparte como defecto propio, no como motivo de fase 2.

---

### `DEC-036` - Anclas de Tiempo y Marcadores Manuales de Pasaje y Nota
- **Fecha:** 2026-11-27 · **Estado:** `CONFIRMADA · IMPLEMENTADO` · **Sustituye:** `DEC-023`
- **Contexto:** Las letras exportadas de Amazon Music usan líneas con timestamp y sin texto (`[00:21.95]`) como anclas de tiempo o delimitadores de frase. `parseLrc` las convertía en `♪`, y `groupStanzas` las trataba como pasajes instrumentales: una canción podía pasar de sus estrofas reales a 85 bloques falsos. Además, la nota flotante se derivaba de la mediana de los huecos, sin control del propietario.
- **Decisión:** Se distinguen cuatro tipos de línea: `lyric` (texto cantado), `anchor` (timestamp sin texto; no se renderiza), `instrumental` (`♪`, pasaje explícito) y `note` (`♫`, nota explícita). El editor de timestamps incorpora dos botones para insertar `♪` o `♫` en el tiempo actual. La nota manual empieza en su timestamp y dura hasta la siguiente línea con tiempo, o hasta el final si no hay otra. **Se elimina la nota automática por mediana y huecos**; `instrumentalGap.ts` se sustituye por `noteAnimation.ts`, que solo conserva la animación de entrada y latido.
- **Consecuencias:** `parseLrc` y el parser nativo de Rust comparten la misma semántica; `groupStanzas` ignora anclas y notas para el tope de 6 versos; `StanzaView` renderiza `KaraokeNote` desde la línea `♫`; el LRC guarda `[mm:ss.xx] ♪`, `[mm:ss.xx] ♫` y `[mm:ss.xx]` para las anclas. Las letras antiguas que dependían de la nota automática ya no la muestran hasta que el propietario la inserte. PEND-005 puede calibrarse después con datos limpios.

---

### `DEC-037` - Separación de Metadatos Multivalor por Punto y Coma
- **Fecha:** 2026-11-28 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El propietario separa varios valores dentro de un mismo campo con `;` (por ejemplo `Cumbia; Chicha`, `Carlos; Juan`, `Infopesa; Sono Radio`). El Explorador trataba el texto completo como un único valor: una pista con dos géneros contaba como “Cumbia; Chicha” y no aparecía al filtrar por “Chicha”, y los cantantes múltiples no se separaban en el listado.
- **Decisión:** `splitMultiValue` divide por `;` o `；`, recorta espacios, descarta vacíos y elimina duplicados dentro del mismo campo sin distinguir mayúsculas. Se aplica a las facetas de género y sello, a las agrupaciones de cantantes, grupos, géneros y sellos, al grupo secundario de las producciones, a los perfiles de artistas similares y a las estadísticas de reproducción. Las tablas muestran los valores unidos con `·`; el Inspector conserva el texto original con `;` para editarlo. Álbum y año siguen siendo valores únicos.
- **Consecuencias:** Una pista con varios valores aparece en cada grupo y cuenta en cada faceta; los totales por grupo pueden superar el número de pistas. La deduplicación por campo evita que una misma pista se cuente dos veces por un valor repetido. Un `;` literal dentro de un nombre no se puede representar con esta convención. Los compositores se muestran separados en las tablas, pero no se añadió un criterio “Navegar por compositor”.

---

### `DEC-038` - Calibración de `groupStanzas` con Letras Reales
- **Fecha:** 2026-11-28 · **Estado:** `CONFIRMADA · IMPLEMENTADO` · **Resuelve:** PEND-005
- **Contexto:** Los umbrales originales (`1.8 × mediana`, mínimo 2.5 s, tope 6) se eligieron con datos sintéticos. Con letras reales, pausas musicales de 4–5 s partían estrofas y el corte de grupos largos podía aislar una sola línea. Además, el split usaba el índice absoluto de la línea en lugar de su posición dentro del grupo.
- **Decisión:** Una pausa abre estrofa cuando supera `max(2.5 × mediana, 5 s)`. El tope sigue en 6 líneas. Al partir un grupo largo se elige el mayor hueco que deje al menos dos versos a cada lado; si no hay, se parte por la mitad. `groupStanzas` acepta opciones (`maxStanzaLines`, `gapMultiplier`, `minGapSeconds`) para pruebas y calibraciones futuras; los valores por defecto son 6, 2.5 y 5.0.
- **Evidencia:** 8 letras sincronizadas de la biblioteca. Las estrofas de una sola línea bajaron de 17 a 8 y ninguna supera 6 líneas. «Recuerdos» de Grupo Celeste quedó con tamaños `[4, 3, 4, 3, 1, 4, 3, 4, 3]`; la única línea suelta es el intermedio «Y es el Grupo Celeste…».
- **Consecuencias:** Menos cortes falsos por respiración musical y ningún fragmento de una línea generado por el tope de 6. Los cortes explícitos (`isStanzaStart`) siguen teniendo prioridad. PEND-005 se cierra; la calibración se puede repetir con opciones si aparecen letras nuevas.

---

### `DEC-039` - Estadísticas de Biblioteca por Categoría
- **Fecha:** 2026-11-28 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La subpestaña Estadísticas solo mostraba el resumen del artista activo y sus canciones más escuchadas. El propietario quería ver también qué géneros, cantantes, grupos, años y sellos acumulan más reproducciones.
- **Decisión:** Se añade un panel de estadísticas de toda la biblioteca derivado de `trackStats`, sin almacenar agregados nuevos. Ofrece cinco dimensiones, métrica de **Reproducciones** o **Pistas únicas**, búsqueda y límite Top 10/20/50. Los valores separados por `;` se cuentan por separado. El icono de gráfico de la barra lateral derecha abre la subpestaña.
- **Consecuencias:** Los agregados respetan los filtros multivalor y se actualizan al reproducir pistas. Solo se consideran pistas de la biblioteca actual con al menos una reproducción; las pistas eliminadas dejan de aparecer en los agregados. No hay migración de datos porque `trackStats` ya existía.

---

### `DEC-040` - Explorador por Entidad y Afinidad Musical Genérica
- **Fecha:** 2026-11-28 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Las pestañas del Explorador asumían un artista/grupo. Con álbum, género, año o sello, “Voces Similares” no encontraba perfiles y las estadísticas contaban toda la biblioteca. El panel derecho se mantiene fuera de alcance por decisión del propietario.
- **Decisión:** Se introduce `ExplorerEntity` (`kind`, `key`, `tracks` filtrados, `allTracks` sin facetas). Las estadísticas se calculan sobre `tracks` y ocultan la dimensión equivalente al filtro. La pestaña “Afinidad Musical” compara entidades del mismo tipo con un servicio genérico; los candidatos salen de la biblioteca completa y el perfil objetivo usa `allTracks`, para que una faceta de género no colapse la distribución. Para álbumes se usa similitud coseno de la distribución de géneros, más cantantes/grupos, sello, época y BPM. Los factores ausentes se descartan y los pesos se renormalizan.
- **Consecuencias:** Las cuatro pestañas siguen presentes y cambian de etiqueta; las estadísticas y los totales quedan alineados con la entidad; la afinidad es útil en todos los filtros. El panel derecho no cambia. No se añade almacenamiento nuevo: todo se deriva de `trackStats` y de la biblioteca.

---

### `DEC-041` - Barrido Progresivo de la Letra como Estilo Alternativo
- **Fecha:** 2026-11-28 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El karaoke iluminaba la línea activa completa. El propietario pidió una alternativa donde la letra se pinte de izquierda a derecha al ritmo de la canción, sin abandonar el resaltado actual.
- **Decisión:** Se añade `karaokeLyricStyle` (`highlight` | `wipe`) a `useSettingsStore`, persistido en `localStorage` y con `highlight` por defecto. `KaraokeStage` calcula `lineEndTimes`; `getWipeProgress` calcula el avance hasta el fin resuelto (el fin por verso se detalla en `DEC-042`) y `getSegmentFill` reparte el progreso por palabra para que una línea partida en dos filas se pinte en orden de lectura. `LyricWipeText` superpone dos capas y recorta la pintada con `clip-path`, animando por `requestAnimationFrame` anclado al reloj de audio, sin re-render de React. El control está en los ajustes del Reproductor y en la barra flotante del escenario.
- **Consecuencias:** El efecto respeta pausa, seek y velocidad sin desincronizarse; con `prefers-reduced-motion` se pinta completo. El resaltado sigue siendo el predeterminado y ninguna letra guardada cambia. No hay timestamps por palabra: el barrido es lineal dentro de cada verso.

---

### `DEC-042` - Fin de Barrido por Verso con Anclas de Tiempo
- **Fecha:** 2026-11-28 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El barrido terminaba en el inicio de la siguiente línea. Con un pasaje instrumental largo, el borde seguía avanzando durante el silencio. El propietario pidió un fin opcional por verso y un fin automático cuando las líneas son consecutivas.
- **Decisión:** El fin se guarda como un **ancla de tiempo** (`[mm:ss.xx]` sin texto) inmediatamente después del verso, reutilizando el formato que ya parsean TypeScript y Rust. `getLineEndInfos` resuelve: ancla manual → su tiempo; sin ancla → siguiente línea − `LINE_END_MARGIN` (20 ms); último verso → duración de la pista; reserva → 10 s. El editor de karaoke incorpora un chip **Fin Auto / Fin MM:SS.cc**, captura del tiempo actual, entrada manual y limpieza con ×. El ancla asociada se etiqueta **Fin de la línea anterior**.
- **Consecuencias:** No hay cambios en Rust, en el IPC ni en el formato persistido; los LRC existentes con anclas ganan fines manuales sin migración. El fin manual manda sobre el automático y se acota entre el inicio y la siguiente línea. El resaltado de línea completa sigue rigiéndose por el inicio de la siguiente línea; el fin solo gobierna el barrido.

---

### `DEC-043` - Endurecimiento de Letras Remotas y Carátulas
- **Fecha:** 2026-11-28 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Una auditoría de seguridad de solo fuente identificó dos riesgos de integridad y agotamiento: la letra descargada de LRCLIB podía escribirse en la pista activa si el usuario cambiaba de canción durante la espera, y la decodificación de carátulas embebidas no tenía límites propios del proyecto.
- **Decisión:** La descarga de letras se liga al `path` de origen y se aborta al cambiar de pista (`AbortController`, timeout de 15 s); el cuerpo JSON se corta a 2 MB durante la lectura del stream, se exige `Content-Type` JSON y la letra se limita a 64 KB. Si ya hay letra local se pide confirmación. `saveSyncedLyrics` acepta un `targetPath` y revalida la pista antes y después del parseo. `cover_thumbnail_base64` impone 16 MB de entrada, 8192 px por lado y 128 MB de asignación con `image::Limits`, y el comando limita a 2 las decodificaciones concurrentes; los adaptadores rechazan la carátula antes de codificarla. El escaneo por lotes limpia `lyrics` y `cover_base64` antes de emitir el lote y de insertarlo en el índice. `read_audio_file` devuelve bytes crudos con `tauri::ipc::Response`. El guardado restaura el atributo de solo lectura y quitar la portada ya no borra `cover.jpg`/`folder.jpg`/`cover.png`/`folder.png` del directorio. `infrastructure/fs/allowlist.rs` registra las raíces canónicas y exige contención para lecturas de audio/carátulas, guardados, renombrados y análisis DSP. El protocolo `asset` arranca sin scope estático y se amplía solo a la carpeta cargada con `allow_directory`. El índice limita la carga a 256 MB, rechaza `relative_path` absolutos o con `..`, serializa los guardados con un mutex y usa un directorio temporal del usuario si falta `LOCALAPPDATA`. El análisis DSP limita la ventana a 180 s incluso en `full` y a 12 millones de frames, sanea `sample_rate`/canales, permite una sola tanda a la vez y usa un canal de progreso acotado. El portapapeles de etiquetas limita a 500 pistas y 64 MB de carátulas/letras al copiar, respaldar el destino y construir el pegado. La CSP añade `object-src`, `base-uri`, `frame-ancestors` y `form-action` en `'none'`; `connect-src` deja de permitir `asset:` y se elimina la hoja de Google Fonts de `index.html`.
- **Consecuencias:** La letra de una pista ya no puede terminar en otra por una carrera de red; las respuestas y carátulas desproporcionadas se rechazan antes de asignar memoria; el índice y el IPC de escaneo dejan de duplicar letras/carátulas; la reproducción de respaldo no amplifica el audio como arreglo JSON; los archivos de solo lectura conservan su atributo; quitar una portada no destruye arte de carpeta; la webview ya no puede leer ni escribir archivos fuera de las raíces de biblioteca cargadas; el análisis DSP no puede reservar memoria sin límite; y una copia/pegado masivo se rechaza antes de saturar la memoria o el IPC. No hay migración de datos ni cambios en el formato de letras. La allowlist recuerda hasta 8 raíces para no romper colas antiguas; si el usuario necesita una biblioteca nueva, se añade al cargarla.

---

### `DEC-044` - Estudio de Calibración de Letras Integrado
- **Fecha:** 2026-11-29 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La calibración estaba repartida entre `ExpandedTextModal` (solo texto) y los modos `edit` y `tap_record` incrustados en `KaraokeStage`, que compartían el reproductor principal y la cola. En una pantalla pequeña el espacio útil se reducía y el flujo obligaba a alternar entre escribir y marcar. El propietario pidió una sola superficie a pantalla completa para escribir, escuchar, marcar y ajustar, y avanzar a la siguiente pista sin salir.
- **Decisión:** El estudio integrado reemplaza la calibración incrustada. `LyricsCalibrationHost` monta `LyricsCalibrationWorkspace` mediante un portal `fixed inset-0` en `document.body`, sin desmontar la tabla ni el inspector, para que sus campos sin guardar sobrevivan. La sesión vive en `useLyricsCalibrationStore` y el estado de trabajo es `LyricLine[]`, no un `textarea`. El estudio usa su propio `HTMLAudioElement` (`useCalibrationAudio`): el reproductor principal se pausa al abrir y su pista, su cola y sus estadísticas no cambian. Los tiempos se estampan con el `transport.currentTime` exacto del motor, no con el `currentTime` reactivo que se usa solo para pintar. La cola se construye con la selección, las pistas visibles o, en su defecto, la biblioteca, y se navega con `loadCalibrationEntry`, que lee metadata y letra bajo demanda; nunca se cargan las letras de todas las pistas por adelantado. El guardado usa `saveLyricsForTrack`, independiente del reproductor, y avisa al editor con `CALIBRATION_SAVED_EVENT`. Los modos son `Texto`, `Sincronizar` y `Ajuste fino`; `Enter` solo marca en `Sincronizar` y solo si la línea no tenía tiempo.
- **Consecuencias:** La calibración deja de depender del estado del reproductor y desaparece la barra incrustada del karaoke (`isRecordingTapSync` deja de usarse); el escenario normal sigue igual. Escribir texto, marcar y ajustar ocurre en una sola lista de líneas con undo/redo. La ventana independiente y la segunda pantalla (`WebviewWindow`, comando Rust, capabilities y eventos entre ventanas) quedaron planificadas para la Fase 2 en esta decisión y **se implementaron después en `DEC-051`**; el workspace y el store se mantienen presentacionales para recibir un transporte externo. No hay migración de datos ni cambios en el formato LRC.

### `DEC-045` - Inicio y Final Independientes en la Calibración
- **Fecha:** 2026-11-30 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El estudio tenía un solo tiempo por línea y el botón grande no avanzaba; los botones de pasaje/nota insertaban por orden cronológico y podían mover la línea; no existía un borrado global de marcas. El propietario pidió marcar inicio y final de cada línea por separado, avanzar solo entre líneas, insertar marcadores debajo de la fila activa y poder reiniciar todas las marcas con confirmación.
- **Decisión:** `LyricLine` incorpora `endTime` opcional. El estudio muestra dos chips editables (`In`/`Fin`) por fila. Los botones grandes **Marcar inicio** y **Marcar final** usan el reloj vivo, guardan el extremo correspondiente y avanzan a la siguiente línea; **Marcar final** exige un inicio. Los botones pequeños `Inicio`/`Final` de la fila permiten completar ambos extremos sin cambiar de selección. El botón **Borrar timestamps** pide confirmación y limpia todos los inicios/finales del borrador, conservando el texto; el guardado sigue siendo explícito. Los marcadores `♪`/`♫` se insertan en `index + 1`, sin reordenar ni reemplazar contenido.
- **Consecuencias:** El LRC sigue siendo compatible: `formatLinesToLrc` escribe el final como un ancla `[mm:ss.cc]` después de su línea y `loadCalibrationLines` la pliega de nuevo en `endTime`. Los anclajes existentes se conservan y el karaoke normal los sigue leyendo. El borrado global exige guardar para persistirse. Un final sin inicio se serializa como texto + ancla y se recupera al cargar (`DEC-052`). Las pruebas cubren el plegado/serialización, el borrado y la inserción de marcadores; el bloque queda en 31 archivos y 247 casos de frontend.

### `DEC-046` - Flujo «Solo Finales» y Cierre de Huecos
- **Fecha:** 2026-12-02 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El propietario prefiere marcar únicamente el final de cada verso: anticipar el inicio le obligaba a una prueba de reflejos y solía llegar tarde. Al marcar inicios y finales por separado quedaban huecos de décimas entre el final de una línea y el inicio de la siguiente, y el karaoke se congelaba porque ningún verso estaba activo en ese tramo.
- **Decisión:** **Marcar final** deja de exigir un inicio, tanto en el botón grande como en el botón pequeño de la fila. Se añade `planCloseGaps` como función pura y el botón **Cerrar huecos** con vista previa: **el inicio de la primera línea no se calcula**, debe marcarse a mano y el botón avisa si falta; cada línea siguiente sin inicio recibe `final anterior + 20 ms`; un hueco de hasta 1 s entre un final y un inicio ya existente se cierra estirando el final hasta `inicio − 20 ms`; los huecos mayores se dejan intactos y se listan. El plan nunca se aplica solo: el diálogo muestra los inicios generados, los finales estirados y las líneas que seguirían sin inicio. El bloqueo de guardado por finales huérfanos se retiró después en `DEC-052`: ahora se guardan como trabajo en progreso.
- **Consecuencias:** Marcar una canción cuesta la mitad de pulsaciones y el karaoke queda continuo por construcción. Los inicios marcados a mano se conservan; para una pausa o un pasaje intencional se deja un hueco grande, se inserta un marcador `♪`/`♫` o se marca el inicio de la línea posterior antes de cerrar. El orden de la lista manda: cada línea solo puede derivar su inicio del final de la línea inmediatamente anterior. No hay migración ni cambio de formato LRC; los finales siguen siendo anclas. Las pruebas de `calibrationUtils` cubren la derivación, el estiramiento, los huecos grandes, la primera línea manual y los finales no resolubles (30 archivos y 227 casos de frontend).

### `DEC-047` - Espacios de Estrofa y Barrido sin Recortes
- **Fecha:** 2026-12-02 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El parser resumía los renglones vacíos en `isStanzaStart`, así que el estudio no mostraba el espacio donde el usuario quería insertar un pasaje `♪` o una nota `♫`. Además, el barrido por palabra recortaba con `clip-path: inset(0 … 0 0)` al border box del `span`, y las descendentes de `g`, `p`, `q` quedaban parcialmente sin colorear.
- **Decisión:** `loadCalibrationLines` reconstruye cada separación de estrofa como una fila `Espacio` vacía y sin tiempos; `Insertar pasaje`/`Insertar nota` convierten esa fila en el marcador en vez de añadir otra. Los espacios sin tiempos se excluyen de la cadena de `planCloseGaps` y se serializan como líneas en blanco. El recorte del barrido usa `inset(-0.25em … -0.25em 0)`, con aire vertical suficiente para descendentes y acentos.
- **Consecuencias:** El estudio conserva la estructura de estrofas y ofrece un punto visible para pasajes y notas; el karaoke no cambia porque sigue resumiendo los renglones vacíos en `isStanzaStart`. El texto pintado ya no pierde las colas de `g`, `p` o `q`. No hay migración ni cambio de formato; los espacios se guardan igual que un renglón en blanco. Las pruebas de `loadCalibrationLines` y `insertMarkerAfter` cubren la reconstrucción y la conversión del espacio (30 archivos y 227 casos de frontend).

### `DEC-048` - Editor de LETRA en Vivo y Redistribución a TIMESTAMPS
- **Fecha:** 2026-12-02 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El estudio concentraba la lista de versos y timestamps en la columna izquierda; el usuario quería un espacio grande para escribir o corregir la letra mientras escucha, sin cargar toda la letra antes de empezar, y sin perder los timestamps ya asignados. También pedía mover la cola debajo de ese editor, llevar la lista de timestamps a la derecha bajo el verso activo y marcar con lima los títulos y la fila que se está sincronizando.
- **Decisión:** `LyricLine[]` sigue siendo la única fuente de verdad. La columna izquierda aloja `LyricsTextEditor` (textarea controlado) y debajo `CalibrationQueue`; la derecha aloja transporte, verso activo y `CalibrationTimestampsPanel`. `mergeLyricsText` reconcilia el texto completo con las líneas existentes: conserva metadatos por índice cuando el número de líneas no cambia, usa caminos rápidos para añadir/quitar al final y, si se inserta una línea en medio, empareja las líneas iguales con LCS y conserva los metadatos de los bloques reemplazados. `updateLyricsText` actualiza el borrador sin empujar historia por pulsación; `beginTextEdit`/`commitTextEdit` agrupan el undo. El cursor del editor fija la línea activa, que se resalta en lima y recibe `F2`/botones grandes. `calibrationStyles.ts` centraliza el lima de títulos (`lime-700`/`lime-300`), la fila activa (borde, fondo y barra izquierda de 3 px) y la pista activa de la cola.
- **Consecuencias:** Escribir una línea nueva la añade al instante a TIMESTAMPS; editar una línea existente no pierde sus tiempos; insertar en medio no desplaza los timestamps de las líneas que ya existían. No hay dos borradores ni líneas duplicadas. Para letras muy extensas, el LCS se limita a 1 000 000 de comparaciones y cae al emparejamiento por índice. La cola conserva todas sus funciones en la izquierda y la lista de timestamps queda visible bajo el verso activo. Las pruebas añaden `lyricsDraft` y la actualización de la letra en el store (31 archivos y 240 casos de frontend).

### `DEC-049` - Metadatos Navegables desde la Consola Inferior
- **Fecha:** 2026-12-06 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La consola MusicBee mostraba título, grupo, cantante, álbum, género, BPM y Camelot como texto pasivo. El propietario quería ver también la energía del archivo, identificar cada dato con un icono y poder pulsarlo para abrir el Explorador agrupado por ese metadato y localizar la discografía o las producciones correspondientes.
- **Decisión:** `GroupByField` se mueve al tipo compartido `types/explorer.ts` y se amplía con `bpm`, `key` y `energy`. `getTrackGroupValues` agrupa BPM con un decimal (`toFixed(1)`), Camelot por `initial_key` y energía por `energy_level` (1–10). `useNavigationStore` incorpora `explorerTarget` y `openExplorerGroupedBy(field, value)`: el Explorador aplica el destino al montarse o al recibirlo ya abierto, limpia las facetas, selecciona el valor y abre la pestaña de contenido. La consola inferior añade el nivel de energía con `Zap` y convierte Grupo, Cantante, Álbum, Género, BPM, Camelot y Energía en botones con iconos `Users`, `Mic2`, `Disc`, `Music2`, `Activity`, `KeyRound` y `Zap`. El título del tema queda como texto no interactivo y sin icono. Si un campo trae varios valores separados por `;`, el clic navega al primero, que es una de las claves reales del Explorador.
- **Consecuencias:** Un clic en cualquier metadato lleva al Explorador con el grupo exacto de la pista que suena, sin perder la funcionalidad de la consola. El selector **Navegar Por** del Explorador también ofrece BPM, Camelot y Energía. Los campos ausentes no muestran botón. La energía se muestra como `Energía N` y no aparece si el archivo no tiene un nivel válido. Las pruebas de `grouping` cubren las tres nuevas agrupaciones (31 archivos y 242 casos de frontend).

### `DEC-050` - Cierre de Alcance: Descartes de Rendimiento y Audio
- **Fecha:** 2026-12-06 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El propietario revisó los pendientes abiertos y consideró que la aplicación ya cubre su uso diario. Decidió descartar por completo las mediciones y validaciones de rendimiento que seguían abiertas (equipo Nivel A real, validación formal de `P-L-03`, aclaración `P-L-04` y el defecto `P-L-05` del perfil `min` en la laptop) y las dos recomendaciones de audio del backlog (reverb de sala y control de pitch/velocidad fina). La red neuronal de audio del backlog #6 se mantiene como investigación pendiente; el instalador NSIS sigue diferido hasta el cierre de la app.
- **Decisión:** No se invertirá más trabajo en las mediciones de rendimiento descartadas ni en reverb/pitch. Los ítems se marcan `[-]`/cerrados en `backlog-producto.md`, `roadmap.md` y la bitácora de laptops, conservando las corridas y resultados como evidencia histórica inmutable. El comportamiento en equipos de gama baja y el perfil `min` quedan aceptados como limitación conocida, no como deuda a resolver. La red neuronal permanece como experimento offline opcional y no bloquea la entrega. El instalador NSIS sigue siendo el siguiente hito de distribución cuando el propietario cierre la versión.
- **Consecuencias:** El alcance funcional queda cerrado salvo el cierre de versión, el instalador y la investigación opcional de red neuronal. No hay cambios de código ni migración de datos. La app mantiene su rendimiento medido en EQ-L01/EQ-D01; no se promete un piso de rendimiento en equipos Nivel A no medidos. Los documentos de producto dejan de presentar reverb, pitch y las validaciones de rendimiento como pendientes activos.

### `DEC-051` - Ventana Independiente de Calibración y Segunda Pantalla
- **Fecha:** 2026-12-06 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La Fase 1 del estudio vivía solo integrada en la ventana principal. El propietario tiene dos pantallas y quiere escribir y sincronizar la letra en una ventana propia, preferiblemente maximizada en la segunda pantalla, sin duplicar la sesión ni el audio.
- **Decisión:** `commands/window.rs` define `CalibrationSessionPayload` (pista, cola compacta, índice, borrador, modo, verso activo y playback) y guarda la sesión en un `Mutex` en memoria. `open_lyrics_calibration_window` es **asíncrono** para no bloquear el hilo principal mientras crea la webview; crea una `WebviewWindow` etiquetada `lyrics-calibration` con URL `index.html?calibration=1`, 1280×900, mínimo 960×640; si el destino es `second`, elige el primer monitor distinto del principal y la maximiza allí, si no la centra. Si la ventana ya existe, la enfoca y le emite la nueva sesión. `focus_lyrics_calibration_window` evita abrir una segunda sesión integrada. `src/main.tsx` detecta el parámetro y monta `LyricsCalibrationWindow`, que reutiliza `LyricsCalibrationWorkspace` y `useCalibrationAudio`. La vista integrada transfiere el tiempo vivo y la velocidad, se cierra y pausa su audio. La ventana guarda con `saveLyricsForTrack` y emite `lyrics-calibration-saved` a la principal; al cerrarse emite `lyrics-calibration-closed` y la principal recupera el foco. `default.json` incluye `lyrics-calibration`, `core:window:allow-close`, `core:window:allow-destroy` y `core:window:allow-set-focus`.
- **Consecuencias:** Hay una sola sesión activa; la ventana se abre en pausa en el mismo tiempo, velocidad y verso, y la principal no duplica el audio. Si la ventana ya existe, se enfoca/actualiza en lugar de crear otra. La sesión no se guarda en disco: si se cierra la aplicación, el borrador en memoria se pierde (la persistencia queda para una fase posterior). La prueba física de dos pantallas la validó el propietario el **2026-12-06**, incluida la desconexión del monitor con la ventana abierta (la ventana vuelve a la pantalla restante, la música sigue y no se pierden cambios) y el **cambio de pista en la ventana** con audio propio. El borrador se mantiene **solo en memoria** por decisión del propietario (2026-12-06, `TD-007`): cerrar sin guardar lo pierde. Las pruebas Rust cubren la serialización camelCase del payload y el bloque queda en **34 casos**; el frontend se mantiene en **32 archivos / 251 casos**.

### `DEC-052` - Guardado en Progreso y Marcadores sin Tiempo
- **Fecha:** 2026-12-06 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El propietario guardaba una letra a medio sincronizar con 58 finales ya marcados y sin sus inicios. El guardado se bloqueaba con «Hay 58 líneas con final pero sin inicio», aunque era un trabajo válido en progreso. Además, al insertar notas o pasajes mientras organizaba la estructura con el reproductor pausado, se les asignaba automáticamente el segundo actual del transporte, ensuciando la sincronización antes de empezarla.
- **Decisión:** Se retira el bloqueo de guardado por finales sin inicio en `LyricsCalibrationHost` y `LyricsCalibrationWindow`. `formatLinesToLrc` serializa una línea sin inicio pero con final como su texto seguido de un ancla `[mm:ss.cc]`; `loadCalibrationLines` pliega esa ancla en `endTime` aunque la línea no tenga inicio, una sola vez. `insertMarkerAfter` crea `♪`/`♫` con `time: -1`: si la fila no tiene texto, la convierte **en el mismo renglón** (conservando un final ya marcado) para no añadir una línea extra ni cortar el flujo; si tiene texto o es un ancla, inserta el marcador debajo. `Cerrar huecos` conserva su regla de primera línea manual porque es una operación de derivación, no de guardado.
- **Consecuencias:** Se puede guardar en cualquier momento con inicios, finales, combinaciones o líneas sin tiempo. Los finales sin inicio sobreviven al cierre y se recuperan en el editor. Las notas y pasajes sin tiempo se guardan como texto y se conservan; el karaoke solo los muestra cuando tienen tiempos. Una eventual finalización/exportación puede añadir sus propias validaciones sin volver a bloquear el guardado normal. Las pruebas cubren el plegado de finales sin inicio y la serialización de finales huérfanos/marcadores sin tiempo (32 archivos y 251 casos de frontend; Rust se mantiene en 36).

### `DEC-053` - Confirmaciones Asíncronas con el Plugin de Diálogo
- **Fecha:** 2026-12-06 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** En la validación manual, pulsar **Cancelar** en el aviso de cambios sin guardar no cancelaba: el estudio navegaba a la siguiente pista y **Volver** cerraba igualmente, perdiendo el borrador. La causa es que `@tauri-apps/plugin-dialog` (>2.7) sustituye `window.confirm` por una función asíncrona; un `if (!window.confirm(...))` recibe una promesa, que siempre es verdadera, y continúa sin esperar la decisión del usuario. El mismo patrón afectaba al cierre de la ventana independiente, al reemplazo del portapapeles, al borrado global de tiempos, a la sustitución de letra de LRCLIB y al analizador de discrepancias.
- **Decisión:** Se añade `src/lib/confirm.ts` con `confirmAction(message, options)`, que **espera** el `confirm` asíncrono de `@tauri-apps/plugin-dialog` dentro de Tauri y usa el `window.confirm` nativo fuera de Tauri (tests o web). El diálogo nativo usa botones explícitos: **Descartar y cambiar / Seguir aquí**, **Descartar y cerrar / Seguir editando** y **Reemplazar / Cancelar**; aceptar **descarta** los cambios, no los guarda (para guardar están `Guardar` y `Guardar y siguiente`). Si el diálogo falla, devuelve `false` para no ejecutar la acción destructiva. Se hacen asíncronos los manejadores de cierre del host, navegación y reemplazo de la cola, cierre de la ventana (`onCloseRequested` espera y llama a `preventDefault` cuando se cancela), borrado global de tiempos, descarga de LRCLIB y correcciones del analizador.
- **Consecuencias:** **Cancelar** respeta siempre la decisión del usuario y ya no se pierde trabajo sin confirmación. El cierre de la ventana independiente espera el diálogo antes de destruirla. Fuera de Tauri se mantiene el comportamiento nativo del navegador y los tests existentes siguen funcionando con el mock de `window.confirm`. `confirm.test.ts` cubre los tres caminos (navegador, Tauri y fallo del diálogo). La revalidación manual del **2026-12-06** confirmó el flujo: **Seguir aquí / Seguir editando** conserva la pista y el borrador; **Descartar y cambiar / Descartar y cerrar** avanza o cierra sin guardar. El frontend queda en **32 archivos / 251 casos**; Rust se mantiene en **34**.

### `DEC-054` - Tecleo Fluido en Letras Largas y Aislamiento Modal
- **Fecha:** 2026-12-06 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** En la prueba de esfuerzo con 240 líneas, escribir en TIMESTAMPS con el audio sonando provocaba tareas de ~100 ms por pulsación (la app se sentía congelada). Además, si el foco no estaba en el campo, `Enter` llegaba a la tabla de fondo y reproducía la pista seleccionada en el reproductor principal; el estudio podía quedarse sin audio y mostraba «No se pudo reproducir el audio de la pista». El problema de rendimiento era que `updateLineText` clonaba todas las líneas en cada pulsación, invalidando el `memo` de las 240 filas.
- **Decisión:** `updateLineText` devuelve la misma referencia para las líneas no editadas, de modo que solo se re-renderiza la fila que cambia. Pulsar el número, el estado o el hueco de una fila enfoca su campo de texto. Los atajos globales de la ventana de fondo (tabla, `Espacio` de `App`, `Ctrl+F/O/Shift+C/V` de la barra) comprueban `useLyricsCalibrationStore.isOpen` y se ignoran mientras el estudio está abierto; `Enter` ya no puede disparar el reproductor principal desde la tabla.
- **Consecuencias:** Medición en desarrollo con 240 líneas: el tecleo baja de ~100 ms por pulsación con tareas largas a **~20–30 ms sin tareas largas**; no se virtualiza a ese tamaño. El foco se mantiene al escribir y `Enter` avanza la línea del estudio, no la reproducción de fondo. La **prueba A se revalidó con éxito el 2026-12-06** con 240 líneas: tecleo fluido, sin lag, congelación ni errores de audio. La virtualización se descarta por ahora (decisión del propietario). El frontend queda en **32 archivos / 251 casos**; Rust se mantiene en **34**.

### `DEC-055` - Cola de Calibración Desde el Inspector
- **Fecha:** 2026-12-06 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Al abrir el estudio desde el Editor con **Calibrar letra**, la cola mostraba solo la pista seleccionada, sin `Siguiente` ni `Anterior`. El Inspector pasaba `selectedPaths` a `openCalibration` y `buildCalibrationQueue` prioriza la selección sobre las pistas visibles; el propietario esperaba navegar por las demás pistas de la carpeta como al abrir desde el Reproductor.
- **Decisión:** El botón del Inspector pasa `visiblePaths` (la carpeta/filtro visible) y `currentPath`, sin `selectedPaths`. La cola arranca en la pista seleccionada y `ensureCurrentTrackInQueue` la conserva si el filtro la dejara fuera. La prioridad selección → visibles → biblioteca se mantiene para los llamadores que sí quieren calibrar solo la selección.
- **Consecuencias:** `Anterior`, `Siguiente` y `Guardar y siguiente` funcionan igual desde el Editor, el Reproductor y el Karaoke; la cola refleja la carpeta visible. La **prueba B se validó con éxito el 2026-12-06**: en la ventana independiente sonó la pista al abrir, al pasar a la siguiente y al volver a la anterior, con seek y sin errores de audio; el scope `asset`/respaldo cubre la carpeta. Sin cambios en las pruebas automáticas (32 archivos / 251 casos).

### `DEC-056` - Reorganización del Karaoke y Acceso Universal al Estudio
- **Fecha:** 2026-12-06 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La pantalla del Karaoke tenía el botón de configuración en el extremo derecho, la **Cola** junto a **Herramientas** y un botón **Calibrar** en el escenario que solo aparecía con letra. Los accesos al estudio (`Editar Timestamps`, `Grabar con Espacio`, `Calibrar`) se deshabilitaban sin letra, obligando a escribir una palabra antes de abrir el estudio. El propietario quería una pantalla más limpia, la configuración a la izquierda, la Cola en otro sitio y poder escribir una letra desde cero en el estudio.
- **Decisión:** El botón de configuración se mueve al inicio de la barra de pestañas (mismo componente, estilo e iconografía; el popover se abre hacia la derecha). La **Cola** se mueve junto al rótulo *Ficha Fonográfica* y el extremo derecho queda **solo** para **Herramientas**. Se retira **Calibrar** del escenario; en su lugar, el drawer **Herramientas** incorpora un botón **Calibrar letra** universal que abre el estudio en el modo automático (`Texto` sin letra, `Sincronizar` si es plana, `Ajuste fino` si ya está sincronizada). `Editar Timestamps` y `Grabar con Espacio` se habilitan también sin letra. La franja del escenario conserva solo las cuatro opciones de personalización: degradado, color de letra, barrido y animación.
- **Consecuencias:** El estudio se abre con o sin letra y permite escribirla desde cero; no se exige ninguna palabra previa. La Cola y la configuración conservan su funcionamiento. El escenario queda más limpio y las herramientas secundarias quedan agrupadas. Requiere verificación manual de las nuevas posiciones y del acceso sin letra; las pruebas automáticas se mantienen en 32 archivos / 251 casos.

### `DEC-057` - Retiro del Analizador de BPM por DSP
- **Fecha:** 2026-12-06 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El propietario usa VirtualDJ y Mixed In Key Pro para el tempo y la tonalidad. Mantener un analizador DSP interno duplicaba esa función, añadía dependencias (`rustfft`, hilos de análisis) y ocupaba un botón y un modal en la interfaz.
- **Decisión:** Se elimina el analizador de BPM/tonalidad por DSP: `AnalyzerModal`, `StatusIndicator`, `useTaskQueueStore`, los comandos `analyze_batch`/`analyze_audio_features`/`cancel_analysis`, el `DspJobRunner`, `infrastructure/dsp`, las métricas `DspPerfMetrics`/`last_dsp` y las dependencias `rustfft` y `crossbeam-channel`. Se conservan el metadato `BPM`, la columna, el filtro, la edición manual y la importación desde VirtualDJ/Mixed In Key. El botón de análisis del reproductor y la barra desaparecen.
- **Consecuencias:** La app deja de calcular tempo y tonalidad propios; esos valores llegan desde VirtualDJ/MIK o se editan a mano. Se reduce superficie, dependencias y un proceso que competía por CPU. El dominio `Bpm` se mantiene para validar el metadato. Las pruebas Rust bajan de 36 a 34 casos; las de frontend se mantienen en 32 archivos / 251 casos. Se publica como **v0.9.0**.

### `DEC-058` - Letras de 500-1000 Líneas con `content-visibility`
- **Fecha:** 2026-12-06 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El propietario tiene parrandas y pegaditos de hasta 15 minutos que pueden superar las 500 o 1000 líneas. En desarrollo, teclear en TIMESTAMPS con 500 líneas costaba 48-65 ms por pulsación y con 1000 llegaba a 85-129 ms, con tareas largas y sensación de lag. Las filas fuera del viewport se maquetaban y pintaban sin necesidad.
- **Decisión:** Se aplica `content-visibility: auto` y `contain-intrinsic-size: auto 58px` a `[data-calibration-line]` en `index.css`. Las filas siguen en el DOM y el store no cambia; el navegador omite maquetación y pintura de las que están fuera del viewport y las materializa al acercarse. No se virtualiza la lista en esta fase.
- **Consecuencias:** Medición en desarrollo: **500 líneas** abren en ~388 ms y teclean en 11-32 ms; **1000 líneas** abren en ~648 ms y teclean en 19-44 ms, **sin tareas largas**. El desplazamiento, el foco y la navegación por teclado se conservan. Si en el futuro aparecen filas de altura muy variable o más de ~1500 líneas, se reevalúa la virtualización. Las pruebas automáticas no cambian (32 archivos / 251 casos; Rust 34).

### `DEC-059` - Jerarquía de Género en el Explorador
- **Fecha:** 2026-12-09 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El campo `genre` es multivalor y guarda los géneros separados por `;`. El Explorador filtraba y agrupaba sin distinguir el género principal de los complementarios, aunque el orden del campo ya expresa esa jerarquía. El propietario pidió que, al filtrar por un género, los resultados aparezcan primero como principales y después como complementarios, **en el listado de la izquierda** y no dentro de los temas de un artista.
- **Decisión:** Se define el **primer valor** de `splitMultiValue(track.genre)` como género principal y los siguientes como complementarios. `genreRoleOfTrack` devuelve el papel de una pista y `genreRoleOfGroup` el de una entidad: basta una pista principal para que la entidad caiga en el bloque principal; si solo aparece como complementaria, va al complementario. El **directorio izquierdo** del Explorador (cantantes, grupos, álbumes, géneros, años, sellos, BPM, Camelot y energía) inserta dos encabezados de sección: **Género principal** en verde esmeralda y **También aparece como género complementario** en azul cielo, con el conteo de entidades. Se usa el filtro de género activo; sin filtro el directorio no se divide. Los bloques vacíos se ocultan, cada entidad aparece una sola vez y se conservan el orden, la búsqueda, la selección y la tabla de temas del artista.
- **Consecuencias:** La jerarquía se aplica al directorio sin cambiar el esquema de datos ni el diseño de la tabla de canciones. La tabla de temas del artista vuelve a su comportamiento original. `genreHierarchy.test.ts` cubre pista principal/complementaria, mayúsculas/espacios, duplicados y el papel de una entidad; el frontend queda en **33 archivos / 259 casos** y Rust en **34**. Queda en `[Unreleased]` hasta la próxima publicación.

### `DEC-060` - Vista Global de Canciones al Filtrar por Género
- **Fecha:** 2026-12-09 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** El directorio del Explorador solo ofrecía la vista clasificada (entidades con el género principal y entidades con el género complementario). El propietario necesitaba además una vista global para ver y reproducir de un tirón todas las canciones que contienen el género, sin importar la posición que ocupe en los metadatos.
- **Decisión:** Con un género filtrado, el directorio antepone una sección **Todas las canciones con _género_** con el total de coincidencias y una entrada de colección titulada con el nombre del género. `tracksWithGenre` reúne las pistas que contienen el género en cualquier posición, sin duplicados y conservando el orden. Al seleccionar la entrada, el Explorador usa una entidad sintética: la pestaña pasa a llamarse **Canciones** con el número de pistas, la tabla muestra todas las coincidencias en un único contenedor y el botón **Reproducir todo** (también en la fila del directorio) encola todas las canciones. El carrusel de producciones se oculta en esta vista. Al navegar por **Géneros**, el género filtrado se omite de los bloques clasificados para no duplicar la entrada global.
- **Consecuencias:** Se conservan las dos secciones clasificadas y la tabla de temas de cada entidad. Una canción aparece en la vista global y además en su bloque clasificado, porque son dos formas de consultar el mismo filtro. No se tocan los metadatos ni los archivos. `genreHierarchy.test.ts` suma 4 casos de `tracksWithGenre`; el frontend queda en **33 archivos / 263 casos** y Rust en **34**. Queda en `[Unreleased]` hasta la próxima publicación.

### `DEC-061` - Imágenes Precargadas de Entidades en el Explorador
- **Fecha:** 2026-12-11 · **Estado:** `CONFIRMADA · IMPLEMENTADO` (primer lote de sellos)
- **Contexto:** El Explorador mostraba cada entidad con foto del usuario (si existía), carátula del primer disco o iniciales. En una instalación nueva todo se veía con iniciales o carátulas ajenas (en Sellos, la carátula de un disco cualquiera). El propietario pidió imágenes precargadas para sellos y cantantes, aportadas por él, y decidió la fase 1: 202 sellos + top 100 artistas.
- **Decisión:** Los originales aportados viven solo en el equipo del propietario (`assets/entity-images/inbox/`, ignorados por git); `procesar_imagenes.py` los convierte a WebP cuadrados de 512 px con `manifest.json` (clave exacta, sha256, tamaño, origen) y las WebP procesadas se versionan en `src/assets/entity-images/` como activos del frontend, así que viajan dentro del instalador sin tocar Rust ni el CSP. `src/services/entityImages.ts` resuelve por tipo+clave con comparación exacta y tolerante (acentos, mayúsculas y espacios: `Sono Radio` ≡ `Sonoradio`). La prioridad visual en `ArtistAvatar` y `ArtistPortrait` es **foto del usuario → precargada → carátula → iniciales**: una foto subida por el usuario nunca es pisada por el lote.
- **Consecuencias:** Lotes integrados: **56/202 sellos** (42 del primero + 14 del segundo, ~607 KB en WebP; v0.9.5). El lote de artistas y los 160 sellos restantes se añaden copiando WebP + regenerando el manifiesto, sin cambios de código. `entityImages.test.ts` cubre clave exacta, acentos, variante con espacio y ausencias; el frontend queda en **34 archivos / 267 casos** y Rust en **34**. Queda en `[Unreleased]` hasta la próxima publicación.

### `DEC-062` - Actualizaciones Automáticas con Tauri Updater
- **Fecha:** 2026-12-11 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La v0.9.0 instalada solo podía actualizarse reinstalando manualmente el nuevo `setup.exe`. Con el lote de imágenes y los cambios de Explorador llegando por tandas, el propietario pidió que las PC ya instaladas reciban las novedades sin reinstalar a mano.
- **Decisión:** Se integra `tauri-plugin-updater` + `tauri-plugin-process`: endpoint estático `releases/latest/download/latest.json` en el repo **público único** `kumbia-tag` (código y descargas juntos; el intento inicial con un segundo repo de descargas se consolidó el mismo día en la v0.9.2), llave pública minisign en `tauri.conf.json` (`plugins.updater.pubkey`, instalación Windows `passive`), `bundle.createUpdaterArtifacts: true` y permisos `updater:default`/`process:default`. La **llave privada vive fuera del repo** (`Documentos\KumbiaTag\updater.key`, sin contraseña); perderla impide firmar actualizaciones para las copias ya instaladas. `src/services/appUpdater.ts` descarga e instala con progreso y reinicia; comprobación silenciosa al abrir (solo producción) con confirmación nativa, y botón manual en **Configuración → Actualizaciones**. `scripts/generar-latest.mjs` produce el `latest.json` de cada release. Versión sincronizada en `package.json`, `tauri.conf.json` y `Cargo.toml`: **0.9.2** (la 0.9.1 fue un paso intermedio del mismo día).
- **Consecuencias:** Cada release debe subir tres archivos (instalador, `.sig` y `latest.json`) firmados con la misma llave. Las copias **v0.9.0 no llevan el plugin** y necesitan una instalación manual única de v0.9.1; desde ahí todo es automático y los datos de `%LOCALAPPDATA%\KumbiaTag\` se conservan. `appUpdater.test.ts` cubre la comparación de versiones; el frontend queda en **35 archivos / 272 casos** y Rust en **34**. El build firmado de v0.9.1 se verificó (instalador 5.30 MiB + `.sig` + `latest.json`). Queda en `[Unreleased]` hasta publicar la release.

### `DEC-063` - El Instalador Comprueba e Instala Dependencias
- **Fecha:** 2026-12-11 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Una app Tauri no arranca sin el runtime de **WebView2**, y su binario MSVC necesita el **Visual C++ Redistributable 2015-2022 (x64)**. En PCs limpios o poco usados puede faltar cualquiera de los dos, y el instalador anterior ni lo comprobaba más allá del comportamiento por defecto.
- **Decisión:** Doble capa durante la instalación, sin sustituir el flujo de la app: (1) `bundle.windows.webviewInstallMode: downloadBootstrapper` **silencioso** — la plantilla de Tauri comprueba el registro de WebView2 y solo descarga e instala el runtime si falta (primero comprueba en PREINSTALL mediante un `DetailPrint`; con conexión, el tamaño extra es 0 MB). (2) Hook NSIS `src-tauri/windows/hooks.nsh` (POSTINSTALL): lee `HKLM\SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64\Installed`; si es `1`, borra el temporal y no hace nada; si falta, copia el redistribuible empaquetado a `%TEMP%`, lo ejecuta con `/install /quiet /norestart` (la elevación UAC la gestiona el propio bootstrapper de Microsoft), avisa si el código de salida no es 0 y limpia ambos temporales. El binario oficial (~25 MB, firma de Microsoft verificada) vive en `src-tauri/resources/vc_redist.x64.exe`, ignorado por git y descargable con `scripts/descargar-vcredist.ps1`; se declara en `bundle.resources` para llegar a `$INSTDIR\resources\` durante la instalación.
- **Consecuencias:** El instalador crece a **28.17 MiB** (el redistribuible domina el peso) a cambio de que una PC limpia instale la app de una sola vez, con las dependencias puestas durante el mismo proceso. En PCs donde todo ya existe, el hook no instala nada y el temporal se borra (verificado: sobre-instalación silenciosa 0.9.2→0.9.3 con el recurso eliminado y los datos intactos). Las actualizaciones automáticas posteriores reutilizan este mismo instalador, así que la comprobación se repite en cada actualización. Versión sincronizada: **0.9.3**. Sin cambios de pruebas automáticas (35 archivos / 272 casos; Rust 34).

### `DEC-064` - Vocalista y Grupo con Imagen Propia
- **Fecha:** 2026-12-11 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** La primera versión del lote de imágenes trataba «artista» como un único tipo: una carpeta (`inbox/artists/`), un inventario combinado y el tipo `artist` para navegar tanto por Cantantes (`album_artist`) como por Grupos (`artist`). El propietario corrigió: vocalista y grupo son **elementos distintos** — uno depende del otro, pero cada uno tiene su foto; ni siquiera compartiendo nombre pueden intercambiarla.
- **Decisión:** Separación completa por namespaces independientes `singer` y `group`: carpetas `inbox/singers/` e `inbox/groups/`, inventarios `cantantes.csv` (329 vocalistas) y `grupos.csv` (575 grupos) con su top 100 cada uno, tipos `singer`/`group` en `entityImages.ts` y manifiesto, y mapeo `album_artist → singer`, `artist → group` en el Explorador. La misma regla se aplica a las **fotos subidas por el usuario**: `portraitStorageKey` prefija la clave por tipo (`singer:…`, `group:…`, `publisher:…`) antes de guardarla en `AppData/artists/`; al leer se cae a la clave heredada sin prefijo (`legacyPortraitName`) para no perder las fotos ya subidas, y al borrar se eliminan ambas. Versión sincronizada: **0.9.4**.
- **Consecuencias:** Una imagen de vocalista jamás aparece en su grupo ni al revés, aunque coincida el nombre. Los 42 sellos del lote no cambian. `artistPortrait.test.ts` cubre la separación de claves y la compatibilidad heredada; el frontend queda en **35 archivos / 274 casos** y Rust en **34**. La próxima tanda de imágenes se reparte entre `inbox/singers/` e `inbox/groups/` y se publica como siempre por el actualizador.

### `DEC-065` - Tabla: Cabeceras Centradas, Columna Director y Arrastre por Puntero
- **Fecha:** 2026-12-13 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Las cabeceras de la tabla del Editor se leían en mayúsculas solo en las columnas numéricas y con peso semibold; faltaba la columna del director musical (el campo `conductor` ya existía en el inspector); el reordenado por arrastre HTML5 no respondía de forma fiable en WebView2 (el propietario solo podía mover columnas desde el menú de clic derecho); y las etiquetas de metadatos del inspector en gris (`slate-400` en oscuro) se confundían con los campos.
- **Decisión:** (1) Toda cabecera de columna se renderiza en **mayúsculas, negrita (`700`) y centrada** (`uppercase font-bold tracking-wider` + `justify-center text-center` siempre, sin depender de `headerAlign`). (2) Nueva columna **`conductor` titulada «Director»** tras `composer`, con migración de una sola vez (`kumbia_tag_director_col_v1`) que la inserta tras Compositor en el orden guardado y la añade a las columnas visibles existentes. (3) El reordenado por arrastre pasa de HTML5 drag&drop a **eventos de puntero** (`pointerdown` en la cabecera, umbral de 4 px, destino calculado por rectángulos `[data-col-key]`, indicador esmeralda, clic suprimido tras arrastrar); la lógica pura vive en `moveColumnKey` (`TableColumns.tsx`) y el menú de clic derecho se conserva como alternativa. (4) Las etiquetas de campo del inspector (componente `Input`, etiquetas inline de `MetadataEditor` y el título «Carátula») pasan a **teal**: `teal-700` en modo claro y `teal-300` en oscuro, en negrita.
- **Consecuencias:** La tabla se lee de un vistazo y el Director Musical es visible sin abrir el inspector. Arrastrar funciona igual en WebView2 que en un navegador, y ordenar por clic sigue intacto si no hubo desplazamiento. `TableColumns.test.ts` suma 4 casos (reordenado en ambas direcciones, casos degenerados y existencia/posición de la columna Director); el frontend queda en **37 archivos / 286 casos** y Rust en **34**. Versión: **0.9.6**.

### `DEC-066` - WAV Interoperable: ID3 Antes de `data` y LIST/INFO Regenerado
- **Fecha:** 2026-12-14 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** En los `.wav` guardados con KumbiaTag, la app mostraba los metadatos correctos pero el **Explorador de Windows** mostraba valores viejos/vacíos y con mojibake. Diagnóstico sobre un archivo real (`Sonido 2000 de Tarapoto/1976 - Fiesta en la Selva/A1 - Mi canción es para ti.wav`): la librería `id3` incrusta su tag como chunk `id3 ` **tras el chunk `data`** (y ese es el que lee la app), conviviendo con un `LIST/INFO` heredado del ripper original (dBPowerAmp) al final del archivo, con valores desactualizados y codificación ANSI mal interpretada. Explorer lee el INFO; KumbiaTag lee el ID3: dos verdades distintas en el mismo archivo.
- **Decisión:** Escritor WAV dedicado (`write_wav` en `id3_adapter.rs`), que reescribe el RIFF en streaming: serializa el ID3v2.3 con la lógica compartida (`apply_update_to_tag`, extraída del `write` general) y lo inserta como chunk `id3 ` **antes de `data`** (posición estándar), descartando cualquier `id3 `/`LIST INFO` anterior y regenerando un `LIST/INFO` nuevo con los mismos valores fusionados (update sobre lectura actual) en **ANSI/cp1252** — con composición previa de acentos descompuestos (`o` + U+0301 → `ó`), porque dBPowerAmp guarda formas descompuestas y sin componer el byte salía `?`. El resto de chunks se copia byte a byte; la sustitución es atómica con respaldo (`.wav.kbak`). La lectura no cambia (ID3 primero, respaldo RIFF después).
- **Consecuencias:** Tras guardar un WAV desde KumbiaTag, Explorer y la app muestran lo mismo (título, artista, álbum, género, año, pista y comentario), con los acentos correctos. Los WAV **ya guardados antes** conservan su layout viejo hasta que se vuelven a guardar un archivo (un guardado normal basta); no se reescribe la biblioteca en masa. Probado sobre una copia real del archivo del reporte: `fmt → id3 → data → … → LIST/INFO` con `INAM` en cp1252 (`ó` = 0xF3). Pruebas Rust nuevas en `id3_adapter`: escritura WAV (orden de chunks, INFO regenerado, `data` intacto, tamaño RIFF) y codificación ANSI con composición; Rust queda en **36 casos**. La píldora del salto entre carpetas (`FolderQuickScrubber`) pasa además a `absolute` dentro de su contenedor con la posición clavada a ese contenedor — un `fixed` se resolvía contra un ancestro transformado y salía de pantalla al final del recorrido — y se retiran los `title` nativos que desbordaban por la derecha. Versión: **0.9.7**.

### `DEC-067` - Tolerancia a Chunks Desalineados en el Escritor WAV
- **Fecha:** 2026-12-15 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Tras publicar la v0.9.7, los archivos WAV de `E:\Musica\Cumbia Peruana` (guardados el 14/12 con la versión anterior) seguían viéndose en blanco en el Explorador de Windows. Al inspeccionarlos: su chunk `id3 ` traía el **tamaño declarado par (255.096) pero el payload real impar sin byte de relleno**, dejando el `LIST/INFO` posterior desalineado 1 byte para cualquier lector secuencial estricto — de ahí los campos vacíos en Explorer (que lee el INFO) aunque el ID3 fuera legible. El mismo descuadre hacía fallar la reescritura de la v0.9.7 al copiar ese resto (`failed to fill whole buffer`).
- **Decisión:** El bucle de chunks de `write_wav` valida cada cabecera antes de procesarla (ID imprimible ASCII y tamaño dentro del archivo, con el tamaño total conocido por `metadata`); si no es plausible, **corta la copia ahí** y trata el resto como cola malformada descartable — el `id3` ya se insertó antes de `data` y el `LIST/INFO` se regenera al final, así que no se pierde nada que no se reconstruya. Se conserva todo lo demás (incluidos chunks entre `data` e `id3`, como los `CDif` de estos archivos).
- **Consecuencias:** Guardar cualquiera de esos WAV desde la app los deja en formato correcto (`fmt → id3 → data → … → LIST/INFO`) y Explorer pasa a mostrar sus metadatos. Verificado sobre una copia real de `B2 - Katerine.wav` de `E:\` (guardado sin error, INFO regenerado, `data` y `CDif` intactos, tamaño RIFF exacto) y con prueba sintética del layout desalineado (`wav_tolera_id3_viejo_desalineado_sin_relleno`). Rust queda en **37 casos**. Versión: **0.9.8**.

### `DEC-068` - CSP Permite `http://asset.localhost`: Reproducción Directa de FLAC/WAV
- **Fecha:** 2026-12-19 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** En la app instalada los MP3 sonaban casi al instante, pero los FLAC grandes (los 96 kHz/24 bits de 57–96 MB de *Sonido 2000 de Tarapoto → 1987 - Mensaje de Amor*) y los WAV de 25–37 MB tardaban varios segundos. Medición sobre la build instalada con depuración remota: el intento de reproducción por protocolo `asset` fallaba en 12 ms con `MEDIA_ELEMENT_ERROR: Media load rejected by URL safety check` y caía al respaldo: `plugin-fs readFile` rechazaba la ruta (`forbidden path`, sin scope) y finalmente `read_audio_file` leía **el archivo entero por IPC** a memoria y lo convertía en Blob. En desarrollo no se aplica la CSP de producción y el protocolo `asset` funcionaba; por eso allí no se veía. La CSP declaraba `media-src ... https://asset.localhost`, pero en Windows el origen real que genera `convertFileSrc` es `http://asset.localhost` (esquema http): quedaba bloqueado.
- **Decisión:** Añadir `http://asset.localhost` (además de `https://asset.localhost` y `asset:`) a `media-src` e `img-src` en `tauri.conf.json`. No se toca cookie/CORS ni se relaja nada más: sigue siendo código/estilo propios y solo se permite el esquema de recursos locales de Tauri.
- **Consecuencias:** El `<audio>` reproduce en streaming directo desde el disco (con rangos) sin leer el archivo completo por IPC. Medido en la build instalada 0.9.9: MP3 169 ms, FLAC 44.1/16 214 ms, FLAC 96/24 de 96 MB 251 ms, WAV 181 ms; los 12 FLAC 96/24 de esa carpeta arrancan en 238–577 ms (≈240 ms en caliente) con una sola llamada a `play()` y sin avisos de respaldo. El respaldo blob/`read_audio_file` se conserva por si el protocolo `asset` no estuviera disponible. Sin cambios de pruebas automáticas (Rust 37; frontend 37 archivos / 286 casos). Versión: **0.9.9**.

### `DEC-069` - Compañero Externo de Transcripción y Sincronización de Letras
- **Fecha:** 2026-12-19 · **Estado:** `DESCARTADA` por el propietario el 2026-12-19 tras probar los borradores; se conserva el código en `tools/lyrics-companion/` como referencia histórica y no se usa ni se mantiene.
- **Contexto:** La biblioteca tiene 6.865 pistas de cumbia de nicho sin letra en internet; escribir y marcar cada verso en el Estudio de Calibración es inviable a esa escala. El propietario eligió un compañero externo (Opción A: fuera de la app, sin tocar el instalador) sobre integrarlo en la app (Opción B) o usar servicios en la nube (Opción C). El diseño y el plan viven en `docs/superpowers/specs/2026-12-19-companion-transcripcion-letras-diseno.md` y `docs/superpowers/plans/2026-12-19-companion-transcripcion-letras.md`.
- **Decisión:** CLI en Python 3.12 en `tools/lyrics-companion/` (Demucs para voz + `faster-whisper large-v3` con `word_timestamps` en español, FFmpeg, estado JSON reanudable con bloqueo y `fsync`). Solo escribe `<audio>.lrc` hermano UTF-8 (que la app ya lee como respaldo) y `estado.json`; nunca toca audio ni tags. Reglas de seguridad: `.lrc` ajeno protegido salvo `--sobrescribir`, letra incrustada en tags omitida siempre, borrador propio borrado se respeta hasta `--forzar`, propiedad conservada tras regrabar tags, temporales bajo `%TEMP%\lyrics-companion-work\` borrados siempre. Opciones: `--forzar`, `--sobrescribir`, `--sin-separar`, `--sin-vad`, `--limite N`, `--modelo`, `--solo-listar`.
- **Consecuencias:** Fase 0 con 10 pistas reales: 10/10 procesadas en 138,6 s (~14 s/pista) en RTX 3070, hashes SHA-256 intactos, reanudación y protección verificadas, formato aceptado por `parseLrc`. Calidad aprovechable en MP3/FLAC 44,1/16 pero incompleta en varias FLAC 96/24 y WAV por el VAD; se añadió VAD configurable con A/B documentado y `--sin-vad`, y conviene una prueba visual en el Estudio y un piloto de ~100 pistas antes del lote masivo. 64 pruebas del compañero en verde; la app no cambia (Rust 37, frontend 37 archivos / 286 casos). La propiedad del `.lrc` se rastrea en `estado.json`; si el propietario reemplaza manualmente un `.lrc` propio sin limpiar el estado, `--forzar` podría sobrescribirlo (documentado en README). Queda en `[Unreleased]` hasta la próxima publicación.
- **Descarte (2026-12-19):** tras el piloto con 115 pistas (Grupo Celeste 59 borradores, Sonido 2000 44; 0 errores, audio intacto) y de revisar los `.lrc`, el propietario concluyó que corregir los errores de los borradores cuesta casi lo mismo que escribir la letra a mano, y **descartó la función**. Un ensayo con `--sin-vad` en *1980 - El Mensaje Tropical* recuperó versos en algunas pistas pero inventó créditos de subtitulado y ecos del prompt en otras, confirmando que no compensa. Se eliminaron los 103 borradores `.lrc` generados en `E:\Musica\Cumbia Peruana` (el `.lrc` propio `06 Celos.lrc` quedó intacto) y el estado local `%LOCALAPPDATA%\KumbiaTag\lyrics-companion\`; la app no tuvo cambios. El código, el diseño y el plan se conservan en el repo como referencia.

### `DEC-070` - Monogramas Deterministas para Entidades sin Fotografía en el Explorador
- **Fecha:** 2026-12-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** En el directorio del Explorador, cantantes, grupos, sellos y otras entidades sin foto mostraban un icono de imagen rota con el texto alternativo de las iniciales. `ArtistAvatar` y `ArtistPortrait` caían a la carátula de una pista del artista mediante un `<img>` sin `onError`; cuando esa carátula fallaba, o cuando la entidad no tenía ni foto ni carátula, el hueco quedaba roto o con iniciales de bajo contraste. El lote precargado solo contiene 56 sellos (ningún cantante, grupo o género).
- **Decisión:** Nueva lógica pura `entityMonogramUtils.ts` y componente `EntityMonogram`: calcula 1–2 iniciales por nombre (ignora apodos entre comillas y paréntesis; usa el texto interior si el nombre es solo una aclaración; una palabra = una inicial; vacío = `♪`) y elige un tono estable con hash FNV-1a sobre `tipo:nombre` entre 10 degradados de la paleta (esmeralda, cielo, violeta, ámbar, rosa, verde azulado, índigo, naranja, cian, fucsia), con texto `-900` sobre fondo `-100` en claro y texto `-100` sobre fondo translúcido `-500` en oscuro. Prioridad de imagen: foto subida → imagen precargada → monograma. Solo las entidades de tipo **Álbum** conservan la carátula como respaldo (`coverFallback`/`allowCoverFallback`); `CoverArtImage` también atrapa `onError` y cae a su marcador de vinilo/45. Las tarjetas de afinidad reutilizan el monograma.
- **Consecuencias:** Desaparecen los iconos de imagen rota y las portadas ajenas en entidades que no son álbumes; las fotos subidas y las imágenes precargadas siguen teniendo prioridad y las acciones de cámara/lupa/quitar se mantienen (la lupa solo aparece si hay imagen). `entityMonogramUtils.test.ts` cubre iniciales, determinismo, separación por tipo y contraste claro/oscuro. No hay cambios en Rust ni en el formato de datos.

### `DEC-071` - Referencia Única de Canción y Navegación Contextual en el Explorador
- **Fecha:** 2026-12-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Al pasar del Editor al Explorador con una canción sonando, el Explorador reabría la última sesión (o la primera entidad alfabética) en lugar de mostrar el contexto de la pista activa; no había una indicación visual de la canción de referencia y el análisis de letras dependía de un algoritmo global ajeno al reproductor.
- **Decisión:** `lyricsReference.ts` (función pura `resolveLyricsReference`) deriva una única referencia desde las stores existentes: `currentTrack` del reproductor con prioridad (sonando o pausado) y, sin pista en el reproductor, la única pista seleccionada en el Editor (`selectedPaths.size === 1`); con selección vacía o múltiple devuelve `null`. `trackContext.ts` calcula los contextos navegables de la pista en orden Álbum → Grupo → Cantante usando la misma convención que `getTrackGroupValues` (primer valor multivalor). Al montar el Explorador, si no hay `explorerTarget` explícito y existe referencia, se abre su contexto por defecto (el primero disponible) limpiando facetas y búsqueda; si ya se está mostrando una entidad que contiene la pista, solo se selecciona la producción que la contiene. `pendingReferenceFocus` selecciona el release una vez calculado `artistReleases`. La navegación posterior del usuario no mueve la referencia y un cambio de canción en el reproductor actualiza la referencia sin arrastrar la navegación mientras el Explorador siga abierto. Se añade una barra «Canción de referencia» encima de la cabecera con título, artista, álbum, origen (`En reproducción` / `Canción activa` / `Selección del Editor`), botones de contexto activos y acceso directo a `Coincidencias`; la fila de la pista en la tabla lleva la insignia `Referencia`.
- **Consecuencias:** El Explorador reconoce la canción en reproducción y permite saltar entre su álbum, grupo o cantante sin búsquedas manuales; el contexto de navegación queda separado de la referencia de análisis. Cambiar de pestaña sigue desmontando el Explorador sin tocar el reproductor principal. `lyricsReference.test.ts` y `trackContext.test.ts` cubren prioridad, selección única/múltiple, orden de contextos y estado activo.

### `DEC-072` - Coincidencias de Letras Atómicas por Canción en el Explorador
- **Fecha:** 2026-12-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** `LyricMatchesView` anterior calculaba conglomerados globales sobre todas las pistas con `lyrics` en memoria (Jaccard ≥ 45 %), sin mirar la canción activa, la entidad seleccionada ni la selección del Editor; además el escaneo masivo elimina el texto de las letras y solo conserva `has_lyrics`, por lo que el detector solía ver 0–2 pistas. En la práctica la pestaña mostraba un detector global ajeno al contexto del Explorador y no cumplía la regla de que las coincidencias se analicen siempre sobre una única canción de referencia.
- **Decisión:** Se extrae el algoritmo puro a `lyricMatching.ts` (`normalizeLyrics`, `calculateLyricsSimilarity`, `findLyricMatches` atómica por una sola letra de referencia, umbral 45 % y orden por similitud) con pruebas propias. `LyricMatchesView` recibe `reference: LyricsReference | null` derivada en `ExplorerView` (sin estado paralelo). `useLyricReferenceMatches` carga bajo demanda las letras necesarias con `readTracksMetadata` en lotes de 16, las cachea en memoria y prefiere siempre la copia inline de la pista (ediciones recientes); los candidatos son todas las pistas con `has_lyrics` o letra inline, una a una, excluyendo la referencia. Sin referencia válida no hay búsqueda: se muestra el estado vacío correspondiente; si la referencia no tiene letra se indica y se ofrece abrirla en el Editor. La vista muestra tarjeta de referencia con origen, búsqueda de filtrado, filas de coincidencia con reproducir/pausar, porcentaje, metadatos y extracto, y **Editar en Lote** selecciona referencia + coincidencias en el Editor. Se elimina el agrupamiento global anterior.
- **Consecuencias:** Navegar por álbum, grupo o cantante cambia el contexto de exploración pero no el conjunto de análisis; cambiar de canción en el reproductor recalcula automáticamente. `lyricMatching.test.ts` cubre normalización, similitud, exclusión de la propia referencia y el caso de álbum con referencias distintas. El frontend queda en **41 archivos / 306 casos** y Rust en **37**. Queda en `[Unreleased]` hasta la próxima publicación.

### `DEC-073` - Producciones Completas al Navegar por Grupo, Cantante o Álbum
- **Fecha:** 2026-12-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Al navegar por **Grupos** en el Explorador, el álbum «Reviviendo lo Máximo» de Grupo Celeste mostraba solo 3 de sus 12 temas. El diagnóstico sobre los metadatos reales mostró que los 12 archivos tienen `artist = Grupo Celeste` y `album = Reviviendo lo Máximo`, pero el `album_artist` varía por tema (3 con Alfonso Escalante Quispe "Chacal" y 9 con Carlos Yap Aristizabal "Jeremías"). `artistReleases` construía la clave `alb:::álbum:::group` con `getTrackGroup()`, que al agrupar por `artist` devuelve el `album_artist` variable; el LP se partía en dos producciones y solo se veía una.
- **Decisión:** Lógica pura `buildReleaseDiscKey` / `getReleaseScope` en `grouping.ts`. Para entidades `artist`, `album_artist` y `album`, el alcance de la clave de producción es la clave de la entidad activa (constante para todas sus pistas), de modo que un álbum o un 45 no se parte porque cambie el vocalista acreditado por pista. Para facetas generales (`genre`, `year`, `publisher`, `bpm`, `key`, `energy`) se conserva el grupo/artista secundario en la clave para no fusionar producciones homónimas de intérpretes distintos. Se aplica a todas las variantes: catálogo, prefijo numérico de 45, single explícito, álbum con nombre y single genérico.
- **Consecuencias:** El álbum completo aparece como una sola producción en la discografía del grupo/cantante y en la vista de álbum; el contador de producciones deja de duplicarse por cambios de vocalista. `grouping.test.ts` añade casos para el LP con `album_artist` variable, los dos lados de un 45 y producciones homónimas en facetas generales.

### `DEC-074` - Clasificación por Estrellas como Metadato Persistente y Filtro del Explorador
- **Fecha:** 2026-12-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** Las estrellas de la consola inferior MusicBee solo cambiaban un `rating` local de `usePlayerStore` que se reiniciaba en cada pista y no se escribía en el archivo; Windows Explorer mostraba «Clasificación» vacía y el Explorador no podía filtrar por favoritas. El propietario pidió sacar las estrellas de la consola inferior, moverlas al Inspector de metadatos, persistirlas en el archivo (visibles como «Clasificación» en Windows Explorer) y poder filtrar por calificación o favoritas en el Explorador.
- **Decisión:** Nuevo campo `rating: Option<u8>` (1–5; `Some(0)` limpia) en `AudioMetadata`/`MetadataUpdate` y `rating?: number` en `src/types/bindings.ts`. Escritura/lectura por adaptador: **ID3 (MP3/WAV/AIFF)** `POPM` con usuario «Windows Media Player 9 Series» y escala de Windows `1/64/128/196/255` (`stars_to_popm`/`popm_to_stars`; lectura tolera valores directos 1–5 y bandas); **FLAC** Vorbis `RATING` 1–5 (lee `FMPS_RATING` 0–1 como respaldo); **MP4/M4A** freeform `com.apple.iTunes:RATING`; **WMA** lee `WM/SharedUserRating` y el POPM del ID3 embebido. Se verificó con el shell de Windows que el `POPM` serializado por el crate `id3` muestra las estrellas en la propiedad **Clasificación** del Explorer en MP3 (WAV/AIFF y FLAC/M4A no exponen estrellas nativas en el shell, pero KumbiaTag conserva y filtra la nota). En frontend se elimina `rating`/`setRating` de `usePlayerStore` y el bloque de estrellas de `MusicBeeBottomPlayer`; `MetadataEditor` añade el bloque ámbar **Clasificación** (5 estrellas, clic repetido para quitar, botón Limpiar, `‹varios valores›` y edición en lote) que guarda con el formulario. El Explorador añade la faceta **Calificación** (`facets.ts`: `favorites` = 4★ o 5★, `5`…`1`, `unrated`) combinable con Género/Década/Sello con conteos contextuales, persistida en `explorerSession.secondaryRating`, y una insignia `★ N` junto al título en la tabla de canciones.
- **Consecuencias:** La clasificación viaja en el archivo, sobrevive a reinicios y se ve igual en KumbiaTag y Windows Explorer (MP3). En FLAC/M4A queda en el tag correspondiente aunque Windows Explorer no muestre estrellas nativas para esos formatos. `useLibraryStore.updateTracksFromUpdates` refresca `rating` en memoria y en el reproductor. Pruebas: Rust 40 casos (incluye POPM y mapeos), frontend 41 archivos / 310 casos (incluye facetas de calificación). Queda en `[Unreleased]` hasta la próxima publicación.

### `DEC-075` - Columna «Estrellas» en la Tabla del Editor
- **Fecha:** 2026-12-21 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** la clasificación por estrellas ya se guardaba en `rating` y se editaba en el Inspector o se filtraba en el Explorador, pero la tabla principal del Editor no permitía ver de un vistazo qué pistas estaban clasificadas y con cuántas estrellas. El propietario pidió una columna que muestre el número de estrellas de cada canción y quede vacía cuando no tiene.
- **Decisión:** nueva columna `rating` titulada **Estrellas** en `TableColumns.tsx`, ubicada entre `energy_level` y `format`, con ancho por defecto 84 px y mínimo 68 px. Cuando `rating` es 1–5 (redondeado y acotado) renderiza una insignia ámbar con icono `Star` y el número; el tooltip/`aria-label` dice `Clasificación: N de 5 estrellas`; sin nota (`undefined` o `0`) la celda queda vacía. En `TrackTable.tsx` se añade la migración de orden (insertar `rating` tras `energy_level` si falta en `kumbia_tag_column_order_v4`), la migración de visibilidad de una sola vez mediante `kumbia_tag_rating_col_v1` y el caso `rating` en `autoFitColumn`. El ordenamiento numérico y el reordenado/ocultado del menú contextual funcionan con el mecanismo existente.
- **Consecuencias:** la tabla refleja el mismo `rating` persistido que el Inspector y el Explorador; las instalaciones existentes ven la columna sin perder su configuración. `TableColumns.test.ts` cubre etiqueta/posición, celda con `4` y celdas vacías con `undefined`/`0`. Frontend: 41 archivos / 313 pruebas; Rust: 40. Queda en `[Unreleased]` hasta la próxima publicación.

### `DEC-076` - Resumen de Cobertura de Letras e Imágenes en la Cabecera
- **Fecha:** 2026-12-27 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** la cabecera mostraba solo el total de pistas y los conteos de letras/carátulas estaban escondidos dentro del popover de filtros. El propietario pidió mostrar directamente cuántas pistas tienen letra y cuántas tienen imagen, y ampliar esa información al pasar el cursor: géneros con menor presencia de letra e imágenes, y grupos con más pistas sin imagen.
- **Decisión:** lógica pura `buildLibraryMetadataStats(tracks, limit = 5)` en `src/lib/libraryMetadataStats.ts` que reutiliza las mismas reglas de los filtros (`trackHasLyricsMetadata`: `has_lyrics` o texto no vacío; `trackHasCoverMetadata`: `has_cover` o `cover_base64`). Agrupa letras por género y calcula `withLyrics/total`; agrupa imágenes por `artist` y calcula `withoutCover`; los campos multivalor se separan con `splitMultiValue` y las pistas sin género/grupo caen en `Sin género` / `Sin grupo`. Los géneros se ordenan por menor proporción de letras (excluyendo cobertura completa; desempate por más pistas sin letra) y los grupos por más pistas sin imagen (desempate por mayor proporción faltante). `HeaderToolbar` reutiliza el resumen para los conteos de los filtros y monta `LibraryMetadataSummary`, que muestra dos chips (`X con letra` azul cielo, `Y con imagen` ámbar) visibles desde `lg` y una tarjeta `role="tooltip"` al hover o foco con el porcentaje global y las listas de hasta 5 filas. No hay cambios de IPC ni de persistencia.
- **Consecuencias:** la cobertura de metadatos es visible de un vistazo en cualquier pestaña y el detalle permite detectar géneros sin letras y grupos sin carátulas. `libraryMetadataStats.test.ts` cubre reglas de conteo, multivalor, orden, límites, valores por defecto y listas vacías. Frontend: 42 archivos / 318 pruebas; Rust: 40. Queda en `[Unreleased]` hasta la próxima publicación.

### `DEC-077` - Afinidad Musical con Portada Dominante y Coincidencias Explicadas
- **Fecha:** 2026-12-27 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** en la pestaña **Afinidad Musical** las tarjetas de álbumes mostraban siempre iniciales aunque el álbum tuviera carátula; las tarjetas eran pequeñas, la definición era genérica y no se explicaba qué rasgos compartía cada resultado. Además, un álbum podía tener archivos con portadas distintas y se tomaba la primera encontrada.
- **Decisión:** nuevo comando IPC `read_dominant_cover_thumbnail(paths)` en `commands/tags.rs` que valida rutas, lee las carátulas de las pistas con imagen (Rayon, semáforo de 2 comandos concurrentes), cuenta hashes FNV-1a y elige el más repetido (`dominant_cover_hash` en `cover_thumb.rs`; empate: primera ruta), devolviendo la miniatura JPEG 256 px cacheada en `AppData/covers`. En el frontend, `services/dominantCover.ts` selecciona pistas con `has_cover`/`cover_base64`, deduplica peticiones y cachea por conjunto de rutas; `DominantCoverThumb.tsx` muestra la miniatura para álbumes y usa `EntityMonogram` como respaldo si no hay imagen. `EntityAffinityResult` añade `sharedSingers`, `sharedGroups`, `sharedAlbums` y promedios de año/BPM; `getAffinityWeights` expone pesos/etiquetas/descripciones (en álbumes: Géneros 40 %, Cantante 20 %, Grupo 10 %, Sello 10 %, Época 15 % y BPM 5 %) y `affinityPresentation.ts` construye las filas de coincidencias. `ExplorerView` amplía la cabecera explicativa con chips de pesos, agranda las tarjetas (portada 64–96 px, `rounded-2xl`, `p-4 sm:p-5`, una columna hasta `2xl`) y añade el bloque **Qué comparten** por tarjeta.
- **Consecuencias:** la afinidad de álbumes se reconoce visualmente por su portada real y, si hay varias, por la más repetida; sin carátula se mantiene el monograma. El bloque no persiste cambios ni altera tags. Pruebas: `affinityPresentation.test.ts` (4), `entityAffinity.test.ts` (+2), `dominantCover.test.ts` (4), `cover_thumb.rs` (+1). Frontend: 44 archivos / 328 pruebas; Rust: 41. Queda en `[Unreleased]` hasta la próxima publicación.

### `DEC-078` - Rediseño del Inspector, Deduplicación General/Avanzadas y Contrato de Exportación
- **Fecha:** 2026-12-28 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** la disposición en dos columnas del Inspector hacía que el texto de Compositores/Director chocara con los botones de limpieza; las áreas de letra y comentario amontonaban etiquetas y controles; y Avanzadas repetía 11 campos editables de General (álbum, año, catálogo, sello, pista, título, grupo, género, BPM, Key y comentario), con riesgo de divergencia.
- **Decisión:** en `MetadataEditor`, General pasa a un campo por fila salvo **Pista #/Total** y **BPM/Key/Energía**; `Input` amplía padding vertical a `py-2` y reserva `pr-9` cuando hay botón de limpieza. Letras y comentario se agrupan en tarjetas `p-3` con cabecera de estado, barra de herramientas separada y textareas más altas (`rows=7`/`min-h-[176px]` y `rows=5`/`min-h-[128px]`, `resize-y`), conservando todas las acciones. Avanzadas elimina los campos duplicados y conserva solo los exclusivos del soporte físico/fonográfico, con un aviso que deriva a General; al cambiar de pestaña el scroll del formulario vuelve arriba. La exportación Kumbia Sound **no se modifica**: `KUMBIA_SOUND_HEADERS` (31 columnas), su orden y `generateKumbiaSoundCsv` siguen leyendo los mismos campos de `AudioMetadata`; solo se corrige la etiqueta de la UI que decía 32 columnas.
- **Consecuencias:** cada metadato tiene una única ubicación editable y el formulario puede desplazarse sin comprimir controles. Se añaden pruebas de orden exacto de encabezados y del mapeo completo de una pista con campos generales y avanzados en `kumbiaSoundExport.test.ts`. Frontend: 45 archivos / 335 pruebas; Rust: 41. Queda en `[Unreleased]` hasta la próxima publicación.

### `DEC-079` - Ancla de Scroll al Limpiar Búsqueda y Scrubber de Carpetas Sincronizado
- **Fecha:** 2026-12-28 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** al buscar un cantante la tabla se reducía a pocas filas, el navegador recortaba `scrollTop` a ~0 y al limpiar la búsqueda la lista volvía a la parte superior; además el deslizador lateral de carpetas perdía correlación con el scroll y podía mover la lista de forma errática.
- **Decisión:** `navigationAnchor.ts` (puro y probado) captura el elemento virtual visible en el borde superior y su offset usando las alturas estables `getVirtualRowHeight` de `grouping.ts`. `TrackTable` mantiene el ancla mientras la búsqueda está vacía, la conserva durante una o varias búsquedas y la restaura en un `useLayoutEffect` al limpiar la búsqueda; la selección (`selectedPaths`) no se altera. `FolderQuickScrubber` recibe `scrollRef` (referencia viva en lugar de `parentRef.current` del render), recalcula su progreso cuando cambia `virtualItems`, limpia listeners/tooltip y usa `scrollToIndex(..., "center")` al arrastrar; los botones superior/inferior apuntan al primer y último elemento reales.
- **Consecuencias:** limpiar la búsqueda devuelve la vista al elemento previo (verificado con `A2 - Penas.wav` de Sonido 2000: `scrollTop` 280009 antes y después de varias búsquedas, fila visible y seleccionada); el scrubber responde de forma predecible y los extremos llegan a `scrollTop = 0` y `maxScroll`. Nuevas pruebas `navigationAnchor.test.ts` (5 casos). Frontend: 45 archivos / 335 pruebas; Rust: 41. Queda en `[Unreleased]` hasta la próxima publicación.

### `DEC-080` - Notas de Actualización en Texto Plano en el Diálogo
- **Fecha:** 2026-12-28 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** el aviso de nueva versión mostraba `info.notes` tal cual llegaba en `latest.json`, con encabezados `##`, negritas `**`, viñetas `-`, backticks y emojis visibles en un diálogo nativo de Windows, poco profesional para el usuario final.
- **Decisión:** función pura `formatearNotasActualizacion(notes)` en `services/appUpdater.ts` que procesa las notas markdown línea por línea: elimina marcas `#`, énfasis, backticks, viñetas markdown y pictogramas; convierte encabezados a mayúsculas, viñetas a `•`, enlaces a `texto (url)` y omite el título repetido `KumbiaTag vX`. `App.tsx` la aplica antes de construir el mensaje del diálogo; no se modifica `latest.json` ni el formato de las notas en GitHub Releases. La versión permanece en `0.11.0` hasta la próxima publicación.
- **Consecuencias:** los avisos de actualización se leen como texto plano legible sin perder el aviso de versión, las notas ni los botones **Actualizar ahora / Más tarde**. `appUpdater.test.ts` añade 4 pruebas (notas markdown reales, listas/blockquotes/tareas, entradas vacías y texto plano); total frontend 45 archivos / 339 pruebas, Rust 41. Queda en `[Unreleased]`.

### `DEC-081` - Medias Estrellas en la Clasificación (0.5 a 5)
- **Fecha:** 2026-12-31 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** la clasificación personal solo aceptaba estrellas enteras (`1`–`5`) y redondeaba cualquier valor; el propietario pidió poder votar en valores continuos de media estrella (`0.5`, `1.5`, `2.5`…, es decir, «estrella y media», «2 estrellas y media»).
- **Decisión:** `rating` pasa de `Option<u8>` a `Option<f32>` en Rust (`AudioMetadata`/`MetadataUpdate`) y `rating?: number` en TypeScript; `normalize_rating`/`normalizeRating` redondean a pasos de 0.5 entre 0.5 y 5 y `0` limpia. En ID3 (MP3/WAV/AIFF/WMA) las medias estrellas se guardan exactas en `TXXX:RATING` (`"3.5"`) y `POPM` conserva la escala Windows redondeada (`1/64/128/196/255`); al leer, si el `POPM` no coincide con el redondeo del texto (porque otro programa cambió la nota) prevalece el `POPM`. En FLAC/M4A, `RATING` escribe el texto exacto (`"4"` o `"3.5"`) y se sigue leyendo `FMPS_RATING` 0–1 como respaldo. `WmaAdapter` lee `WM/SharedUserRating` como estrella entera o el ID3 embebido y escribe con la misma función ID3. En el frontend, `src/lib/rating.ts` centraliza conversión, formato, textos y la alternancia de selección (`toggleRatingSelection`); `RatingStars.tsx` divide cada estrella en dos mitades clicables (izquierda media, derecha completa) y rellena medias estrellas con recorte al 50 %, mientras `MetadataEditor` conserva lote, `Limpiar`, `● PENDIENTE`, `‹varios valores›` y `—/5` cuando hay notas distintas; `TableColumns`, `TrackTable` y `ExplorerView` muestran `4.5`; `facets.ts` añade las opciones `4.5`, `3.5`, `2.5`, `1.5` y `0.5` con etiquetas «X estrellas y media»/«Media estrella», y `favorites` = 4★, 4.5★ o 5★.
- **Consecuencias:** las notas de media estrella viajan en el archivo, se ven en KumbiaTag y se filtran por valor exacto; Windows Explorer sigue mostrando estrellas enteras redondeadas en MP3. Pruebas: `rating.test.ts` (5), `RatingStars.test.tsx` (3), `facets.test.ts`, `TableColumns.test.ts`, `metadata.rs` (normalización y parseo con medias), `tags::rating_tests` (4: lectura/escritura ID3, texto obsoleto, texto sin POPM y limpieza) e `id3_adapter` (media estrella). Frontend: 47 archivos / 348 pruebas; Rust: 46 pruebas. Queda en `[Unreleased]` hasta la próxima publicación.

### `DEC-082` - Analizador de Discrepancias: Análisis Manual, Ignorados Persistentes y Rediseño Claro/Oscuro
- **Fecha:** 2026-12-31 · **Estado:** `CONFIRMADA · IMPLEMENTADO`
- **Contexto:** el analizador recalculaba los clústeres con `useMemo` sobre `tracks`/`selectedField`, los ignorados vivían en estado local del modal y se borraban al cambiar de columna, y varias combinaciones de color (`text-slate-300`, `bg-amber-950/20`, `text-amber-300`, `text-white` sobre fondos oscuros) perdían contraste en modo claro; además los grupos y los pasos 1/2 no tenían delimitadores suficientes.
- **Decisión:** nuevo store global `useDiscrepancyAnalyzerStore` con un `snapshot` inmutable por ciclo (`analyzedAt`, `sourceTracks`, `clustersByField` de las 7 columnas, `encodingIssues`, `mikIssues`) y conjuntos de ignorados (`ignoredClusterIds`, `ignoredEncodingIds`, `ignoredMikIds`). `ensureInitialAnalysis` genera un único análisis inicial al abrir si no existe y no vuelve a ejecutarse aunque cambien los metadatos; el botón **Analizar discrepancias** ejecuta `analyze(tracks)` y limpia los ignorados. Los clústeres usan `buildDiscrepancyClusterId(field, variantes ordenadas)` para una identidad estable; las selecciones se reinician por snapshot y persisten entre columnas dentro del ciclo. La UI muestra la hora del último análisis, estado `● al día` / `● metadatos cambiados`, banner de aviso y estado vacío específico para grupos ignorados. Rediseño: tarjeta de grupo `rounded-2xl` con cabecera sombreada, paneles independientes para Paso 1 (neutro con acentos esmeralda) y Paso 2 (azul cielo tenue), barra de resumen separada, paleta clara/oscura explícita para badges, razones, variante canónica (verde) vs. variante a reemplazar (naranja/ámbar), botones y pestañas; la barra de columnas envuelve en varias filas en lugar de ocultar categorías con scroll horizontal.
- **Consecuencias:** los resultados no cambian inesperadamente al editar metadatos o navegar; ignorar un grupo no toca los archivos y dura hasta el siguiente análisis; la lectura en ambos temas es clara. Verificado en la app dev con 6.865 pistas reales y una carpeta temporal de 4 pistas (análisis inicial, edición de género sin autoactualización, ignorar 2 grupos, cambio de columna, pestaña principal y reapertura, reanálisis). Pruebas nuevas: `discrepancyService.test.ts` (2) y `useDiscrepancyAnalyzerStore.test.ts` (3). Frontend: 49 archivos / 353 pruebas; Rust: 46. Queda en `[Unreleased]` hasta la próxima publicación.

---

## 2. Actualizar cuando

- Se tome una nueva decisión técnica, de arquitectura o de diseño de interfaz.
- Una decisión previa sea reemplazada (marcar como `OBSOLETA` e indicar cuál la sustituye).
