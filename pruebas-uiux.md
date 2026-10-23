# 🎨 Guía Maestra de Pruebas UI/UX y Arquetipos Visuales — Kumbia Tag

> **Documento de Contexto y Reglas de Desarrollo UI/UX para Pair Programming con Agentes de IA.**  
> Este documento contiene el propósito, las reglas de ramificación en Git y el detalle íntegro y sin reducciones de los 4 arquetipos visuales y de experiencia de usuario diseñados para definir la **apariencia universal de Kumbia Tag** (App Shell, superficies, materiales, tipografía, bordes y microinteracciones).

---

## 1. 📌 ¿Qué se está haciendo en este proceso?

Se está explorando y evaluando visual y funcionalmente la dirección estética definitiva de **Kumbia Tag (Modern Audio Tagger & DJ Analyzer)**.  
Para evitar cambios superficiales o sesgos hacia temas oscuros genéricos, se han definido **4 arquetipos de diseño completamente contrastantes**, inspirados en equipos de audio profesional, hardware analógico, tipografía suiza y cabinas de DJ.

Cada opción se implementará y probará una por una para evaluar su ergonomía, escaneabilidad de datos masivos y sensación háptica en tiempo real.

---

## 2. 🌿 Regla Obligatoria de Ramas en Git

Para garantizar la independencia de cada prueba, poder alternar entre ellas en cualquier PC y evitar mezclar código entre variantes:

* **Opción 1:** Queda alojada en la rama 👉 `prueba-uiux`
* **Opción 2:** Se implementará en una nueva rama 👉 `prueba-uiux2` (creada a partir de la rama limpia o base)
* **Opción 3:** Se implementará en una nueva rama 👉 `prueba-uiux3`
* **Opción 4:** Se implementará en una nueva rama 👉 `prueba-uiux4`

> **Instrucción para el Agente en otro PC:**  
> Cuando el usuario solicite probar una opción específica, debes hacer checkout a la rama correspondiente (ej. `git checkout prueba-uiux2`). No mezcles estilos de una opción con otra. Una vez que el usuario elija la opción definitiva, esa rama se integrará a `main`.

---

## 3. 📐 Las 4 Opciones de Arquetipos Visuales (Detalle Íntegro)

---

### 💎 Opción 1: Hardware Maquinado & Obsidian Glass
**(Estilo Apple Pro / Linear / Consola de Lujo de Silicon Valley)**  
*Rama asignada:* `prueba-uiux`

```text
┌────────────────────────────────────────────────────────────────────────┐
│ [●] KumbiaTag    [ 📝 Editor ]  [ 🧭 Explorador ]  [ 🎧 Reproductor ]  │ <- Isla pulida
├────────────────────────────────────────────────────────────────────────┤
│ [📁 Examinar] [🔄] F:\Musica\... ░░ [Audio: TODOS | FLAC (10)] [Fotos] │ <- Chasis biselado
├────────────────────────────────────────────────────────────────────────┤
│  #  │ TÍTULO             │ ARTISTA           │ BPM  │ KEY │ CALIDAD    │ <- Filas con
│  01 │ Cariñito           │ Los Hijos del Sol │ 96.0 │ 8A  │ FLAC 24bit │    micro-reflejos
│  02 │ La Danza de los... │ Juaneco y su Combo│ 104. │ 5A  │ MP3 320k   │    al hover
├────────────────────────────────────────────────────────────────────────┤
│ [▶] Cariñito · Los Hijos... [───────●───────] 🔊 [───●] ∿∿∿ [⭐⭐⭐⭐⭐] │ <- Dock flotante
└────────────────────────────────────────────────────────────────────────┘
```

#### 1. Filosofía Visual y Sensación Háptica
* **Sensación:** Un objeto de hardware de precisión tallado en un solo bloque de aluminio negro mate con paneles de cristal ahumado oscurecido (Obsidian). Se siente como usar una aplicación interna desarrollada por Apple para sus ingenieros de audio en Cupertino.
* **Micro-Háptica:** Al presionar un botón o cambiar de pestaña, no hay un simple cambio de color: la superficie se deprime levemente (`active:scale-[0.985]`), los bordes reflejan un destello especular superior de 1px simulando incidencia de luz cenital, y los paneles flotan con sombras ambientales ultra-difusas de radio amplio.

#### 2. Paleta de Color Exacta
* **Lienzo / Fondo Base:** `#050505` (Negro OLED absoluto profundo).
* **Superficie de Tarjetas / Paneles:** `#0B0F12` con micro-transparencia y `backdrop-blur-xl`.
* **Arquitectura de Bordes (Double-Bezel):**
  * **Bisel Exterior:** `rgba(255, 255, 255, 0.07)` (hairline de 1px).
  * **Bisel Interior (Incrustado):** `inset 0 1px 0 rgba(255, 255, 255, 0.12)` (crea el filo biselado de hardware maquinado).
* **Acentos:** Verde Esmeralda joya (`#34D399`) para estados activos y Cyan glacial (`#38BDF8`) para selecciones.
* **Jerarquía de Texto:**
  * **Primario:** `#F8FAFC` (Blanco puro satinado).
  * **Secundario:** `#94A3B8` (Gris platino).
  * **Terciario / Metadatos:** `#64748B` (Grafito tenue).

#### 3. Sistema Tipográfico
* **UI & Titulares:** `Geist Sans` o `Plus Jakarta Sans` (pesos 500 y 600, tracking negativo `-0.02em`).
* **Metadatos Técnicos (BPM, Key, Formato):** `Geist Mono` o `SF Mono` en minúsculas y mayúsculas técnicas con espaciado uniforme tabular (`font-feature-settings: 'tnum'`).

#### 4. Tratamiento del Shell (Cabecera y Reproductor)
* **Barra Superior (2 Renglones):**
  * *Renglón 1:* Flota como una barra de consola suspendida. El logo de KumbiaTag se aloja en una cápsula con efecto cristal. Las 3 pestañas principales funcionan como botones táctiles fresados: la pestaña activa adquiere un fondo `#122027` con borde iluminado en verde esmeralda y brillo interior.
  * *Renglón 2:* Banda continua en aluminio oscuro `#090D0F` delimitada por dos finas líneas horizontales de 1px. Los filtros de formato son pastillas ovaladas (pills) encajadas en hendiduras del chasis.
* **Reproductor Inferior Permanente:**
  * Se comporta como una consola analógica integrada con borde biselado superior continuo. La barra de progreso de reproducción tiene un grosor fino de 3px con un cabezal de aguja circular iluminado que destella suavemente.

#### 5. Tabla Virtualizada y Paneles Laterales
* **Filas:** Altura calibrada de 32px para densidad profesional. La fila seleccionada tiene un degradado horizontal ultra-sutil que inicia con un acento esmeralda de 2px a la izquierda.
* **Columnas:** Separadores verticales casi invisibles (`border-white/[0.04]`) que solo se hacen evidentes al pasar el cursor para redimensionar.
* **Inspector Lateral:** Panel encajado (recessed dock) con fondo `#080B0D` que parece estar 2mm más profundo que la tabla principal.

---

### 🎛️ Opción 2: Tactical Telemetry & Studio Rack
**(Estilo Brutalismo Industrial / Teenage Engineering / Rack Analógico de DJ)**  
*Rama asignada:* `prueba-uiux2`

```text
┌────────────────────────────────────────────────────────────────────────┐
│ [REC:01] KUMBIA_TAG // [01:EDITOR] [02:EXPLORER] [03:PLAYER] // V:0.1  │ <- Telemetría pura
├────────────────────────────────────────────────────────────────────────┤
│ [OPEN_DIR] [RELOAD] PATH: F:\Musica\... | FMT:[ALL:12][FLAC:10][MP3:2] │ <- Retícula de 1px
├────────────────────────────────────────────────────────────────────────┤
│ INDEX │ TRACK_TITLE        │ ARTIST_SOLO      │ BPM     │ KEY │ FORMAT │ <- Encabezados
│ 0001  │ CARIÑITO           │ LOS HIJOS DEL SOL│ 096.00  │ 08A │ FLAC   │    monoespaciados
│ 0002  │ LA DANZA DE LOS... │ JUANECO Y SU C...│ 104.20  │ 05A │ MP3    │    en caja alta
├────────────────────────────────────────────────────────────────────────┤
│ [▶ PLAY] [|| PAUSE] TRACK_01 [========|=======] TIME:02:45/03:12 [96%] │ <- Rack mecánico
└────────────────────────────────────────────────────────────────────────┘
```

#### 1. Filosofía Visual y Sensación Háptica
* **Sensación:** Un sintetizador de hardware militar o un módulo de rack de estudio de masterización (como un Teenage Engineering OP-1 o equipo analógico API Audio). Desecha por completo las curvas y las transparencias en favor de ángulos rectos de 90° exactos, tornillos visibles, líneas de cota de ingeniería y absoluta rigidez estructural.
* **Micro-Háptica:** Cero transiciones suaves de opacidad. La interactividad es mecánica e inmediata: los botones se "hunden" 1 píxel hacia abajo al hacer clic (`active:translate-y-[1px]`), con bordes sólidos de alto contraste y retroalimentación auditiva/visual instantánea.

#### 2. Paleta de Color Exacta
* **Lienzo / Chasis Base:** `#0E1012` (Gris blindaje de acero pavonado mate).
* **Superficies Secundarias:** `#16191D` (Bloques mecánicos modulares).
* **Retícula y Separadores:** `#2B3038` (Líneas divisorias técnicas continuas de 1px exacto; cero sombras).
* **Acentos Primarios:**
  * **Alerta / Acción Principal:** Rojo Hazard Aeronáutico (`#FF3B30`).
  * **Telemetría de Audio:** Verde Fósforo CRT (`#39FF14`) o Blanco Fósforo (`#E5E7EB`).
  * **Tonalidad Musical:** Ámbar Industrial (`#FF9500`).
* **Textos:**
  * **Lecturas de datos:** `#FFFFFF` (100% contraste, caja alta obligatoria).
  * **Etiquetas de campo:** `#6B7280` (Gris serigrafiado industrial).

#### 3. Sistema Tipográfico
* **UI & Estructura:** `IBM Plex Mono` o `JetBrains Mono` (utilizado universalmente para botones, encabezados, títulos y menús, en mayúsculas sostenidas con tracking amplio `0.06em`).
* **Metadatos y Lecturas Numéricas:** Tipografía de matriz de puntos o monospace ultra-técnica con ceros tachados (`Ø`).

#### 4. Tratamiento del Shell (Cabecera y Reproductor)
* **Barra Superior (2 Renglones):**
  * Los dos renglones forman una cuadrícula cartesiana con líneas de unión cruzadas (`+` en cada intersección).
  * Los botones son teclas físicas con bordes sólidos y esquinas cuadradas (`rounded-none`). Las pestañas muestran códigos de módulo: `[01 // EDITOR]`, `[02 // EXPLORER]`, `[03 // PLAYER]`.
* **Reproductor Inferior Permanente:**
  * Diseño de panel frontal de rack analógico de 19 pulgadas. La barra de progreso es un potenciómetro lineal segmentado en bloques técnicos de 2px con gaps milimétricos.
  * Los indicadores de tiempo y volumen son displays tipo medidor digital de estado sólido.

#### 5. Tabla Virtualizada y Paneles Laterales
* **Filas:** Separadas por líneas punteadas o continuas estilo cuadrícula de hoja de cálculo militar. La alternancia de filas utiliza dos tonos de gris acero (`#0E1012` y `#14171A`).
* **Celdas de Datos:** Los campos BPM y Key aparecen encuadrados entre corchetes mecánicos: `[ 096.0 BPM ]`, `[ 08A // Am ]`.
* **Inspector Lateral:** Estructurado como un panel de configuración técnica con etiquetas en mayúsculas a la izquierda y valores enmarcados en cajas de texto angulares a la derecha.

---

### 🏛️ Opción 3: Swiss Precision & Audio Archivist
**(Estilo Minimalismo Suizo / Archivo Fonográfico de Museo)**  
*Rama asignada:* `prueba-uiux3`

```text
┌────────────────────────────────────────────────────────────────────────┐
│  Kumbia Tag — Fonoteca   /   Editor   —   Explorador   —   Reproductor │ <- Elegancia editorial
├────────────────────────────────────────────────────────────────────────┤
│  Examinar directorio    F:\Musica\Cumbia...     Filtro: Todos · FLAC   │ <- Tipografía pura
├────────────────────────────────────────────────────────────────────────┤
│  Pista  Título               Intérprete          BPM    Tono   Formato │ <- Cero cajas pesadas,
│  01     Cariñito             Los Hijos del Sol   96.0   8A     FLAC    │    máxima pureza de
│  02     La Danza de los M... Juaneco y su Combo  104.2  5A     MP3     │    líneas tipográficas
├────────────────────────────────────────────────────────────────────────┤
│  ▶  Cariñito — Los Hijos del Sol       02:45 ───────── 03:12       Vol │ <- Minimalismo puro
└────────────────────────────────────────────────────────────────────────┘
```

#### 1. Filosofía Visual y Sensación Háptica
* **Sensación:** La sobriedad y pureza de un archivo histórico nacional o la documentación de Dieter Rams para Braun. El diseño renuncia a cualquier adorno digital, degradado o sombra efectista; la belleza radica en las proporciones áureas, el ritmo del espacio negativo y la pureza de la tipografía sans-serif.
* **Micro-Háptica:** La interacción es silenciosa y calmada. Los cambios de estado no llaman la atención sobre sí mismos; una fina línea de 1px o un sutil cambio tonal de negro a gris carbón indica el foco. Ideal para jornadas maratónicas de catalogación donde el usuario no quiere fatiga visual.

#### 2. Paleta de Color Exacta
* **Lienzo Principal:** `#0F0F10` (Negro carbón mate / grafito prensado).
* **Superficies de Contenedores:** `#171719` (Gris basalto neutro).
* **Líneas Divisorias:** `#262629` (Líneas de 1px finísimas, tono pelo de navaja).
* **Acentos:**
  * **Acento Único:** Amarillo Ocre de Archivo / Tinta de Catálogo (`#D97706`) o Blanco Tiza (`#F4F4F5`).
  * Sin colores estridentes: el color verdadero proviene exclusivamente de las carátulas de los discos expuestas como obras de arte en miniatura.
* **Jerarquía de Texto:**
  * **Título y datos primarios:** `#EDEDEE` (Blanco pergamino mate).
  * **Datos secundarios:** `#A1A1AA` (Gris cemento neutro).
  * **Rótulos estructurales:** `#71717A` (Gris plomo en caja baja/alta con máxima legibilidad).

#### 3. Sistema Tipográfico
* **UI & Titulares:** `Neue Haas Grotesk`, `Helvetica Now Display` o `Switzer` (elegancia suiza internacional, ritmo vertical impecable).
* **Metadatos y Números:** `SF Mono` o `Geist Mono` con tabulación estricta y proporciones suizas.

#### 4. Tratamiento del Shell (Cabecera y Reproductor)
* **Barra Superior (2 Renglones):**
  * *Renglón 1:* Composición editorial de izquierda a derecha. Logotipo minimalista en caja de texto refinada. Las pestañas no son botones con fondo, sino enlaces tipográficos de precisión con una sutil línea inferior indicadora cuando están activas.
  * *Renglón 2:* Completamente despejado, con textos explicativos sobrios: `Carpeta actual: F:\Musica\...` y selectores de formato discretos pero inmediatos.
* **Reproductor Inferior Permanente:**
  * Un diseño despojado de parafernalia. Una línea continua de horizonte de 1px separa la tabla del reproductor. Controles tipográficos y geométricos mínimos, con un cursor de aguja ultra-fino para el progreso del audio.

#### 5. Tabla Virtualizada y Paneles Laterales
* **Filas:** Espaciadas generosamente (34px de altura) con una respiración visual perfecta. La selección se indica mediante una sutil película de fondo gris carbón (`#202024`) sin bordes de colores llamativos.
* **Carátulas:** Renderizadas con bordes de 90° nítidos y un marco micro-fino de 1px en `#2A2A2E`, como fichas catalográficas de un museo.
* **Inspector Lateral:** Distribución tipo formulario de catalogación suizo, con rótulos en gris claro colocados encima de cada campo de edición en lugar de apiñados a la izquierda.

---

### 🎧 Opción 4: Darkroom Cyber-Deck
**(Estilo Cuarto Oscuro Audiófilo / Cabina DJ Contemporánea)**  
*Rama asignada:* `prueba-uiux4`

```text
┌────────────────────────────────────────────────────────────────────────┐
│ ◒ KUMBIA TAG    [ 📝 Editor ]   [ 🧭 Explorador ]   [ 🎧 Reproductor ] │ <- Cabina nocturna
├────────────────────────────────────────────────────────────────────────┤
│ [📁 Examinar] [↻] 📁 F:\Musica\... │ 🎚️ FMT: [TODOS] [FLAC] [MP3]      │ <- Contraste OLED
├────────────────────────────────────────────────────────────────────────┤
│  01 │ Cariñito            │ Los Hijos del Sol  │ 96.0 BPM │ 8A (Am)    │ <- Indicadores de
│  02 │ La Danza de los ... │ Juaneco y su Combo │ 104. BPM │ 5A (C)     │    fósforo ámbar/verde
├────────────────────────────────────────────────────────────────────────┤
│ [▶] Cariñito · Los Hijos... [======●───────] ∿∿∿∿∿ 🔊 [──●] [44.1kHz]  │ <- Vúmetro reactivo
└────────────────────────────────────────────────────────────────────────┘
```

#### 1. Filosofía Visual y Sensación Háptica
* **Sensación:** La atmósfera inmersiva de una cabina de DJ profesional en plena noche, o el panel de instrumentos de un amplificador de válvulas de alta fidelidad (McIntosh / Pioneer DJ CDJ-3000). Fondo negro mate antideslumbrante con elementos clave iluminados por un brillo fosforescente controlado que cobra vida con el audio.
* **Micro-Háptica:** Los elementos tienen una sutil vibración luminosa (glow amortiguado) cuando están activos. Al reproducir audio, el ecualizador y los medidores reaccionan dinámicamente en tiempo real; los selectores táctiles tienen una respuesta suave pero de alto contraste luminotécnico.

#### 2. Paleta de Color Exacta
* **Lienzo Base:** `#080A0C` (Negro cianuro ultra-profundo, reduce la fatiga visual nocturna).
* **Superficies y Tarjetas:** `#0F1318` (Gris abisal con tonalidad nocturna azulada).
* **Bordes y Divisiones:** `#1C232C` con acentos de luz en `rgba(52, 211, 153, 0.2)`.
* **Acentos Primarios:**
  * **Verde Neón Radioactivo / Esmeralda DJ:** `#10B981` / `#34D399` (para estados de reproducción, Play, BPM).
  * **Ámbar Válvula / Disco de Oro:** `#F59E0B` (para la rueda Camelot, advertencias y vinilo).
  * **Azul Índigo Cabina:** `#3B82F6` (para selecciones activas y drag-and-drop).
* **Textos:**
  * **Primario:** `#F1F5F9` (Blanco hielo).
  * **Secundario:** `#94A3B8` (Gris azulado).
  * **Indicadores de estado:** Acentos de color luminiscente con sombra difusa (`drop-shadow-[0_0_8px_rgba(16,185,129,0.3)]`).

#### 3. Sistema Tipográfico
* **UI & Menús:** `Plus Jakarta Sans` o `Inter Display` (moderno, geométrico, con curvas limpias y legibilidad a distancia).
* **Lectura de Telemetría (BPM / Key):** `JetBrains Mono` con numeración tabular y símbolos alfanuméricos claros que imitan las pantallas OLED de los mixers Pioneer.

#### 4. Tratamiento del Shell (Cabecera y Reproductor)
* **Barra Superior (2 Renglones):**
  * *Renglón 1:* Marco oscuro de bajo perfil. Las pestañas parecen pulsadores retroiluminados de una mesa de mezclas: cuando la música suena, la pestaña "Reproductor" parpadea rítmicamente con un LED esmeralda.
  * *Renglón 2:* Barra de control rápida con filtros en cápsulas de contorno luminoso que indican la cantidad de archivos disponibles en verde fósforo.
* **Reproductor Inferior Permanente:**
  * El protagonista indiscutible. La barra de progreso de audio incorpora una mini-onda de forma (waveform) o barra reactiva, flanqueada por un vúmetro estéreo activo y medidor de calidad (`FLAC 24-bit / 96kHz`).

#### 5. Tabla Virtualizada y Paneles Laterales
* **Filas:** Líneas limpias con efecto glow ultra-tenue en la fila que se está reproduciendo actualmente. Los BPM y las Tonalidades (8A, 5A) tienen pequeños chips redondeados con colores según la rueda armónica Camelot (tonos cálidos y fríos para mezclas armónicas).
* **Inspector Lateral:** Con diseño ergonómico de rack de efectos de cabina DJ, con carátula destacada con iluminación ambiental proyectada por detrás (ambient backlight effect).

---

## 4. 🏆 Decisión Final y Estado de Integración

* **Arquetipo Seleccionado:** **Opción 1: Hardware Maquinado & Obsidian Glass**
* **Módulo Integrado:** **Explorador de Biblioteca Local (MusicBee Split 3-Col, Memoria de Reproducción SQLite/Local y Motor de Voces Similares Offline)**
* **Fecha de Integración:** 23 de octubre de 2026
* **Rama Destino:** `main` (merge completado y verificado con `npm run build`)
* **Estado del Repositorio:** Consolidación final completada. Todas las ramas experimentales y de prueba fueron integradas a `main` y eliminadas tanto local como remotamente para mantener el repositorio limpio y unificado en una sola rama canónica.

