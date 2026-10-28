# 📜 Lineamientos Maestros y Reglas del Proyecto: KumbiaTag
> **Documento Canónico de Gobernanza, Decisiones de Arquitectura, Estándares de Código y Protocolos de Desarrollo**  
> *Referencia obligatoria y vinculante para todos los desarrolladores humanos y agentes de Inteligencia Artificial (Antigravity, Claude, Cursor, Copilot, ChatGPT).*

---

## 1. 🔄 Regla de Documentación Viva y Organización de Archivos (Mandatoria)

1. **Actualización Inmediata y Continua:**
   * De ahora en adelante, **cada vez que se implemente un cambio, se tome una nueva decisión técnica, se ajuste el diseño visual, se optimice el rendimiento o se agregue/elimine una funcionalidad**, se **DEBEN actualizar de inmediato los archivos `.md` correspondientes** en la carpeta `docs/` para que la documentación nunca quede obsoleta ni desfasada de la realidad del código fuente.
2. **Centralización Canónica en `docs/`:**
   * **Todos los documentos de especificación, manuales, guías y bitácoras deben residir exclusivamente dentro del directorio `docs/`**.
   * Queda estrictamente prohibido dejar archivos `.md` dispersos, duplicados o "volando" en el directorio raíz o en subcarpetas arbitrarias. El único archivo markdown permitido en la raíz del proyecto es el `README.md` de bienvenida y navegación.
3. **Fusión Anti-Duplicados:**
   * Cuando dos o más documentos traten sobre la misma temática o módulo, **deben fusionarse** integrando la información complementaria de uno sobre otro, eliminando redundancias y manteniendo un único documento maestro representativo.

---

## 2. 🚀 Reglas de Git y Flujo de Trabajo Continuo ([`git-rules.md`](./git-rules.md))

El ciclo de desarrollo en KumbiaTag es estrictamente **atómico, continuo y secuencial**:

```mermaid
flowchart LR
    A["1. Modificación / Verificación\n(Build & Tests del cambio)"] --> B["2. git status / git diff\n(Revisar archivos del cambio)"]
    B --> C["3. git add <archivos>\n(Staging selectivo)"]
    C --> D["4. git commit -m\n(Mensaje convencional del cambio)"]
    D --> E["5. git push\n(Publicación inmediata)"]
    E --> F["6. Siguiente cambio..."]
```

1. **Un commit por cada cambio terminado:**
   * Cada tarea, fix, refactorización o funcionalidad completada debe cerrarse de inmediato con su respectivo commit y push.
   * **Prohibido acumular múltiples requerimientos heterogéneos en un solo commit.**
2. **Verificación Previa Obligatoria:**
   * Antes de cada commit, es mandatorio comprobar que el proyecto compila limpiamente:
     * Frontend: `npm run build` (0 errores de TypeScript y empaquetado Vite).
     * Backend: `cargo check --manifest-path src-tauri/Cargo.toml` (0 errores en crates de Rust).
3. **Convención de Commits (Conventional Commits en Español):**
   * Estructura: `<tipo>(<alcance_opcional>): <descripción concisa en minúsculas sin punto final>`.
   * Idioma: **Español**, en tiempo presente o infinitivo (ej. `feat(ui): agregar botones de seleccion masiva`, `fix(tags): persistir bpm analizado en archivos fisicos`).
   * Tipos permitidos: `feat:`, `fix:`, `docs:`, `refactor:`, `perf:`, `test:`, `style:`, `chore:`.
   * Prohibido incluir tags automáticos o no solicitados tipo `Co-Authored-By`.
4. **Protección de Ramas y Secretos:**
   * Prohibido el uso de flags destructivos (`--force`, `-f`) sobre ramas protegidas (`main`, `master`).
   * Prohibido commitear archivos de credenciales, secretos, llaves de API o entornos (`.env*`, `.pem`).
5. **Ramas para Experimentación UI/UX:**
   * Cada iteración de diseño visual se preserva en su propia rama (`prueba-uiux`, `prueba-uiux2`, `prueba-uiux3`, `prueba-uiux4`), fusionándose a `main` únicamente tras validación y aprobación final del usuario.

---

## 3. ⚡ Arquitectura Técnica y Rendimiento: Cero Congelamientos

KumbiaTag está concebido para gestionar bibliotecas de **10.000 a más de 50.000 canciones** en discos locales o unidades secundarias (`D:`, `F:`) sin congelar la ventana del sistema operativo:

1. **Desacoplamiento Estricto de Cómputo (Tokio vs. Rayon):**
   * **Tokio Async Runtime:** Reservado exclusivamente para operaciones de E/S no bloqueantes (escaneo recursivo de directorios, lectura/escritura de cabeceras en disco, peticiones HTTP).
   * **Rayon ThreadPool:** Reservado para procesamiento digital de señales (DSP) en paralelo con todos los núcleos de CPU (decodificación PCM con `symphonia`, cálculo de FFT y espectrogramas para BPM).
   * Comunicación no bloqueante entre Rayon y Tokio mediante canales `crossbeam-channel` y streaming continuo de eventos IPC a React (`load_library_stream`, `dsp-progress`).
2. **Virtualización Obligatoria en la Interfaz:**
   * Toda tabla o lista masiva debe implementarse obligatoriamente mediante `@tanstack/react-virtual`, renderizando en el DOM únicamente los nodos visibles en el viewport para garantizar **60 FPS sostenidos y consumo plano de memoria RAM**.
3. **Estándares Rigurosos de TypeScript (Cero `any`):**
   * Queda terminantemente prohibido el uso de `any`. Todos los tipos compartidos residen en [`src/types/bindings.ts`](../src/types/bindings.ts) o en módulos tipados de dominio.
4. **Estándares Rigurosos de Rust (Cero `unwrap` o `panic!` en IPC):**
   * Todo comando IPC expuesto al frontend debe retornar `Result<T, String>`, manejando cualquier error de archivo o E/S de forma segura y amigable sin abortar el proceso.

---

## 4. 🖼️ Gestión, Optimización y Guardado de Carátulas

1. **Prevención de Bloqueos por Imágenes Pesadas:**
   * **Problema identificado:** La inclusión de carátulas de 2048×2048 píxeles y más de 3 MB provocaba lentitud extrema y congelamiento del Explorador de Windows al abrir carpetas con álbumes editados.
   * **Solución y Regla:** Al incrustar o modificar carátulas, el sistema ejecuta una optimización y compresión automática de peso sin pérdida apreciable de nitidez (`imageOptimizer.ts`), garantizando tiempos de carga casi instantáneos en el explorador de archivos y reproductores.
2. **Botón Exclusivo de Guardado de Carátula:**
   * Se proporciona un botón independiente que permite guardar única y exclusivamente la carátula sin obligar a guardar ni sobreescribir el resto de las etiquetas de metadatos de texto de las pistas.
3. **Telemetría y Previsualización de Imagen (Icono de Ojo):**
   * El panel muestra los datos técnicos de la carátula: **Formato**, **Resolución (ancho × alto en px)** y **Peso formateado (KB/MB)**.
   * Dispone de un botón modal de visualización en tamaño real con zoom para inspeccionar la calidad gráfica antes de confirmar la asignación.

---

## 5. 🎤 Política de Letras de Canciones (Desactivación de Karaoke en Tiempo Real)

1. **Remoción de la Visualización en Tiempo Real:**
   * **Decisión técnica:** La funcionalidad interactiva de visualización de letras en tiempo real (Karaoke con auto-scroll y animaciones reactivas) fue eliminada de la aplicación porque sobrecargaba la GPU/CPU y causaba congelamientos severos en el PC.
2. **Preservación Documental:**
   * Toda la experiencia, bitácora de intentos y la auditoría técnica para una futura implementación nativa $100\%$ local y ultra-optimizada se preservan intactas en:
     * [`docs/05-letras-y-karaoke/karaoke.md`](../05-letras-y-karaoke/karaoke.md): Bitácora de auditoría y diagnóstico técnico.
3. **Persistencia Estática de Letras en Metadatos:**
   * La aplicación mantiene soporte completo para almacenar letras en las etiquetas de los archivos (`USLT` en ID3v2, Vorbis `LYRICS` en FLAC, `©lyr` en MP4).
   * **Indicador en Tabla y Carpetas:** Se muestra un símbolo distintivo y un contador en las carpetas que indica cuántos archivos contienen letras incrustadas (`has_lyrics`).
   * **Campo de Edición:** En el panel inspector, la casilla de texto de la letra se ubica de forma unificada al final del formulario.

---

## 6. 📝 Panel Inspector de Metadatos Unificado

1. **Formulario Continuo Sin Pestañas:**
   * Se eliminó la división entre pestaña "Principal" y pestaña "Extendido". Todos los campos de edición residen en un solo panel continuo, claro y accesible.
2. **Disposición Jerárquica de Campos:**
   * El campo **Catálogo** (`catalog_number`) se ubica estrictamente debajo del campo **Sello** (`publisher`).
   * El campo **Letra** (`lyrics`) se ubica de último en la sección inferior del panel.
3. **Progreso Visual de Guardado:**
   * El botón *Guardar Etiquetas* muestra en tiempo real el avance de la operación (ej. `Guardando 14 de 28 etiquetas...`) para certificar que el proceso está en marcha.
4. **Persistencia Física de BPM y Metadatos Analizados:**
   * Al guardar etiquetas (tanto para una sola pista como en edición por lote múltiple), el sistema garantiza la escritura física del BPM en el disco (`TBPM` en ID3v2, `BPM` en FLAC, `tmpo` en MP4 y `TBPM` en WMA), preservando los valores calculados individualmente para cada canción si el campo masivo no fue sobreescrito manualmente.

---

## 7. ⏱️ Análisis de BPM y Rueda de Camelot para DJs

1. **Análisis DSP Exclusivo para BPM:**
   * El botón y modal de análisis DSP en la barra superior ejecuta **únicamente la estimación de BPM** (Tempo) mediante flujo espectral y autocorrelación rítmica.
   * La columna y valor de **Camelot Key se preserva intacta** y no se sobreescribe durante el análisis DSP, permitiendo su introducción manual mediante herramientas especializadas para DJs (Virtual DJ, Mixed In Key).
2. **Paleta Oficial de Camelot Wheel (Estilo Virtual DJ):**
   * Los valores de la clave musical en la tabla y reproductor adoptan la codificación cromática oficial de la rueda de Camelot utilizada en Virtual DJ para identificación armónica visual instantánea.
3. **Animación Aislada:**
   * Durante el proceso de análisis, la animación de carga se proyecta de manera exclusiva sobre la columna de BPM, sin iluminar la columna de Camelot.

---

## 8. 🔍 Búsqueda Global y Controles Rápidos de Selección

1. **Barra de Búsqueda Omnipresente y Global:**
   * La barra de búsqueda en la pestaña Editor realiza coincidencias en tiempo real sobre **todas las columnas sin excepción**: Título, Cantante/Solista (`artist`), Grupo/Banda (`album_artist`), Director/Conductor, Compositor, Álbum, Sello Discográfico, Catálogo, Género, Año, BPM, Clave Camelot, Letra y Nombre de Archivo.
2. **Botones de Selección Masiva en Barra Superior:**
   * **Botón "Seleccionar todo":** Selecciona instantáneamente todas las canciones que coinciden con los filtros y la búsqueda activa en pantalla (`Ctrl+A`).
   * **Botón "Deseleccionar":** Limpia la selección por completo (`Esc`), mostrando un contador dinámico entre paréntesis con la cantidad de pistas seleccionadas en ese momento (ej. `Deseleccionar (28)`).

---

## 9. 🔎 Analizador de Discrepancias y Corrector Ortográfico

1. **Auditoría Fonográfica y Tipográfica:**
   * Herramienta especializada accesible desde la barra superior de herramientas para detectar variaciones ortográficas indeseadas, dobles espacios invisibles, disparidades de tildes y erratas (ej. *Cumbia Fuzz* vs. *Cumbia Fuzzz*, *Los Destellos* con dos espacios).
2. **Operación por Columnas:**
   * Permite evaluar de forma independiente las columnas críticas: Cantante, Grupo, Álbum, Género y Sello.
3. **Unificación Canónica y Selección Granular:**
   * Sugiere la versión más frecuente como canónica y permite escribir una nueva versión corregida manual.
   * Permite marcar y desmarcar de forma granular qué variantes específicas reemplazar y cuáles preservar intactas (útil para agrupaciones homónimas legítimas como *Los Mirlos* vs. *Los Mirtos*).
4. **Pila de Deshacer (Undo):**
   * Dispone de un botón de deshacer (*Undo*) con memoria histórica para revertir inmediatamente cualquier corrección accidental realizada en disco.

---

## 10. 🎨 Sistema de Diseño UI/UX: Modo Oscuro por Defecto y Modo Claro Armónico
> Consulta la especificación exhaustiva en [**`docs/03-diseno-uiux/diseño-estilo-logica-visual.md`**](../03-diseno-uiux/diseño-estilo-logica-visual.md).

1. **Modo Oscuro Canónico (Obsidian Glass & Hardware Maquinado):**
   * Es el tema por defecto de KumbiaTag. Inspirado en consolas de estudio de audio profesional y rack analógico con lienzo `#050505`, tarjetas `#0B0F12` y doble bisel táctil (*Double-Bezel*).
2. **Modo Claro de Alto Contraste:**
   * Soporte integral para alternar entre temas mediante el selector de sol/luna en la cabecera.
   * Superficies claras limpias (`#ffffff`, `#f8fafc`), bordes slate suaves (`#e2e8f0`) y tipografía oscura nítida (`#0f172a`), garantizando que **todas las ventanas emergentes (modales) se visualicen armónicas y sin bloques negros discordantes**.
3. **Barra Seleccionadora Amarillo Fluorescente:**
   * La fila activa en la tabla de pistas utiliza un resaltado amarillo fluorescente de alta visibilidad para que el usuario nunca pierda la orientación de qué casilla o fila está navegando.
4. **Diferenciación Cromática de Columnas:**
   * La columna de **Sello** y la columna de **Álbum** cuentan con estilos de color específicos para facilitar su lectura rápida en listas de miles de canciones.
5. **Ajuste Ergonómico y Ficha Editorial en Reproductor:**
   * El **número de pista** se muestra en tamaño grande en la esquina superior derecha del reproductor inmersivo con tipografía monoespaciada de catálogo (`font-mono font-black tracking-tighter`), preservando su color rosa coral (`#02`).
   * La **Ficha Editorial del Reproductor** conserva estrictamente su **paleta multicolor contrastada** (Cantante en cian `text-sky-400`, Álbum en violeta `text-purple-300`, Año en coral negrita `text-rose-400`, Sello en ámbar `text-amber-400` y Género en naranja `text-orange-400`), respetando la necesidad visual de asociar metadatos por color específico.

---

## 11. 🪗 Principios Fonográficos y Respeto al Soporte Físico

1. **Orden Canónico de Producción:**
   * La discografía y catálogo respetan el soporte físico original del prensaje:
     $$\text{LP (33 RPM)} \longrightarrow \text{Single (45 RPM)} \longrightarrow \text{EP} \longrightarrow \text{Cassette} \longrightarrow \text{CD}$$
   * Las canciones de sencillos de 45 RPM mantienen su asociación inseparable a su **Lado A** y **Lado B**.
2. **Desambiguación Grupo vs. Cantante:**
   * Se distingue con rigor histórico la agrupación orquestal titular (`artist`) del vocalista solista líder (`album_artist`), evitando la fusión indebida de álbumes homónimos grabados por un mismo cantante en sellos o bandas distintas.
3. **Insignias Cromáticas Universales (`FormatBadge`):**
   * Toda la interfaz estandariza los formatos de audio con colores universales inmutables: FLAC Dorado, WAV Púrpura, MP3 Azul, M4A/AAC Verde Esmeralda, OGG Naranja, AIFF Cyan, WMA Rojo y OPUS Turquesa.

---

## 12. 📊 Resumen Ejecutivo de Lineamientos del Proyecto

La siguiente tabla resume los lineamientos mandatorios de KumbiaTag para consulta rápida:

| Área | Regla Canónica | Impacto / Beneficio |
| :--- | :--- | :--- |
| **Documentación** | **Docs-as-Code en `docs/`:** Prohibidos `.md` en raíz (salvo `README.md`). Todo cambio de código o decisión exige actualizar su `.md` en `docs/`. | Cero obsolescencia técnica; trazabilidad total para ingenieros y LLMs. |
| **Git Workflow** | Un commit por cambio terminado, en español convencional, verificado con `npm run build` y `cargo check`, push inmediato a `main`. | Historial atómico, limpio y reversible sin romper la rama principal. |
| **Rendimiento** | Desacoplamiento Tokio (I/O streaming) vs Rayon (DSP multihilo) + Virtualización React obligatoria. | Biblioteca de 50.000 pistas fluida a 60 FPS sin congelar la interfaz. |
| **Carátulas** | Optimización automática de peso/resolución + botón de guardado independiente de carátula + visor HD. | Evita colapsos de memoria y congelamiento de carpetas en Windows Explorer. |
| **Karaoke** | Visualización en tiempo real retirada de la app. Metadatos de letras se mantienen con indicador `has_lyrics` y campo en inspector. | Elimina sobrecarga de CPU/GPU garantizando estabilidad absoluta. |
| **Inspector** | Formulario unificado sin pestañas: Sello $\rightarrow$ Catálogo $\rightarrow$ Letra. Barra de progreso en guardado. | Edición rápida, sin clicks innecesarios y con visibilidad de avance. |
| **BPM & Camelot** | Análisis DSP exclusivo de BPM. Clave Camelot manual con paleta de color de Virtual DJ. | Preserva asignaciones DJ profesionales y evita sobreescritura accidental. |
| **Búsqueda** | Búsqueda global que filtra simultáneamente todas las columnas de la tabla. | Encuentra pistas al instante por cantante, director, sello o matriz. |
| **Selección** | Botones superiores para *Seleccionar todo* (sincronizado) y *Deseleccionar* (con contador). | Control rápido de selecciones masivas con un solo clic. |
| **Discrepancias** | Auditoría ortográfica y tipográfica por columna con unificación canónica y botón de Deshacer (*Undo*). | Catálogo fonográfico uniforme sin dobles espacios, erratas ni tildes perdidas. |
| **UI / Temas** | Modo Oscuro por defecto (*Hardware Maquinado*) + Modo Claro integral + fila amarillo fluorescente + ficha editorial multicolor en reproductor. | Ergonomía visual de nivel profesional para largas sesiones de trabajo y rápida asociación mnemotécnica. |
| **Fonografía** | LP $\rightarrow$ 45 RPM $\rightarrow$ EP $\rightarrow$ Cassette $\rightarrow$ CD. Desambiguación Grupo vs. Cantante. | Preservación fidedigna de la historia material de la cumbia peruana y latina. |
| **Telemetría y Rendimiento** | Protocolo de medición (`protocolo-medicion-rendimiento.md`), panel de profiler (`Ctrl+Shift+P`), A/B testing y constancia documental (`resultados-rendimiento-PC.md` y `resultados-rendimiento-laptop.md`). | Medición empírica y diagnóstico certero de hardware sin degradar la compilación estándar de producción. |
