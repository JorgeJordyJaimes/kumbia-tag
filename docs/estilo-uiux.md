# 🎨 KumbiaTag // Manual de Identidad Visual & Sistema de Diseño UI/UX
> **CLASIFICACIÓN:** `GUÍA DE ESTILO OFICIAL // DESIGN SYSTEM CANÓNICO // FOLIO MATA-001`  
> **CONCEPTO NARRATIVO:** `HARDWARE MAQUINADO & OBSIDIAN GLASS (CONSOLA DE AUDIO DE PRECISIÓN)`  
> **APLICACIÓN:** `KUMBIA TAG (MODERN AUDIO TAGGER & DJ ANALYZER - MATA)`

---

## 1. 🏛️ Filosofía y Concepto Narrativo

### 1.1. La Identidad: «Hardware Maquinado & Obsidian Glass»
La interfaz de **KumbiaTag** rechaza radicalmente las plantillas web genéricas ("AI-slop"), las tarjetas infladas con bordes morados y los fondos de cristal lechoso sin contraste.

El universo visual emula **un equipo de estudio de audio profesional y una consola de alta gama de Silicon Valley tallada en un solo bloque de aluminio negro mate anodizado con paneles de cristal ahumado oscurecido (Obsidian Glass)**. Cada botón se siente como un pulsador táctil fresado por control numérico (CNC), cada medidor es un instrumento de peritaje acústico calibrado y cada indicador lumínico simula la incandescencia sutil de un LED de estudio.

```
┌────────────────────────────────────────────────────────────────────────┐
│ [●] KumbiaTag    [ 📝 Editor ]  [ 🧭 Explorador ]  [ 🎧 Reproductor ]  │ <- Isla Maquinada Superior
├────────────────────────────────────────────────────────────────────────┤
│ [📁 Examinar] [🔄] F:\Musica\... ░░ [Audio: TODOS | FLAC (10)] [Ruta]   │ <- Chasis CNC Sólido
├────────────────────────────────────────────────────────────────────────┤
│  #  │ TÍTULO             │ CANTANTE          │ GRUPO       │ BPM  │ KEY│ <- Filas con 4 estados:
│ ●01 │ Cariñito           │ Ángel Aníbal      │ Los Hijos...│ 96.0 │ 8A │    Reposo, Reproduciendo,
│  02 │ La Danza de los... │ -                 │ Juaneco...  │ 104. │ 5A │    Selección y Dual
├────────────────────────────────────────────────────────────────────────┤
│ [▶] Cariñito • Los Hijos... [───────●───────] 🔊 [───●] 96BPM  [⭐⭐⭐⭐⭐]│ <- Doble Piso MusicBee
└────────────────────────────────────────────────────────────────────────┘
```

### 1.2. Principios Rectores de Interfaz (Física CNC & Rendimiento):
1. **Física del Hardware Maquinado (Hundimiento Mecánico Vertical):**
   * En pestañas, filas, selectores y botones rectangulares con texto se sustituye el escalado elástico (`active:scale-[0.96]`) por **hundimiento vertical milimétrico** (`active:translate-y-[1px]`) con sombra de cavidad invertida (`active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)]`).
   * El escalado sutil (`active:scale-[0.92]`) se reserva exclusivamente a botones de transporte circulares aislados (`Play/Pause`).
2. **Optimización de Obsidian Glass y Rendimiento GPU:**
   * Paneles estructurales fijos (Editor, Explorador, Inspector, Cabeceras y Barra Inferior) utilizan color sólido al $100\%$ (`bg-[#0B0F12]`) **sin `backdrop-blur`**, garantizando 60/120 fps en tablas virtuales de miles de temas.
   * El efecto translúcido *Obsidian Glass* (`backdrop-blur-xl bg-[#0B0F12]/80 border border-white/[0.12]`) se reserva exclusivamente para capas flotantes reales (modales, menús contextuales, popovers y tooltips).
3. **Radio de Curvatura Técnico (`rounded-md` / `rounded-lg`):**
   * Se elimina `rounded-2xl` ($16\text{ px}$) en carátulas e inspectores para evitar recortar las esquinas de las portadas físicas de vinilos y cassetes.
   * Todas las carátulas (`CoverArtImage`), tarjetas e inspectores adoptan un biselado técnico de `rounded-md` ($6\text{ px}$) o un máximo de `rounded-lg` ($8\text{ px}$).
4. **Suelo Tipográfico Mínimo de 10.5px:**
   * Prohibición absoluta de textos ilegibles (`text-[8px]`, `text-[9px]`). Todo badge técnico o valor de BPM tiene como límite inferior `text-[10.5px] font-mono font-bold`.
5. **Cero Fondos Grises Lavados:**
   * El fondo base es negro OLED absoluto (`#050505`), garantizando que el contraste de las carátulas y los acentos joya resalte con máxima profundidad.

---

## 2. 🎨 Paleta Cromática Canónica y Tokens Tailwind

La paleta está calibrada para ofrecer el máximo confort visual en sesiones prolongadas de catalogación y mezclas nocturnas:

| Muestra | Nombre Conceptual | Código Hex | Clases Tailwind | Rol Semántico & Uso Estricto |
| :---: | :--- | :--- | :--- | :--- |
| ![#050505](https://via.placeholder.com/20/050505/FFFFFF?text=+) | **Negro OLED Absoluto** | `#050505` | `bg-[#050505]` | **Lienzo y fondo base de la ventana**, cavidades de inputs y ranuras recessed. |
| ![#0B0F12](https://via.placeholder.com/20/0B0F12/FFFFFF?text=+) | **Obsidian Surface** | `#0B0F12` | `bg-[#0B0F12]` | **Superficie de chasis sólido** de paneles, barras, inspectores y reproductor. |
| ![#12181D](https://via.placeholder.com/20/12181D/FFFFFF?text=+) | **Anodized Slate** | `#12181D` | `bg-[#12181D]` | Iluminación de filas al hover y botones activos al pulsar. |
| ![#34D399](https://via.placeholder.com/20/34D399/000000?text=+) | **Verde Esmeralda Joya** | `#34D399` | `text-emerald-400` | **Acento primario**. Botón Play joya, pista en reproducción, Grupo y LED de estado. |
| ![#38BDF8](https://via.placeholder.com/20/38BDF8/000000?text=+) | **Cyan Glacial** | `#38BDF8` | `text-sky-400` | **Acento secundario**. Pista seleccionada para editar, Cantante Solista y Clave Camelot (`KEY`). |
| ![#FBBF24](https://via.placeholder.com/20/FBBF24/000000?text=+) | **Oro Puro / Ámbar** | `#FBBF24` | `text-amber-400` | **Tempo BPM**, calificación de 5 estrellas, formato Lossless Master y *Dirty State*. |
| ![#C084FC](https://via.placeholder.com/20/C084FC/FFFFFF?text=+) | **Púrpura Neón** | `#C084FC` | `text-purple-400` | Badges de género y subgénero musical (`Cumbia Peruana`, `Chicha`, `Amazónica`). |
| ![#F87171](https://via.placeholder.com/20/F87171/FFFFFF?text=+) | **Rojo Estudio** | `#F87171` | `text-red-400` | Alerta de fin de pista ($< 30\text{ s}$), bitrate crítico ($< 128\text{ kbps}$) y botón Stop. |
| ![#F8FAFC](https://via.placeholder.com/20/F8FAFC/000000?text=+) | **Blanco Satinado** | `#F8FAFC` | `text-slate-50` | **Títulos de canciones**, encabezados de paneles y texto de máxima jerarquía. |
| ![#94A3B8](https://via.placeholder.com/20/94A3B8/FFFFFF?text=+) | **Gris Platino** | `#94A3B8` | `text-slate-400` | Nombres de álbum en cursiva suave, contadores de tiempo en reposo y etiquetas. |

---

## 3. 🏷️ Sistema Canónico de Formatos de Audio (`FormatBadge`)

Se implementa la paleta canónica exacta del reproductor histórico para los 4 formatos físicos universales, mientras que cualquier otro formato adicional se muestra en formato blanco/neutro:

```mermaid
flowchart TD
    subgraph FormatosColor ["FORMATOS CANÓNICOS CON COLOR PROPIO"]
        FLAC["FLAC (#428769 - Verde Salvia)"]
        MP3["MP3 (#bf4f4f - Rojo Coral Ladrillo)"]
        WAV["WAV (#828e5d - Verde Oliva)"]
        WMA["WMA (#9f5f97 - Púrpura Malva)"]
    end

    subgraph FormatosBlancos ["FORMATOS ADICIONALES (EN BLANCO)"]
        OTROS["AAC / M4A / OGG / OPUS / AIFF (Neutro bg-white/[0.04] text-white)"]
    end
```

* **FLAC:** `#428769` con texto blanco y bisel de luz.
* **MP3:** `#bf4f4f` con texto blanco y bisel de luz.
* **WAV / WAVE:** `#828e5d` con texto blanco y bisel de luz.
* **WMA:** `#9f5f97` con texto blanco y bisel de luz.
* **Cualquier otro formato (M4A, AAC, OGG, OPUS, AIFF):** Estilo **en blanco** neutro (`bg-white/[0.04] text-white border border-white/[0.12]`).

---

## 4. 🎛️ Consola Inferior de Audio (`MusicBeeBottomPlayer`)

La consola de audio inferior (`h-16` / $64\text{ px}$) se estructura bajo un diseño ergonómico de alta precisión:

1. **Tiempo Restante Dinámico:**
   * Estado normal ($\ge 30\text{ s}$ restantes): `text-slate-400 font-mono tabular-nums`.
   * Umbral de advertencia ($< 30\text{ s}$ restantes): `text-red-400 font-mono tabular-nums animate-pulse`.
2. **Zona Central de Doble Piso:**
   * **Piso 1 (Identidad Principal):** `Título (text-slate-50 font-semibold)` • `Grupo (text-emerald-400 font-medium)` • `🎤 Cantante (text-sky-400)`.
   * **Piso 2 (Contexto Técnico):** `Álbum (text-slate-400 italic)` • `[Badge Género (text-purple-300)]` • `BPM (text-amber-400 font-mono)` • `KEY (text-sky-400 font-mono)`.
3. **Navegación Unificada:**
   * Se suprime el botón `Volver al Editor` de la barra inferior. El cambio de modo reside exclusivamente en la **Isla Maquinada Superior**.
   * El extremo derecho aloja la calificación de 5 estrellas doradas (`fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.7)]`).

---

## 5. 📝 Estandarización Canónica de Metadatos: Grupo y Cantante

Para respetar la realidad de la cumbia peruana y la catalogación del proyecto:
1. **`artist` = GRUPO:**
   * La columna y el campo de formulario se denominan estrictamente **Grupo** (nunca artista, solista, banda ni conjunto).
2. **`album_artist` = CANTANTE:**
   * La columna y el campo de formulario se denominan estrictamente **Cantante** (nunca Grupo / Banda ni Álbum del Artista).

### 5.1. Matriz de Estados de Fila en la Tabla de Pistas:
| Estado de Fila | Indicador Izquierdo | Fondo de la Fila | Color del Título | Borde Izquierdo |
| :--- | :--- | :--- | :--- | :--- |
| **Reposo** | Checkbox estándar | `bg-transparent hover:bg-[#12181D]` | `text-slate-50` | `border-l-2 border-l-transparent` |
| **En Reproducción** | LED Esmeralda `animate-pulse` | `bg-emerald-400/[0.04] hover:bg-[#12181D]` | `text-emerald-400 font-semibold` | `border-l-2 border-l-emerald-400` |
| **Seleccionada Edición** | Checkbox Sky | `bg-sky-400/[0.08] hover:bg-[#12181D]` | `text-slate-50 font-semibold` | `border-l-2 border-l-sky-400` |
| **Reproducción + Selección**| LED Esmeralda + Checkbox Sky | `bg-sky-400/[0.12] hover:bg-[#12181D]` | `text-emerald-400 font-semibold` | `border-l-2 border-l-sky-400` |

### 5.2. Estados del Input de Metadatos (`Input`):
1. **Reposo:** `bg-[#050505] border border-white/[0.08] text-slate-50 shadow-[inset_0_2px_4px_rgba(0,0,0,0.75)] rounded-md`.
2. **Focus:** `border-sky-400/70 ring-1 ring-sky-400/20 outline-none`.
3. **Dirty State (Modificado sin Guardar):** `border-amber-400/60 bg-amber-400/[0.02]` y badge `● PENDIENTE` en ámbar en la cabecera del campo.
4. **Múltiples Valores (Edición en Lote):** Muestra el placeholder `<MÚLTIPLES VALORES>` en `text-slate-500 italic font-mono`.

### 5.3. Retardo de Intención en `HoverMarqueeText`:
Incorpora un retardo estricto de **$350\text{ ms}$** al entrar (`onMouseEnter`) antes de activar el desplazamiento horizontal, previniendo deslizamientos múltiples accidentales al cruzar la tabla con el cursor. Al salir (`onMouseLeave`), la detención y el retorno al origen ($0\text{ px}$) son instantáneos.

---

## 6. 🌓 Modo Claro, Navegación Fluorescente y Armonización Visual

### 6.1. Soporte Dual: Modo Oscuro por Defecto y Modo Claro
* **Modo Oscuro (Por Defecto):** Superficie *Hardware Maquinado & Obsidian Glass* (`#050505` y `#0B0F12`), diseñada para máxima ergonomía visual y contraste en sesiones prolongadas.
* **Modo Claro (Light Mode):** Paleta diurna de alta legibilidad (`#ffffff`, `#f8fafc`), bordes suaves (`#e2e8f0`) y tipografía oscura (`#0f172a`), activable desde el botón Sol/Luna en la cabecera.
* **Armonización de Modales:** Las ventanas emergentes (`AnalyzerModal`, `DiscrepancyAnalyzerModal`, `ConfirmModal`, `BatchRenamerModal`) adaptan sus tarjetas y fondos para eliminar cualquier bloque negro residual en modo claro.

### 6.2. Barra Seleccionadora Amarillo Fluorescente
* La fila activa en la tabla de pistas adopta un resaltado amarillo fluorescente de alta visibilidad para que el usuario identifique al instante la casilla y pista que está navegando sin confundirse con el fondo.

### 6.3. Rueda Armónica de Camelot (Estilo Virtual DJ)
* Los valores de clave tonal en la tabla y en la consola muestran la paleta de colores oficial de la **Rueda de Camelot de Virtual DJ** (verde para 8A/8B, rojo para 1A/1B, azul para 4A/4B, etc.), facilitando la mezcla armónica visual para DJs.

### 6.4. Diferenciación Cromática de Sello y Álbum
* La columna de **Sello (`publisher`)** y la columna de **Álbum (`album`)** cuentan con colores distintivos y contrastados que las diferencian claramente de los títulos y nombres de artistas en tablas densas.

### 6.5. Reproductor Inmersivo: Número de Pista Superior
* En la vista Reproductor (`PlayerView`), el número de pista se ubica en gran tamaño en la **esquina superior derecha**, mejorando el equilibrio visual frente a la carátula y el vinilo.

