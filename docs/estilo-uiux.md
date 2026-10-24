# 🎨 KumbiaTag // Manual de Identidad Visual & Sistema de Diseño UI/UX
> **CLASIFICACIÓN:** `GUÍA DE ESTILO OFICIAL // DESIGN SYSTEM CANÓNICO`  
> **CONCEPTO NARRATIVO:** `HARDWARE MAQUINADO & OBSIDIAN GLASS (CONSOLA DE AUDIO DE PRECISIÓN)`  
> **APLICACIÓN:** `KUMBIA TAG (MODERN AUDIO TAGGER & DJ ANALYZER - MATA)`

---

## 1. 🏛️ Filosofía y Concepto Narrativo

### 1.1. La Identidad: «Hardware Maquinado & Obsidian Glass»
La interfaz de **KumbiaTag** rechaza radicalmente las plantillas web genéricas ("AI-slop"), las tarjetas infladas con bordes morados y los fondos de cristal lechoso sin contraste.

El universo visual emula **un equipo de estudio de audio profesional y una consola de alta gama de Silicon Valley tallada en un solo bloque de aluminio negro mate anodizado con paneles de cristal ahumado oscurecido (Obsidian Glass)**. Cada botón se siente como un pulsador táctil fresado por control numérico (CNC), cada medidor es un instrumento de peritaje acústico calibrado y cada indicador lumínico simula la incandescencia sutil de un LED de estudio.

```
┌────────────────────────────────────────────────────────────────────────┐
│ [●] KumbiaTag    [ 📝 Editor ]  [ 🧭 Explorador ]  [ 🎧 Reproductor ]  │ <- Isla Maquinada
├────────────────────────────────────────────────────────────────────────┤
│ [📁 Examinar] [🔄] F:\Musica\... ░░ [Audio: TODOS | FLAC (10)] [Fotos] │ <- Chasis Biselado
├────────────────────────────────────────────────────────────────────────┤
│  #  │ TÍTULO             │ ARTISTA           │ BPM  │ KEY │ CALIDAD    │ <- Filas con
│  01 │ Cariñito           │ Los Hijos del Sol │ 96.0 │ 8A  │ FLAC 24bit │    micro-reflejos
│  02 │ La Danza de los... │ Juaneco y su Combo│ 104. │ 5A  │ MP3 320k   │    al hover
├────────────────────────────────────────────────────────────────────────┤
│ [▶] Cariñito · Los Hijos... [───────●───────] 🔊 [───●] ∿∿∿ [⭐⭐⭐⭐⭐] │ <- Consola MusicBee
└────────────────────────────────────────────────────────────────────────┘
```

### 1.2. Principios Rectores de Interfaz:
1. **Sensación Háptica y Presión Mecánica:**
   Al hacer clic o alternar controles, los elementos no se limitan a un cambio de color: la superficie se deprime sutilmente (`active:scale-[0.96]`), simulando el recorrido físico de un pulsador de hardware de audio.
2. **Arquitectura de Doble Bisel (Double-Bezel):**
   Los paneles principales no usan sombras genéricas; utilizan un borde exterior milimétrico `border border-white/[0.08]` combinado con un bisel interior especular `inset 0 1px 0 rgba(255, 255, 255, 0.12)` que simula la incidencia de luz cenital sobre un borde maquinado.
3. **Suelo Tipográfico Mínimo de 10.5px:**
   Prohibición absoluta de textos ilegibles (`text-[8px]`, `text-[9px]`). Todo badge técnico o valor de BPM tiene como límite inferior `text-[10.5px] font-mono font-bold`.
4. **Cero Fondos Grises Lavados:**
   El fondo base es negro OLED absoluto (`#050505`), garantizando que el contraste de las carátulas de vinilo y los textos resalte con máxima profundidad.

---

## 2. 🎨 Paleta Cromática Canónica y Tokens CSS

La paleta está calibrada para ofrecer el máximo confort visual en sesiones prolongadas de catalogación y mezclas nocturnas:

| Muestra | Nombre Conceptual | Código Hex | Clases Tailwind | Rol Semántico & Uso Estricto |
| :---: | :--- | :--- | :--- | :--- |
| ![#050505](https://via.placeholder.com/20/050505/FFFFFF?text=+) | **Negro OLED Absoluto** | `#050505` | `bg-[#050505]` | **Lienzo y fondo base de la aplicación.** Nunca usar grises claros o blancos de fondo. |
| ![#0B0F12](https://via.placeholder.com/20/0B0F12/FFFFFF?text=+) | **Obsidian Glass Chasis** | `#0B0F12` | `bg-[#0B0F12]/95` | **Superficie de tarjetas, paneles y barras** con `backdrop-blur-2xl`. |
| ![#34D399](https://via.placeholder.com/20/34D399/000000?text=+) | **Verde Esmeralda Joya** | `#34D399` | `text-emerald-400` | **Acento primario**. Botón Play maquinado, pestañas activas, nombre del Grupo y barras neón. |
| ![#38BDF8](https://via.placeholder.com/20/38BDF8/000000?text=+) | **Cyan Glacial** | `#38BDF8` | `text-sky-400` | **Acento secundario**. Cantante solista (`album_artist`), selecciones de pista y enlaces. |
| ![#F59E0B](https://via.placeholder.com/20/F59E0B/000000?text=+) | **Oro Puro / Ámbar** | `#F59E0B` | `text-amber-400` | **Calificación de 5 estrellas**, valores de BPM, formato FLAC y sellos de calidad. |
| ![#A855F7](https://via.placeholder.com/20/A855F7/FFFFFF?text=+) | **Púrpura Neón** | `#A855F7` | `text-purple-400` | Formato WAV sin compresión, badges de género musical (`Cumbia Peruana`, `Chicha`). |
| ![#EF4444](https://via.placeholder.com/20/EF4444/FFFFFF?text=+) | **Rojo Carmín** | `#EF4444` | `text-rose-400` | Botón Stop, tiempo restante de canción (`-MM:SS`) y alertas de sobreescritura. |
| ![#F8FAFC](https://via.placeholder.com/20/F8FAFC/000000?text=+) | **Blanco Satinado** | `#F8FAFC` | `text-white` | **Títulos de canciones**, encabezados de paneles y texto de máxima jerarquía. |
| ![#94A3B8](https://via.placeholder.com/20/94A3B8/FFFFFF?text=+) | **Gris Platino** | `#94A3B8` | `text-slate-400` | Metadatos secundarios, nombres de álbum en cursiva suave y etiquetas de cabecera. |

---

## 3. 🏷️ Sistema Cromático Universal de Formatos (`FormatBadge`)

Cada formato de audio tiene asignada una identidad cromática estricta en toda la suite (Editor, Inspector, Explorador y Reproductor):

```mermaid
flowchart LR
    FLAC["FLAC\n(Oro / Amber)\nLossless 24-bit"] --- WAV["WAV\n(Púrpura / Violeta)\nLinear PCM"]
    WAV --- MP3["MP3\n(Azul Eléctrico)\nMPEG Audio"]
    MP3 --- M4A["M4A / AAC\n(Verde Esmeralda)\nApple Audio"]
    M4A --- OGG["OGG\n(Naranja Cálido)\nVorbis"]
    OGG --- AIFF["AIFF\n(Cyan Glacial)\nApple Lossless"]
    AIFF --- WMA["WMA\n(Rojo Carmín)\nWindows Media"]
    WMA --- OPUS["OPUS\n(Turquesa / Teal)\nModern Codec"]
```

### Tokens CSS Canónicos por Formato:
* **FLAC:** `bg-amber-500/20 text-amber-300 border-amber-500/40`
* **WAV:** `bg-purple-500/20 text-purple-300 border-purple-500/40`
* **MP3:** `bg-blue-500/20 text-blue-300 border-blue-500/40`
* **M4A / AAC:** `bg-emerald-500/20 text-emerald-300 border-emerald-500/40`
* **OGG:** `bg-orange-500/20 text-orange-300 border-orange-500/40`
* **AIFF / AIF:** `bg-cyan-500/20 text-cyan-300 border-cyan-500/40`
* **WMA:** `bg-rose-500/20 text-rose-300 border-rose-500/40`
* **OPUS:** `bg-teal-500/20 text-teal-300 border-teal-500/40`

---

## 4. ✍️ Sistema Tipográfico

El sistema descansa en dos familias tipográficas:

1. **Sans Técnico (`font-sans` / `Inter` / `system-ui`):**
   * Empleado en títulos, botones, menús y etiquetas de navegación.
   * Regla de tracking: `tracking-tight` o `tracking-[-0.015em]` para dar sensación de densidad y precisión de hardware.
2. **Monoespaciada Tabular (`font-mono` / `Geist Mono` / `SF Mono`):**
   * Empleado en contadores de tiempo (`0:00 / -3:42`), valores de BPM (`96.0`), códigos Camelot (`8A`), tasas de bits (`320 kbps`) y números de pista.
   * Regla tabular: uso de `tabular-nums` para que los números no tiemblen durante el avance de la canción.

---

## 5. 🎛️ Anatomía de Componentes Clave

### 5.1. Barra Inferior MusicBee (`MusicBeeBottomPlayer`)
Diseñada como una unidad de consola horizontal ininterrumpida de `h-16`:
* **Borde superior:** `Scrubber` deslizable interactivo con delimitadores verdes en inicio y fin.
* **Zona Izquierda:** Controles de transporte maquinados (`Shuffle`, `SkipBack`, `Play`, `Stop`, `SkipForward`, `Repeat`), control deslizante de volumen, **primera barra fluorescente neón**, contador de tiempo transcurrido / tiempo restante, badge del formato de audio y **segunda barra fluorescente neón**.
* **Zona Central:** Cadena horizontal continua de metadatos separados por puntos:
  $$\text{\textbf{Tema}} \bullet \text{\textbf{Grupo}} \bullet \text{Álbum} \bullet \text{🎤 Cantante} \bullet \text{GÉNERO} \bullet \text{BPM}$$
* **Zona Derecha:** Calificación interactiva de **5 estrellas con borde dorado resaltado** y botón táctil para **Volver al Editor**.

### 5.2. Marquesina Automática de Texto (`HoverMarqueeText`)
Para evitar que títulos largos queden truncados de forma fea con puntos suspensivos estáticos, el componente `HoverMarqueeText` activa un deslizamiento horizontal suave bidireccional únicamente cuando el cursor del usuario se posiciona sobre el texto.

### 5.3. Portada Maquinada con Doble Bisel (`CoverArtImage`)
Las carátulas en el Explorador y en el Inspector de metadatos se presentan en marcos cuadrados rígidos con anillo blanco sutil `ring-1 ring-white/10`, bordes redondeados `rounded-2xl` y botón flotante de reproducción en hover con destello esmeralda.
