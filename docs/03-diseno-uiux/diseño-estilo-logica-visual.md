# 🎛️ KumbiaTag — Manual Canónico de Diseño Visual, Identidad y Lógica de Interfaz
> **CLASIFICACIÓN:** `SISTEMA DE DISEÑO CANÓNICO & GUÍA MAESTRA DE UI/UX // FOLIO MATA-001`  
> **CONCEPTO NARRATIVO:** `HARDWARE MAQUINADO & OBSIDIAN GLASS (CONSOLA DE AUDIO DE PRECISIÓN)`  
> **APLICACIÓN:** `KUMBIA TAG (MODERN AUDIO TAGGER & DJ ANALYZER - MATA)`  
> **DOCUMENTO UNIFICADO:** Este compendio unifica y sustituye a los antiguos `docs/estilo-uiux.md`, `docs/estilo-web.md` y `docs/diseño-visual.md`. Recoge de forma exhaustiva la identidad estética, los tokens CSS, la arquitectura técnica del tema, el comportamiento de todas las pantallas, el modo claro/oscuro y el recetario de componentes de KumbiaTag.

---

## 🏛️ 1. Identidad Canónica y Filosofía Narrativa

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

### 1.2. Principios Rectores de Interfaz (Física CNC & Rendimiento)
1. **Negro OLED absoluto como lienzo:** El fondo base es `#050505`. No se usan degradados de fondo generales ni texturas. La profundidad la dan las superficies de aluminio ahumado, no el fondo.
2. **Superficies sólidas para lo estructural; vidrio solo para lo flotante:** Paneles, tabla, inspector, cabecera y reproductor usan color sólido (`#0B0F12`) sin `backdrop-blur`, para garantizar 60/120 fps en tablas virtualizadas de miles de pistas. El desenfoque (`backdrop-blur-xl`) se reserva exclusivamente a modales, menús contextuales, popovers y tooltips flotantes.
3. **Física del Hardware Maquinado (Hundimiento Mecánico Vertical):**
   * En pestañas, filas, selectores y botones rectangulares se sustituye el escalado elástico (`active:scale-[0.96]`) por **hundimiento vertical milimétrico** (`active:translate-y-[1px]`) con sombra de cavidad invertida (`active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)]`).
   * El escalado sutil (`active:scale-[0.92]`) se reserva exclusivamente a botones de transporte circulares aislados (`Play/Pause`).
4. **Luz cenital desde arriba:** Todo elemento elevado lleva un bisel interior claro en su borde superior (`inset 0 1px 0 rgba(255,255,255,0.12)`). Todo elemento hundido lleva sombra interior oscura (`slot-recessed`).
5. **Un acento, un significado:** Esmeralda = acción primaria / reproducción. Cian = selección, edición, cantante, tonalidad. Ámbar = tempo, rating, dirty state. Púrpura = género musical. Naranja / Coral = formato y sellos. Teal = jerarquía de carpetas y álbumes. Amarillo fluorescente = cursor de fila activa.
6. **Densidad instrumental de alta fidelidad:** Filas de 36 px, tipografía de 10.5–12 px, bordes de 1 px. Muestra abundante información técnica con máxima nitidez.
7. **Radios técnicos de curvatura (`rounded-md` / `rounded-lg`):**
   * Se elimina `rounded-2xl` (16 px) en carátulas e inspectores para evitar recortar las esquinas de portadas físicas de vinilos y cassettes.
   * Carátulas (`CoverArtImage`), tarjetas e inspectores adoptan biselado técnico de `rounded-md` (6 px) o máximo `rounded-lg` (8 px).
8. **Suelo tipográfico mínimo:** Límite inferior de **10.5 px** (`text-[10.5px] font-mono font-bold`) para badges y telemetría técnica. Números siempre en `tabular-nums`.
9. **Cero "AI-slop":** Sin tarjetas infladas, sin degradados púrpuras genéricos de plantilla, sin glassmorphism lechoso que destruya el contraste en monitores de alta gama.
10. **El estado se ve al instante:** Reproducción, selección, edición pendiente, análisis en curso, canciones con letra incrustada y alerta de fin de pista tienen color, forma y animación propios.

---

## 🎨 2. Paleta Cromática Canónica y Tokens Tailwind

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
| ![#FACC15](https://via.placeholder.com/20/FACC15/000000?text=+) | **Amarillo Fluorescente** | `#FACC15` | `bg-yellow-400/20 text-yellow-300` | **Cursor de navegación activa**. Casilla y fila seleccionada en la tabla. |
| ![#F8FAFC](https://via.placeholder.com/20/F8FAFC/000000?text=+) | **Blanco Satinado** | `#F8FAFC` | `text-slate-50` | **Títulos de canciones**, encabezados de paneles y texto de máxima jerarquía. |
| ![#94A3B8](https://via.placeholder.com/20/94A3B8/FFFFFF?text=+) | **Gris Platino** | `#94A3B8` | `text-slate-400` | Nombres de álbum en cursiva suave, contadores de tiempo en reposo y etiquetas. |

---

## 🏷️ 3. Sistema Canónico de Formatos de Audio (`FormatBadge`)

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
        OTROS["AAC / M4A / OGG / OPUS / AIFF (Neutro bg-white/[0.04] text-white border-white/[0.12])"]
    end
```

* **FLAC:** `#428769` con texto blanco y bisel de luz superior.
* **MP3:** `#bf4f4f` con texto blanco y bisel de luz superior.
* **WAV / WAVE:** `#828e5d` con texto blanco y bisel de luz superior.
* **WMA:** `#9f5f97` con texto blanco y bisel de luz superior.
* **Cualquier otro formato (M4A, AAC, OGG, OPUS, AIFF):** Estilo **en blanco** neutro (`bg-white/[0.04] text-white border border-white/[0.12]`).

---

## 📝 4. Estandarización Canónica de Metadatos y Estados

Para respetar la realidad de la cumbia peruana y la catalogación del proyecto:
1. **`artist` = GRUPO:** La columna y el campo de formulario se denominan estrictamente **Grupo** (nunca artista, solista, banda ni conjunto).
2. **`album_artist` = CANTANTE:** La columna y el campo de formulario se denominan estrictamente **Cantante** (nunca Grupo / Banda ni Álbum del Artista).
3. **`has_lyrics` = LETRA INCRUSTADA:** Indicador `📝` en la tabla junto a la carátula y contador de canciones con letra en la cabecera de carpetas (`Audio: X | Foto: Y | Letra: Z`).

### 4.1. Matriz de Estados de Fila en la Tabla de Pistas:
| Estado de Fila | Indicador Izquierdo | Fondo de la Fila | Color del Título | Borde Izquierdo |
| :--- | :--- | :--- | :--- | :--- |
| **Reposo** | Checkbox estándar | `bg-transparent hover:bg-[#12181D]` | `text-slate-50` | `border-l-2 border-l-transparent` |
| **En Reproducción** | LED Esmeralda `animate-pulse` | `bg-emerald-400/[0.04] hover:bg-[#12181D]` | `text-emerald-400 font-semibold` | `border-l-2 border-l-emerald-400` |
| **Seleccionada Edición** | Cursor fluorescente | `bg-yellow-400/[0.15] hover:bg-yellow-400/[0.22]` | `text-yellow-200 font-semibold` | `border-l-2 border-l-yellow-400` |
| **Reproducción + Selección**| LED Esmeralda + Checkbox | `bg-yellow-400/[0.20] hover:bg-yellow-400/[0.25]` | `text-emerald-400 font-semibold` | `border-l-2 border-l-emerald-400` |

### 4.2. Estados del Input de Metadatos (`Input`):
1. **Reposo:** `bg-[#050505] border border-white/[0.08] text-slate-50 shadow-[inset_0_2px_4px_rgba(0,0,0,0.75)] rounded-md`.
2. **Focus:** `border-sky-400/70 ring-1 ring-sky-400/20 outline-none`.
3. **Dirty State (Modificado sin Guardar):** `border-amber-400/60 bg-amber-400/[0.02]` y badge `● PENDIENTE` en ámbar en la cabecera del campo.
4. **Múltiples Valores (Edición en Lote):** Muestra el placeholder `<MÚLTIPLES VALORES>` en `text-slate-500 italic font-mono`.

### 4.3. Retardo de Intención en `HoverMarqueeText`:
Incorpora un retardo estricto de **$350\text{ ms}$** al entrar (`onMouseEnter`) antes de activar el desplazamiento horizontal, previniendo deslizamientos accidentales al cruzar la tabla con el cursor. Al salir (`onMouseLeave`), la detención y el retorno al origen ($0\text{ px}$) son instantáneos.

## 🏗️ 5. Arquitectura Técnica del Tema

### 2.1. Stack visual

| Pieza | Tecnología | Notas |
| :--- | :--- | :--- |
| Utilidades CSS | Tailwind CSS 3.4 (`darkMode: "class"`) | Config en `tailwind.config.js`. |
| Tokens legacy | `studio.*` y `obsidian.*` | Remapeados a la paleta Obsidian. |
| Tematización fina | `src/index.css` | Overrides globales de modo claro + helpers. |
| Estado del tema | Zustand (`useThemeStore`) | Persistencia en `localStorage`. |
| Iconos | `lucide-react` | Trazo 1.8–2 px, tamaños 12–20 px. |
| Fuentes | Google Fonts | Plus Jakarta Sans + JetBrains Mono. |
| Runtime | Tauri 2 + React 18 + Vite | Ventana nativa, sin transparencia. |

### 2.2. El store de tema (lógica exacta)

Archivo: `src/stores/useThemeStore.ts`.

- Tipo: `"dark" | "light"`.
- Clave de persistencia: **`kumbiatag_theme`**.
- Valor inicial: lee `localStorage`; si no hay valor válido, **`"dark"`**.
- `applyThemeToDOM(theme)`:
  - oscuro → `html.classList.add("dark")`, `remove("light")`, `style.colorScheme = "dark"`.
  - claro → `html.classList.remove("dark")`, `add("light")`, `style.colorScheme = "light"`.
- El tema se aplica **al importar el módulo**, antes del primer render, evitando el destello blanco.
- `setTheme` y `toggleTheme` persisten y aplican en el mismo paso.
- El botón de cambio vive en la cabecera, a la derecha. Muestra **Sol ámbar** cuando estás en oscuro
  (acción: ir a claro) y **Luna índigo** cuando estás en claro (acción: ir a oscuro).
- `index.html` arranca con `<html class="dark">` como red de seguridad.

**Consecuencia lógica:** como el modo claro **quita** la clase `dark`, todas las variantes
`dark:*` de Tailwind dejan de aplicarse automáticamente. El modo claro funciona por dos vías
simultáneas:

1. Variantes explícitas `dark:` en los componentes (vía preferente y recomendada).
2. Overrides globales `html.light ...` en `src/index.css` para el código legado que usa hexadecimales
   fijos sin variante (vía de compatibilidad).

### 2.3. Las dos capas de estilo

**Capa A — Utilidades Tailwind.** Es la capa "viva". Cada componente define su color oscuro con
hexadecimales/clases y su color claro con `dark:` invertido o con clases claras base.

**Capa B — Overrides `html.light`.** `src/index.css` contiene ~15 bloques que reescriben clases
concretas con `!important`. Esto existe porque muchos componentes antiguos escriben colores oscuros
directamente (`bg-[#0B0F12]`, `text-white`, `border-white/[0.08]`). Los overrides:

- Se activan solo con `html.light`.
- Usan `!important`, por lo que ganan a las utilidades.
- Incluyen selectores de atributo para degradados: `html.light [class*="from-[#0d1e26]"]`. Esto es
  **frágil**: si alguien cambia el hexadecimal inicial de un degradado, el override deja de aplicar.
- Se agrupan por función: fondos, superficies, botones, degradados, bordes, tipografía, colores de
  columnas, pastillas, selección, formularios, peligro, tablas, scrollbars, sombras y modales.

### 2.4. Reglas para añadir color nuevo

1. Si el color es estructural (fondo, borde, texto), añade **siempre** su pareja clara con `dark:`
   o con una clase base clara. No confíes en que el override global lo cubra.
2. Si necesitas un hexadecimal nuevo en un degradado, añade también su override
   `html.light [class*="from-[#XXXXXX]"]` o, mejor, usa tokens `studio.*`/`obsidian.*`.
3. Nunca uses `text-white` sobre un fondo de color en modo claro sin comprobar el override
   `html.light .text-white { color: #0f172a }`: el texto se volvería azul marino.
4. Los brillos (`drop-shadow`, `shadow-[0_0_...]`) en modo claro deben bajar de intensidad; el
   override global solo neutraliza algunos.
5. Todo color semántico debe respetar la tabla de la sección 3.4.

### 2.5. Tipografías

- **Plus Jakarta Sans** (`font-sans`, por defecto): toda la interfaz. Pesos 400/500/600/700/800.
  Tracking global del `body`: `-0.012em`; en títulos se usa `tracking-tight`.
- **JetBrains Mono** (`font-mono`): telemetría y datos. BPM, clave, tiempos, contadores, rutas,
  nombres de archivo, badges de formato, claves Camelot, porcentajes, códigos de catálogo.
- **Serif del sistema** (`font-serif`): solo en el Reproductor, para el nombre del grupo titular
  de pista gigante. Es la única concesión "editorial" del sistema.
- Carga: `index.html` solicita ambas familias a Google Fonts con `display=swap`.
- Los textos en mayúscula usan `uppercase` + `tracking-wider`/`tracking-widest` y suelen ser mono.

---

## 📐 6. Tokens Detallados: Geometría, Sombras y Tipografía

### 3.1. Paleta oscura canónica

| Token conceptual | Hex | Dónde se usa | Regla |
| :--- | :--- | :--- | :--- |
| **Negro OLED** | `#050505` | Fondo de app, inputs, ranuras, reproductor izquierdo | Nunca sustituir por `#000` salvo casos puntuales ya existentes. |
| **Obsidian Surface** | `#0B0F12` | Chasis de cabecera, inspector, consola inferior, tarjetas, menús | Superficie estructural por defecto. |
| **Obsidian Sub** | `#080C10` | Gradiente de barra lateral del Explorador | Solo como inicio de degradado. |
| **Panel hundido** | `#070A0E` | Fondo de tooltips, barras de estado, textarea de letras | Sensación de cavidad. |
| **Panel profundo** | `#07090D` / `#070B10` | Mitad derecha del Reproductor, contenedores del Explorador | Capas internas. |
| **Elevated / Hover** | `#12181D` | Hover de filas, botones activos, pestaña activa | Un paso por encima de la superficie. |
| **Pressed / Hover 2** | `#1A2229` | Hover de botones secundarios | Un paso más. |
| **Menú flotante** | `#0C1820` / `#0C1218` | Menú de columnas, menú contextual del Explorador | Vidrio oscuro. |
| **Tooltip scrubber** | `#091B22` | Pastilla de carpeta del deslizador vertical | Tinte teal profundo. |
| **Cabecera de tabla (top)** | `#0E141B` | Inicio del degradado del `thead` | Con highlight interior. |
| **Cabecera de tabla (bottom)** | `#090D12` | Fin del degradado del `thead` | — |
| **Carpeta madre (L1)** | `#0D1E26` → `#09151C` → `#071015` | Barra de carpeta nivel 1 | Tinte teal/cian. |
| **Subcarpeta (L2)** | `#0B1721` → `#081118` → `#060C12` | Barra de álbum nivel 2 | Tinte azul acero. |
| **Modal (top/mid/bottom)** | `#0F161F` / `#0A0F15` / `#06090D` | Carcasa del modal genérico | Degradado vertical de vidrio. |
| **Confirm (top/mid/bottom)** | `#101720` / `#0B1016` / `#070A0E` | ConfirmModal | Un punto más claro. |
| **Blanco satinado** | `#F8FAFC` | Títulos, texto máximo | `text-slate-50`. |
| **Gris platino** | `#94A3B8` | Texto secundario | `text-slate-400`. |
| **Gris pizarra** | `#64748B` | Texto terciario, placeholders | `text-slate-500`. |

### 3.2. Acentos y su semántica estricta

| Rol | Hex / clase | Uso visual | Prohibido |
| :--- | :--- | :--- | :--- |
| **Primario / reproducción** | `#34D399` (`emerald-400`), `#10B981` (`emerald-500`), `#059669` (`emerald-600`) | Play, LED de pista sonando, carpeta activa, botón Examinar, barras de progreso, éxito | Usarlo para errores o selección. |
| **Selección / edición / cantante / tonalidad** | `#38BDF8` (`sky-400`) | Cantante, key Camelot, botón "Seleccionar todo", foco de inputs, selección en modo claro | Usarlo como color de reproducción. |
| **Tempo / rating / dirty / catálogo** | `#FBBF24` (`amber-400`), `#F59E0B` (`amber-500`) | BPM, estrellas, badge PENDIENTE, número de catálogo, análisis DSP en curso | Usarlo para advertencias destructivas. |
| **Género** | `#C084FC` (`purple-400`) / `#D8B4FE` (`purple-300`) | Pastilla de género en tabla y reproductor | Usarlo en botones de acción. |
| **Sello discográfico** | `#FB923C` (`orange-400`) | Columna Sello, ficha editorial | — |
| **Álbum** | `#5EEAD4` (`teal-300`) / `#14B8A6` (`teal-500`) | Nombre de álbum, carpetas nivel 2, contadores de carpetas | — |
| **Peligro / alerta** | `#F87171` (`red-400`), `#FB7185` (`rose-400`) | Stop, borrar, conflicto de renombrado, error boundary, últimos 30 s | — |
| **Índigo** | `#6366F1` (`indigo-500`) | Solo icono de Luna en el toggle de tema claro | Cualquier otro uso. |

### 3.3. Mapa de conversión oscuro → claro

Estos son los valores reales aplicados por `src/index.css`:

| Función | Oscuro | Claro |
| :--- | :--- | :--- |
| Fondo de ventana | `#050505` | `#f1f5f9` |
| Texto base | `#f8fafc` | `#0f172a` |
| Lienzo / panel | `#050505`, `#0B0F12` | `#f8fafc`, `#ffffff` |
| Superficie de tarjeta | `#0B0F12` | `#ffffff` |
| Hover / elevado | `#12181D` | `#f1f5f9` |
| Hover fuerte | `#1A2229` | `#e2e8f0` |
| Bordes finos | `rgba(255,255,255,.04–.12)` | `#e2e8f0` |
| Bordes hover | `rgba(255,255,255,.15–.25)` | `#cbd5e1` |
| Texto primario | `#F8FAFC` / `#FFFFFF` | `#0f172a` |
| Texto secundario | `#CBD5E1` (`slate-300`) | `#334155` |
| Texto terciario | `#94A3B8` (`slate-400`) | `#475569` |
| Texto apagado | `#64748B` (`slate-500`) | `#64748b` |
| Texto muy apagado | `#475569` (`slate-600`) | `#94a3b8` |
| Cian de cantante | `#38BDF8` | `#0284c7` |
| Cian profundo | `#7DD3FC` | `#0369a1` |
| Teal de álbum | `#5EEAD4` | `#0f766e` |
| Naranja de sello | `#FB923C` | `#c2410c` |
| Ámbar | `#FBBF24` | `#b45309` |
| Esmeralda | `#34D399` | `#047857` |
| Esmeralda claro | `#6EE7B7` | `#065f46` |
| Pastilla género fondo | `rgba(192,132,252,.10)` | `#f3e8ff` |
| Pastilla género texto | `#D8B4FE` | `#7e22ce` |
| Badge teal fondo | `rgba(4,47,46,.6–.8)` | `#ccfbf1` |
| Badge teal texto | `#5EEAD4` | `#0f766e` |
| Badge esmeralda fondo | `rgba(2,44,34,.2–.8)` | `#dcfce7` |
| Badge esmeralda texto | `#6EE7B7` | `#15803d` |
| Badge ámbar fondo | `rgba(69,26,3,.4–.8)` | `#fef3c7` |
| Badge ámbar texto | `#FCD34D` | `#b45309` |
| Badge cian fondo | `rgba(8,47,73,.4–.8)` | `#e0f2fe` |
| Badge cian texto | `#7DD3FC` | `#0369a1` |
| Danger fondo | `rgba(69,10,10,.6–.8)` | `#fee2e2` |
| Danger texto | `#FCA5A5` | `#b91c1c` |
| Selección de fila | Amarillo translúcido | `#fef9c3` |
| Borde de selección | `#FACC15` | `#ca8a04` |
| Input fondo | `#050505` | `#ffffff` |
| Input borde | `rgba(255,255,255,.08)` | `#cbd5e1` |
| Input placeholder | `#64748B` | `#94a3b8` |
| Foco | `#38BDF8` translúcido | `#0284c7` + halo `rgba(2,132,199,.15)` |
| Scrollbar track | `#070A0E` | `#f1f5f9` |
| Scrollbar thumb | `rgba(255,255,255,.22)` | `#cbd5e1` |
| Scrollbar hover | `rgba(52,211,153,.6)` | `#94a3b8` |
| Overlay de modal | `rgba(0,0,0,.80–.90)` | `rgba(15,23,42,.45)` + `blur(4px)` |
| Sombra de tarjeta | `rgba(0,0,0,.5–.95)` | `rgba(0,0,0,.06)` |

### 3.4. Sombras y biseles

| Nombre | Valor | Uso |
| :--- | :--- | :--- |
| `inner-bevel` | `inset 0 1px 0 rgba(255,255,255,0.12)` | Luz superior en botones y cápsulas. |
| `double-bezel` | `0 0 0 1px rgba(255,255,255,0.08), inset 0 1px 0 rgba(255,255,255,0.12)` | Carcasa de doble bisel. |
| `double-bezel-hover` | `0 0 0 1px rgba(255,255,255,0.15), inset 0 1px 0 rgba(255,255,255,0.20)` | Hover del bisel. |
| `slot-recessed` | `inset 0 2px 4px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.05)` | Ranuras, inputs, contadores. |
| `emerald-glow` | `0 0 20px -3px rgba(52,211,153,0.35)` | Botón/jewel activo. |
| `dock-ambient` | `0 25px 50px -12px rgba(0,0,0,0.95)` | Elevación máxima. |
| Sombra de consola | `0 -15px 35px rgba(0,0,0,0.9)` | La consola inferior "flota" sobre el contenido. |
| Sombra de inspector | `-10px 0 30px rgba(0,0,0,0.5)` | Separa el panel derecho. |
| Glow de LED | `0 0 6–12px rgba(52,211,153,0.3–0.9)` | LEDs, puntos de reproducción, iconos activos. |
| Glow de estrella | `drop-shadow(0 0 8px rgba(251,191,36,0.7))` | Estrellas activas. |
| Glow de BPM | `drop-shadow(0 0 8px #FBBF24)` | Icono de análisis en curso. |

**Regla de luz:** en modo claro las sombras exteriores se reducen a `0 1px 2px rgba(0,0,0,.04)` o
`0 4px 16px rgba(0,0,0,.06)`; los biseles interiores claros desaparecen.

### 3.5. Radios

| Radio | px | Uso |
| :--- | ---: | :--- |
| `rounded` | 4 | Pastillas de género, badges pequeños, teclas, pills de formato. |
| `rounded-md` | 6 | **Norma general**: botones, inputs, badges, carátulas, cápsulas, menús. |
| `rounded-lg` | 8 | Contenedores, bandejas de filtros, selects, dropzone exterior, tarjetas. |
| `rounded-xl` | 12 | Tarjetas de modales secundarios, cajas de análisis, error boundary. |
| `rounded-2xl` | 16 | Solo carcasa de `Modal` y `ConfirmModal`. |
| `rounded-full` | 9999 | Play circular, avatares de vinilo, LEDs, scrollbar, pills. |

**Prohibido:** `rounded-3xl`, radios mayores a 16 px en carátulas, o radios distintos en elementos
hermanos de una misma barra.

### 3.6. Escala tipográfica real

| Clase | px | Uso típico |
| :--- | ---: | :--- |
| `text-[9px]` | 9 | Excepción: badge "temas" en modo Diggin' y "MODIFICADO" en letras. **Deuda.** |
| `text-[10px]` | 10 | Contadores, tokens, pestañas de columnas, notas mono. |
| `text-[10.5px]` | 10.5 | Badges técnicos, BPM, Key, formato, género. Suelo recomendado. |
| `text-[11px]` | 11 | Etiquetas de formulario, rutas, subtítulos, metadatos secundarios. |
| `text-xs` | 12 | **Texto base de la interfaz**: botones, filas, inputs, pestañas. |
| `text-sm` | 14 | Títulos de modal, botón grande, cuerpo destacado. |
| `text-base` | 16 | Título de error boundary. |
| `text-lg` | 18 | Nombre de artista en modo Laptop. |
| `text-xl` | 20 | Nombre de artista en modo Monitor. |
| `text-2xl` | 24 | Nombre de artista grande, "next track" del reproductor. |
| `text-3xl` | 30 | Título editorial del reproductor (móvil/angosto). |
| `text-4xl`+ | 36+ | Título editorial y nombre de grupo; hasta `text-8xl` (96 px) en pantallas anchas. |

Pesos: 400 (cuerpo), 500 (medio), 600 (semibold), 700 (bold), 800/900 (títulos y cifras).
Los números siempre con `tabular-nums` cuando cambian en vivo (tiempos, contadores, BPM).

### 3.7. Iconografía

- Librería única: `lucide-react`. No se mezclan iconos de otras fuentes.
- Tamaños: 12 px (micro), 14 px (estándar en botones), 16 px (cabeceras), 20 px (modales),
  24–64 px (estados vacíos y avatares).
- Color: hereda del texto; los iconos activos llevan su acento + `drop-shadow` tenue.
- Trazo: por defecto 2; estrellas a 1.8.
- Los iconos nunca son el único indicador de estado: siempre hay color de fondo, borde o texto.

### 3.8. Paleta canónica de formatos de audio (`FormatBadge`)

Cuatro formatos tienen color propio y **inmutable** (se aplican con estilos inline para que el modo
claro no los altere). El resto queda neutro.

| Formato | Fondo | Texto | Borde | Glow |
| :--- | :--- | :--- | :--- | :--- |
| **FLAC** | `#428769` (verde salvia) | `#FFFFFF` | `#55A784` | `rgba(66,135,105,.45)` |
| **MP3** | `#BF4F4F` (rojo ladrillo) | `#FFFFFF` | `#DB6262` | `rgba(191,79,79,.45)` |
| **WAV / WAVE** | `#828E5D` (verde oliva) | `#FFFFFF` | `#9FB073` | `rgba(130,142,93,.45)` |
| **WMA** | `#9F5F97` (púrpura malva) | `#FFFFFF` | `#BF74B5` | `rgba(159,95,151,.45)` |
| **AAC / M4A / OGG / OPUS / AIFF / otros** | `rgba(255,255,255,.04)` | `#FFFFFF` | `rgba(255,255,255,.12)` | `rgba(255,255,255,.15)` |

**Técnica del badge:**

- Mono, bold, uppercase, `tracking-wider`, `rounded-md`, borde de 1 px.
- Bisel interno: `inset 0 1px 0 rgba(255,255,255,.22)`.
- Sombra exterior: `0 1px 4px <glow>`.
- Tamaños: `xs` (10 px), `sm` (10.5), `md` (12), `lg` (14).
- El bitrate o los bits se muestran a continuación en blanco 85% (formatos de color) o gris
  (neutros), con peso normal.
- En la cabecera, el punto de 6 px usa el color de fondo del formato; si es neutro, `#94A3B8`.

**Lógica de filtro:** la bandeja solo muestra formatos presentes; al seleccionar uno, el fondo del
botón se pinta con `backgroundColor: bg` y `boxShadow: 0 1px 6px <bg>66`. Los neutros usan
`rgba(255,255,255,.15)` para no desaparecer sobre el vidrio.

### 3.9. Rueda armónica Camelot (12 colores, dos paletas)

Archivo: `src/features/track-table/camelotColors.ts`. La rueda se usa en la columna **Key** y en los
badges del reproductor/explorador. Cada número tiene texto, fondo translúcido, borde y glow.

| # | Ejemplo musical | Oscuro (texto / fondo / borde) | Claro (texto / fondo / borde) |
| ---: | :--- | :--- | :--- |
| 1 | Abm / B | `#14B8A6` / `rgba(20,184,166,.16)` / `.45` | `#0F766E` / `rgba(20,184,166,.18)` / `#0D9488` |
| 2 | Ebm / F# | `#4ADE80` / `rgba(74,222,128,.16)` / `.45` | `#15803D` / `rgba(74,222,128,.22)` / `#16A34A` |
| 3 | Bbm / Db | `#A3E635` / `rgba(163,230,53,.16)` / `.45` | `#4D7C0F` / `rgba(163,230,53,.22)` / `#65A30D` |
| 4 | Fm / Ab | `#FACC15` / `rgba(250,204,21,.18)` / `.48` | `#A16207` / `rgba(250,204,21,.25)` / `#CA8A04` |
| 5 | Cm / Eb | `#FB923C` / `rgba(251,146,60,.16)` / `.45` | `#C2410C` / `rgba(251,146,60,.22)` / `#EA580C` |
| 6 | Gm / Bb | `#F87171` / `rgba(248,113,113,.16)` / `.45` | `#B91C1C` / `rgba(248,113,113,.22)` / `#DC2626` |
| 7 | Dm / F | `#EF4444` / `rgba(239,68,68,.16)` / `.45` | `#B91C1C` / `rgba(239,68,68,.22)` / `#EF4444` |
| 8 | Am / C | `#E879F9` / `rgba(232,121,249,.16)` / `.45` | `#A21CAF` / `rgba(232,121,249,.22)` / `#C026D3` |
| 9 | Em / G | `#A78BFA` / `rgba(167,139,250,.16)` / `.45` | `#6D28D9` / `rgba(167,139,250,.22)` / `#7C3AED` |
| 10 | Bm / D | `#60A5FA` / `rgba(96,165,250,.16)` / `.45` | `#1D4ED8` / `rgba(96,165,250,.22)` / `#2563EB` |
| 11 | F#m / A | `#38BDF8` / `rgba(56,189,248,.16)` / `.45` | `#0369A1` / `rgba(56,189,248,.22)` / `#0284C7` |
| 12 | C#m / E | `#2DD4BF` / `rgba(45,212,191,.16)` / `.45` | `#0F766E` / `rgba(45,212,191,.22)` / `#0D9488` |

- **Glow:** en oscuro `rgba(<color>,.30)`; en claro `rgba(<color>,.15)`.
- **Forma:** pastilla `rounded` con borde de 1 px, mono 10.5 px bold, `tabular-nums`.
- **Lectura de la paleta:** se elige en tiempo de render según
  `document.documentElement.classList.contains("light")`. Los nombres musicales (`Am`, `F#m`,
  `Db`, etc.) se mapean al número Camelot antes de colorear.
- **Lógica/limitación:** al cambiar de tema, los badges ya montados no se recalculan hasta que la
  tabla vuelva a renderizar. Es aceptable, pero conviene pasar el tema como dependencia.
- **Fallback:** si la clave no está en la rueda, se usa una pastilla cian genérica
  (`bg-sky-400/10 text-sky-400 border-sky-400/25`).

### 3.10. Scrollbars

**Oscuro (global):**

- Ancho 7 px, alto 9 px.
- Track `#070A0E`.
- Thumb `rgba(255,255,255,.22)`, radio completo, borde 1 px `rgba(0,0,0,.4)`.
- Hover del thumb: esmeralda translúcido `rgba(52,211,153,.6)`.
- La tabla sobreescribe: 8 px/10 px, track `#070b0e` con borde superior, thumb `slate-600/80`,
  hover esmeralda.

**Claro:**

- Track `#f1f5f9`.
- Thumb `#cbd5e1`, borde `#e2e8f0`.
- Hover `#94a3b8`.

**Lógica:** las barras son siempre visibles en la tabla (no auto-ocultas), porque el usuario necesita
saber que hay más columnas a la derecha.

---

## 🪟 7. Geometría General de la Ventana

### 4.1. Ventana nativa

| Propiedad | Valor | Implicación visual |
| :--- | :--- | :--- |
| Tamaño inicial | `1360 × 850` | Suficiente para tabla + inspector + consola. |
| Tamaño mínimo | `980 × 650` | Por debajo se activa el modo Laptop del Explorador y se ocultan etiquetas. |
| Decoraciones | `true` | Barra de título nativa del sistema; no se dibuja chrome propio. |
| Transparencia | `false` | No hay efecto acrílico de ventana; el vidrio es solo interno. |
| Fondo del documento | `#050505` | Evita flash blanco al abrir. |
| Overflow | `hidden` en `html/body/#root` | La app nunca hace scroll de página; cada panel scrollea. |
| Selección de texto | `select-none` global | Se habilita `select-text` en filename y en el título del reproductor. |

### 4.2. Mapa de regiones (modo Editor)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ CABECERA · RENGLÓN 1  (chasis #0B0F12, ~32 px)                               │
│ [● KumbiaTag] [ Editor | Explorador | Reproductor ]   [♪ pista] [12/340] [☀]│
├──────────────────────────────────────────────────────────────────────────────┤
│ CABECERA · RENGLÓN 2  (solo Editor, ~34 px)                                  │
│ [Examinar][↻][Ruta][F:\...] [🔍 Buscar] [Discrepancias][BPM][Sel][Desel] [🎛]│
├───────────────────────────────────────────────┬──────────────────────────────┤
│ TABLA DE PISTAS                               │ INSPECTOR (320 px)           │
│  thead degradado #0E141B → #090D12            │  ┌────────────────────────┐  │
│  ├ barra carpeta madre (38 px)                │  │ Carátula 192×192       │  │
│  ├ barra subcarpeta (32 px)                   │  ├────────────────────────┤  │
│  └ filas virtualizadas (36 px)                │  │ Formulario scrolleable │  │
│  barra de estado (24 px)                      │  │ [Guardar Etiquetas]    │  │
├───────────────────────────────────────────────┴──────────────────────────────┤
│ CONSOLA INFERIOR (64 px) — visible en TODAS las pestañas                     │
│ [⏮][▶][⏹][⏭][vol] ▮ [0:42/-2:13][FLAC] │ Título • Grupo • 🎤 Cantante      │
│                                          │ Álbum • [género] • 96.0 BPM • 8A │
│                                          │                        ★★★★☆     │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 4.3. Capas y z-index

| Capa | z-index | Elementos |
| :--- | ---: | :--- |
| Base | 0 | Contenido, filas, paneles. |
| Cabecera de tabla | 10 | `thead` sincronizado. |
| Barra de estado de tabla | 10 | Conteo de columnas/temas. |
| Deslizador de carpetas | 20 | Rail vertical. |
| Tooltip del deslizador | 50 | Pastilla flotante. |
| Cabecera / consola inferior | 30 | Persistentes sobre el contenido. |
| Backdrop de menú contextual | 40 | Captura clics fuera. |
| Modales, menús, drawers | 50 | Capa superior. |

### 4.4. Densidad y espaciado

- Unidad base: 4 px.
- Padding horizontal de barras: `px-3` (12) o `px-3.5` (14).
- Padding vertical de barras: `py-1` (24 px de alto), `py-1.5` (28), `py-2` (32).
- Separación entre grupos: `gap-1`, `gap-1.5`, `gap-2`, `gap-2.5`, `gap-3`.
- Filas de tabla: 36 px; cabeceras de carpeta: 38/32 px; cabecera de columnas: 28 px.
- Inspector: ancho fijo 320 px (`w-80 min-w-[320px] max-w-[320px]`).
- Consola inferior: 64 px (`h-16`) + 8 px de barra de progreso.
- Barra de estado de tabla: 24 px (`h-6`).
- Paneles laterales del Explorador: 224/240 px (Laptop) o 256/288 px (Monitor).

---

## 🎛️ 8. Cabecera y Barra de Herramientas

Archivo: `src/components/HeaderToolbar.tsx`.

### 5.1. Carcasa

- Contenedor raíz: `flex flex-col select-none text-xs z-30 shadow-2xl border-b border-white/[0.08] bg-[#050505]`.
- Dos renglones. El segundo **solo existe en la pestaña Editor** (Explorador y Reproductor usan solo
  el renglón 1 para ganar altura).
- En modo claro, el contenedor se vuelve blanco/gris claro por los overrides.

### 5.2. Renglón 1 — App shell

`bg-[#0B0F12] border-b border-white/[0.08] px-3.5 py-1.5 flex items-center justify-between gap-3`

**Izquierda:**

1. **Cápsula de marca**
   - Contenedor: `px-2.5 py-1 rounded-md bg-[#0B0F12] border border-white/[0.1]` + bisel superior.
   - Logo: cuadrado 20×20, `rounded-md`, fondo `emerald-500/10`, borde `emerald-500/30`, icono
     `Disc3` de 14 px esmeralda con giro lento y glow `0 0 10px rgba(52,211,153,.3)`.
   - Wordmark: `Kumbia` blanco + `Tag` esmeralda con `drop-shadow` verde. 12 px, bold, tracking tight.
   - **Lógica:** el logo gira solo con `animate-spin-slow` (clase no definida actualmente; ver 20).

2. **Isla de pestañas**
   - Contenedor: `bg-slate-100 dark:bg-[#050505] p-0.5 rounded-md border border-slate-200
     dark:border-white/[0.08] shadow-inner`. Es una placa hundida dentro del chasis.
   - Tres botones: Editor (`FileText`), Explorador (`Compass`), Reproductor (`Headphones`).
   - Cada botón: `px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5`.
   - **Activo:** `bg-white dark:bg-[#12181D] text-slate-900 dark:text-white border border-emerald-500/50`
     + `shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_8px_rgba(16,185,129,0.25)]`
     + `font-semibold`. Se lee como tecla iluminada.
   - **Inactivo:** texto `slate-600`/`slate-400`, hover `bg-slate-200/60` o `#12181D`.
   - Iconos siempre esmeralda, incluso en pestañas inactivas.
   - **Reproductor:** si hay reproducción, añade un LED de 8 px esmeralda con `animate-pulse` y glow.
   - Cambio de pestaña: `active:translate-y-[1px]` (ver nota de cascada en 13.2).

**Derecha:**

3. **Píldora "Ahora suena"** (solo `md+`, máx. 320 px)
   - `px-2.5 py-1 rounded-md bg-[#0B0F12] border border-emerald-500/30 hover:border-emerald-500/60`
     + bisel.
   - Icono `Volume2` que pulsa y brilla si está sonando; si no, gris.
   - Texto: título blanco semibold + `· Grupo` en `emerald-300/80`. Truncado.
   - Clic → cambia a la pestaña Reproductor.

4. **Ranura contador de selección**
   - `bg-[#050505] border border-white/[0.08] px-2.5 py-1 rounded-md text-[11px] font-mono`
     + sombra hundida.
   - `CheckSquare` esmeralda con glow; número seleccionado en esmeralda bold; `/` gris;
     total en `slate-300`; sufijo "audios" oculto en móvil.
   - **Lógica:** cuenta `selectedPaths.size / tracks.length` en vivo.

5. **Toggle de tema**
   - `px-2.5 py-1 rounded-md bg-[#0B0F12] border border-white/[0.1] hover:border-white/25` + bisel.
   - Oscuro activo → Sol ámbar con glow + label "Modo Claro" (`lg+`).
   - Claro activo → Luna índigo con glow + label "Modo Oscuro" (`lg+`).
   - El label desaparece por debajo de `lg`; queda solo el icono.

### 5.3. Renglón 2 — Chasis de herramientas (solo Editor)

`px-3.5 py-1.5 flex items-center justify-between gap-3 bg-[#0B0F12]`

**Bloque izquierdo (acciones):**

| Control | Apariencia | Lógica visual |
| :--- | :--- | :--- |
| **Examinar...** | `bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold` + sombra verde + bisel blanco | Único botón "jewel" de la barra. Abre selector nativo. |
| **Recargar** | Icono `RefreshCw` 14 px, `p-1.5`, `bg-[#0B0F12]`, borde blanco 8% | Gira y se vuelve esmeralda mientras carga. Deshabilitado sin carpeta. |
| **Detener** | `bg-red-950/80 border-red-500/50 text-red-200` + glow rojo + `animate-pulse` | Solo aparece durante escaneo. Abre confirmación. |
| **Ruta** | `px-2.5 py-1 rounded-md text-[11px] font-mono` | Activo: `#12181D` + borde 20%. Inactivo: `#0B0F12` + borde 8%. Alterna el input manual. |
| **Input de ruta** | `w-64 bg-black/80 ring-white/10 rounded-lg font-mono` + sombra hundida | Foco: ring esmeralda 60%. Enter dispara carga; `X` cierra. |
| **Slot de ruta actual** | `bg-black/70 ring-white/[0.08] rounded-lg text-[11px] font-mono` | Ancho máx. 240/360/500 px según breakpoint. Carpeta con 📁 esmeralda; vacío en itálica. |
| **Buscar** | `min-w-[180px] max-w-xs`, `pl-8 pr-7 py-1 rounded-md` | Icono `Search` a la izquierda; `X` de limpiar a la derecha. Foco borde esmeralda. |
| **Discrepancias** | Fondo `#12181D`, texto/borde esmeralda, icono `Sparkles` | Botón "inteligente". Label oculto en móvil. |
| **Analizar BPM** | Fondo `#12181D`, texto/borde ámbar, icono `Activity` | En curso: fondo ámbar oscuro, texto ámbar, `Loader2` girando, porcentaje mono, `animate-pulse`. |
| **Seleccionar todo** | Fondo `#12181D`, texto/borde cian, `CheckSquare` | Atajo Ctrl+A. |
| **Deseleccionar** | Fondo `#12181D`, texto neutro, borde blanco 10%, `Square` | Muestra `(n)` en mono. Atajo Esc. |

**Bloque derecho (bandeja de formatos):**

- Contenedor: `bg-black/60 ring-1 ring-white/[0.08] p-0.5 rounded-lg` + sombra hundida. Es una
  bandeja empotrada.
- Etiqueta: `Filter` esmeralda + `AUDIO:` 10 px uppercase (solo `xl+`).
- Botón `TODOS (n)`: activo con degradado `emerald-500 → emerald-600`, texto `slate-950`, sombra
  verde; inactivo gris con hover blanco 4%.
- Cada formato presente: punto de color de 6 px + sigla + conteo entre paréntesis.
  - Activo: fondo del color canónico del formato, texto blanco, `ring-white/30`, glow del color.
  - Formatos neutros activos: fondo `rgba(255,255,255,.15)`, texto blanco.
- **Lógica:** la lista se construye solo con formatos realmente presentes en la biblioteca
  (`Set` de `track.format`), ordenados alfabéticamente, con conteos en vivo. No hay filtros vacíos.

### 5.4. Estados de botón en la cabecera

| Estado | Tratamiento |
| :--- | :--- |
| Reposo | Superficie + borde 8–10% + bisel. |
| Hover | Superficie `#12181D`, borde 15–25%, texto más claro. |
| Activo/pulsado | Translación 1 px o escala 0.982 + sombra interior. |
| Deshabilitado | `opacity-30`–`40`, `cursor-not-allowed`, sin hover. |
| En curso | Icono girando + color de acento + `animate-pulse`. |
| Seleccionado | Fondo del acento + borde del acento + glow. |

---

## 📊 9. Tabla de Pistas (Editor Virtualizado)

Archivo: `src/features/track-table/TrackTable.tsx` (+ `TableColumns.tsx`,
`ColumnHeaderMenu.tsx`, `FolderQuickScrubber.tsx`).

### 6.1. Estructura y virtualización

- Contenedor principal: `flex-1 flex min-h-0 relative overflow-hidden`.
- Cabecera y cuerpo comparten `gridTemplateColumns`: **38 px fijos para selección** + ancho de cada
  columna activa. Ancho mínimo total: 800 px.
- Cabecera sincronizada: `overflow-hidden` + scroll horizontal por rueda vertical.
- Cuerpo: `overflow-y-auto overflow-x-auto` con scrollbars siempre visibles.
- Virtualización con `@tanstack/react-virtual`:
  - Carpeta madre: 38 px.
  - Subcarpeta/álbum: 32 px.
  - Pista: 36 px.
- Cada fila se posiciona en absoluto con `translateY(start)` y `minWidth` total.

### 6.2. Cabecera de columnas

- Contenedor: degradado vertical `#0E141B → #090D12`, borde inferior 8%, highlight interior
  superior, `shadow-sm`.
- Grid: `px-2 py-1`, celda de 28 px de alto (`h-7`), texto 12 px semibold sans.
- Orden por clic; flecha `▲/▼` de 10 px esmeralda junto al label.
- Reordenamiento por arrastre:
  - Columna arrastrada: `opacity-30`.
  - Columna destino: `bg-emerald-950/90`, `border-l-4 border-emerald-400`, sombra esmeralda.
- Redimensionado: asa invisible de 6 px (`w-1.5`) al borde derecho; hover/activo esmeralda.
  Doble clic autoajusta.
- Clic derecho → menú de columnas (sección 11.8).
- Columna de selección: checkbox maestro de 14 px + botón para colapsar/expandir todas las
  carpetas (`ChevronsDownUp` gris / `ChevronsUpDown` teal).
- **Lógica del checkbox maestro:** soporta estado indeterminado (algunas pistas seleccionadas).

### 6.3. Columnas y semántica cromática

| Columna | Ancho def. | Tipografía | Color en oscuro | Color en claro | Detalle |
| :--- | ---: | :--- | :--- | :--- | :--- |
| Selección | 38 | — | — | — | LED + checkbox. |
| Archivo | 220 | Mono 11 | `slate-300`, hover blanco | `slate-700` | Iconos de carátula y letra. `select-text`. |
| Cantante | 150 | Sans 12 medium | `sky-400` | `sky-700` | Vacío: `-` itálico `slate-600`. |
| Grupo | 170 | Sans 12 medium | `slate-200` | `slate-800` | — |
| Título | 200 | Sans 12 semibold | `slate-50`; sonando `emerald-400` | `slate-900`; sonando `emerald-600` | Es el ancla visual de la fila. |
| Álbum | 170 | Sans 12 medium | `teal-300` | `teal-700` | — |
| Pista | 65 | Mono 11 centrado | `slate-400` | `slate-600` | Formato `n/total`. |
| Año | 65 | Mono 11 centrado | `slate-400` | `slate-600` | — |
| Género | 110 | Pastilla 10.5 semibold | Fondo púrpura 10%, texto `purple-300`, borde 25% | Fondo `#f3e8ff`, texto `#7e22ce`, borde `#d8b4fe` | Única pastilla de la tabla. |
| Compositor | 140 | Sans 11 | `slate-400` | `slate-600` | — |
| Catálogo | 110 | Mono 11 semibold | `amber-400/90` | `amber-800` | Código de vinilo/cassette. |
| Sello | 130 | Sans 12 semibold | `orange-400` | `orange-700` | — |
| BPM | 75 | Mono 11 bold centrado | `amber-400` | `amber-700` | Si analiza: `Activity` ámbar pulsante. |
| Key | 70 | Mono 10.5 bold centrado | Color Camelot | Color Camelot claro | Pastilla con borde y glow según rueda. |
| Formato | 75 | Mono 10 bold centrado | Badge canónico | Badge canónico | Ver 3.8. |
| Letra | 70 | Mono 10 semibold centrado | Pastilla cian LRC | Pastilla cian clara | Icono `ScrollText`. |
| Comentario | 180 | Sans 11 | `slate-500` | `slate-500` | Sin acento. |

**Iconos dentro de Archivo:**

- Carátula incrustada: `ImageIcon` ámbar, relleno 20%, glow `0 0 4px rgba(245,158,11,.5)`.
- Letra incrustada: `ScrollText` cian, relleno 20%, glow `0 0 4px rgba(56,189,248,.6)`.
- Si no existen, se reserva un hueco de 14×14 para que los nombres queden alineados.

### 6.4. Matriz de estados de fila (comportamiento real del código)

| Estado | Fondo | Borde izquierdo | Texto base | Extras |
| :--- | :--- | :--- | :--- | :--- |
| **Reposo** | Transparente; hover `#12181D` | 2 px transparente | `slate-50` | Checkbox normal. |
| **Solo reproducción** | `emerald-400/[0.04]`; hover `#12181D` | 2 px `emerald-400` | `emerald-400` | LED de 6 px pulsante; título semibold. |
| **Solo selección** | `yellow-400/[0.18]`; hover `0.25` | 4 px `yellow-400` | `white` | Checkbox amarillo; sombra interior ámbar `0 0 12px`. |
| **Reproducción + selección** | `yellow-400/[0.22]`; hover `0.28` | 4 px `yellow-400` | `white` | LED + checkbox; glow interior ámbar. |

- Línea inferior de cada fila: `border-b border-white/[0.04]`.
- Fila con indentación (subcarpeta): `pl-6` además del `px-2`.
- En modo claro el estado de selección usa `#fef9c3` y borde `#ca8a04`.
- **Nota:** el manual canónico describe la selección en cian; el código actual usa amarillo. Es una
  divergencia real (sección 20). El amarillo se eligió por máxima visibilidad sobre filas alternas y
  para no competir con el cian de cantante/key.

### 6.5. Carpetas: dos niveles jerárquicos

**Nivel 1 — Carpeta madre (38 px):**

- Degradado horizontal `#0D1E26 → #09151C → #071015`, hover `#112732 → #0A1820`.
- Bordes superior/inferior `emerald-500/30`, `ring-1` interior blanco 5%, highlight superior.
- Texto `teal-100`; nombre en mono 13 px bold blanco.
- Iconos: chevron `ChevronDown/Right` esmeralda, carpeta abierta/cerrada esmeralda.
- Checkbox propio para seleccionar toda la carpeta (soporta indeterminado).
- Badges (todos `rounded`, mono 11 px):
  - Subcarpetas: fondo `teal-950/80`, borde teal 40%, texto `teal-300`.
  - Audios: fondo `emerald-950/80`, borde esmeralda 40%, texto `emerald-300`, bold.
  - Imágenes: fondo `amber-950/80`, borde ámbar 40%, texto `amber-300`.
  - Letras: fondo `sky-950/80`, borde cian 40%, texto `sky-300`.
- Extremo derecho: `(n temas en total)` o `(clic para expandir grupo)` en teal 70%.
- Clic en cualquier parte alterna el colapso.

**Nivel 2 — Subcarpeta / álbum (32 px):**

- Degradado `#0B1721 → #081118 → #060C12`, hover `#10202E → #0A151E`.
- Borde teal/cian 25%; indentación izquierda `pl-8`.
- Icono `Disc` cian; chevron cian; nombre mono 12 px semibold `slate-100`.
- Badges más compactos: audios teal, imágenes ámbar, letras cian (fondo 60%).
- Extremo derecho: `(n temas)` o `(minimizado)`.
- Checkbox de selección del álbum.

**Lógica de jerarquía:** la carpeta madre agrupa por directorio de primer nivel; la subcarpeta por
álbum/directorio interno. El deslizador vertical salta entre carpetas madre, no entre pistas.

### 6.6. Barra de estado inferior de la tabla

- Altura 24 px, `bg-[#070B0E]`, borde superior 8%.
- Izquierda: botones `‹` y `›` para desplazar columnas 250 px + ayuda "Shift + Rueda o arrastrar
  barra" (oculta en móvil).
- Derecha: `N columnas activas · X temas · Y seleccionados`.
  - Temas en esmeralda; seleccionados en cian.
- Tipografía mono 10–11 px, `select-none`.

### 6.7. Deslizador rápido de carpetas (FolderQuickScrubber)

- Se muestra solo si hay **más de una carpeta madre**.
- Posición: `absolute right-1 top-8 bottom-3 w-6`, sobre la tabla.
- Arriba/abajo: `ChevronUp/Down` teal 14 px, hover blanco con fondo teal oscuro.
- Rail: línea de 6 px `teal-950/70`, borde teal 20%, hover borde teal 50%.
- Thumb: 14×16 px, `emerald-400`, radio, borde blanco 60%, sombra esmeralda; cursor grab/grabbing.
- **Lógica:** la posición del thumb refleja `scrollTop / (scrollHeight - clientHeight)`.
  Al hacer clic o arrastrar se calcula la carpeta por proporción vertical y se salta a su índice.
- **Tooltip flotante:** pastilla `#091B22`, borde `emerald-400/80`, `rounded-md`, sombra negra.
  Muestra: icono carpeta esmeralda, nombre blanco bold, `• N temas` esmeralda, y opcionalmente
  conteos de imágenes (ámbar) y letras (cian). Aparece a la derecha del cursor (`right-10`),
  `fixed`, `pointer-events-none`, tipografía mono 12.

### 6.8. Estados vacíos y de carga

- **Cargando:** banner superior `bg-emerald-950/40 border-b border-emerald-500/30`, texto
  esmeralda mono; spinner + `Cargando pistas: X de Y (Z%)`; barra de 144 px con relleno esmeralda.
- **Tabla vacía (cargando):** spinner esmeralda de 24 px + "Escaneando archivos de audio..." y
  contador mono.
- **Tabla vacía (sin datos):** "No hay pistas en la lista actual." semibold + instrucción mono para
  usar "Examinar Carpeta...".
- Ningún estado vacío usa ilustraciones; solo icono, texto y jerarquía.

### 6.9. Renombrado inline

- Se activa con clic pausado sobre el nombre de archivo.
- Input mono dentro de la celda:
  - Normal: `bg-black/90 text-emerald-200 ring-1 ring-emerald-500` + glow.
  - Error: `bg-red-950/80 text-red-200 ring-1 ring-red-500` + glow rojo.
- Enter confirma; Escape cancela; blur confirma.
- Mantiene los iconos de carátula/letra a la izquierda.

---

## 🔍 10. Inspector de Metadatos

Archivo: `src/features/inspector/MetadataEditor.tsx` (+ `CoverArtDropzone.tsx`,
`FullCoverModal.tsx`).

### 7.1. Carcasa

- `aside` de ancho fijo 320 px, `bg-white dark:bg-[#0B0F12]`, borde izquierdo 8%.
- En oscuro: sombra `-10px 0 30px rgba(0,0,0,.5)` para separarlo de la tabla.
- Estructura vertical: cabecera (altura natural) + formulario scrolleable + barra de guardado sticky.

### 7.2. Estado sin selección

- Centrado vertical y horizontal, texto centrado, `select-none`.
- Icono: cuadrado 48×48 `rounded-md` fondo `#050505`, borde blanco 10%, `Music2` gris, bisel.
- Título: "Sin Selección" 14 px semibold `slate-300`.
- Texto: 11 px `slate-500`, máx. 200 px de ancho.
- Sin botones: la acción está implícita en la tabla.

### 7.3. Cabecera del inspector

- `p-3`, borde inferior 8%, fondo `#0B0F12` (o `slate-50` en claro).
- **Selección simple:** icono `Tag` esmeralda + título de la pista truncado (o filename) en 12 px
  semibold + `FormatBadge` a la derecha.
- **Selección múltiple:** icono `Layers` + "Edición en Lote (n pistas)" en ámbar semibold.
- No hay botón de cerrar: el panel es persistente.

### 7.4. Módulo de carátula (`CoverArtDropzone`)

**Carcasa exterior (CNC):**

- `p-1 rounded-lg bg-slate-100 dark:bg-black/70 ring-1 ring-white/[0.1]` + sombra hundida doble
  (`inset 0 2px 6px rgba(0,0,0,.9), 0 10px 25px rgba(0,0,0,.6)`).
- Zona interior: **192×192 px** (`w-48 h-48`), `rounded-md`, borde discontinuo
  `border-dashed border-white/10`, fondo `#070A0E`.

**Estados:**

1. **Vacío:** icono `UploadCloud` 20 px en cuadrado 40×40 con ring 8%;
   "Arrastra una carátula" 11 px semibold; "o haz clic para examinar" 10 px mono.
   Todo el bloque es un `<label>` clicable.
2. **Optimizando:** `Loader2` esmeralda girando; "Optimizando HD..." 11 px mono bold;
   "Preservando 2048px sin pérdidas" 10 px mono; animación pulse.
3. **Inspeccionando lote:** `Disc` teal girando; "Inspeccionando lote..." teal bold;
   "n pistas seleccionadas" gris.
4. **Carátula única:** imagen `object-cover`, zoom 105% al hover (500 ms).
   Barra de acciones al hover: velo negro 75% + botones:
   - Cambiar (esmeralda, `UploadCloud`).
   - Guardar solo carátula (esmeralda 600, `Save`) — solo si está modificada.
   - Eliminar (rojo 600, `Trash2`).
5. **Modo Diggin' (varias carátulas distintas en un lote):** pila de hasta 4 fundas en 3D.
   - Offsets por profundidad: `(0,0,0°,1)` → `(10,-7,3°,0.96)` → `(18,-13,6°,0.92)` →
     `(26,-18,9°,0.88)`; opacidad 1 → 0.85 → 0.7 → 0.55; z 30 → 5.
   - La funda frontal muestra un vinilo saliendo por la derecha (`-right-3`, disco negro con
     surcos, etiqueta ámbar).
   - Badge de pistas con esa carátula: `bg-black/80`, borde blanco 20%, texto esmeralda 9 px mono.
   - Hover frontal: velo negro 75% + acciones (unificar lote con `Wand2`, subir nueva, eliminar).
   - Transición entre fundas: 300 ms.
6. **Controles Diggin':** barra `bg-[#070A0E] border-amber-500/30`, flechas ámbar, `Disc` ámbar,
   "1 de N" blanco bold, "N temas" ámbar. Debajo, botón ancho "Unificar lote con esta carátula"
   (fondo ámbar 20%, borde 40%, texto ámbar).

**Barra de información TagScanner:**

- `bg-[#070A0E] border-white/[0.08]`, mono 11 px.
- Formato en esmeralda bold · resolución `WxH` · peso.
- Botón de ojo (`Eye`) cian a la derecha → abre `FullCoverModal`.

**Badges bajo la carátula:**

- Optimización: fondo `emerald-950/60`, borde esmeralda 30%, texto esmeralda:
  `Optimizada: N KB (-X%)`.
- Carátula común: fondo `teal-950/60`, borde teal 30%: `Carátula común (n pistas)`.
- Aviso sin carátula: texto ámbar 10 px mono: `* Ninguna pista seleccionada tiene carátula`.
- Botón "Guardar Carátula" (solo si cambió): ancho completo, esmeralda, texto `slate-950`,
  sombra verde, icono `Save` o spinner.

### 7.5. Formulario

Contenedor: `p-3.5 space-y-3`, scroll vertical propio.

**Sección "Principal":**

- Encabezado: icono `Tag` + texto 11 px bold `teal-400` uppercase tracking-wider, borde inferior.
- Campos en este orden exacto:
  1. Pista # / Total (dos inputs mono centrados, separados por `/`).
  2. Título (deshabilitado en lote).
  3. Grupo (`artist`).
  4. Álbum (`album`).
  5. Cantante (`album_artist`).
  6. Año + Género (grid 2 columnas).
  7. Comentario.
  8. **Caja BPM + Clave:** contenedor `bg-[#050505] p-2 rounded-md border-white/[0.08]`;
     BPM en mono ámbar; Clave en mono cian.
  9. Compositor.
  10. Conductor / Director.
  11. Editor / Sello Discográfico.
  12. **Caja de catálogo:** `bg-[#050505] p-2 rounded-md border-amber-500/30`;
     input mono ámbar semibold. Es el único campo con borde ámbar permanente.
  13. **Caja de letra:** `bg-[#050505] p-2 rounded-md border-white/[0.08]`; etiqueta 11 px;
     indicador "MODIFICADO" ámbar 9 px; `textarea` de 4 filas, mono, redimensionable vertical,
     ring ámbar si dirty o ring esmeralda al foco.

**Inputs (`Input.tsx`) — estados:**

| Estado | Apariencia |
| :--- | :--- |
| Reposo | `bg-white dark:bg-[#050505]`, borde `slate-300`/`white/8`, `rounded-md`, texto 12 px medium, placeholder itálico mono. |
| Foco | Borde cian, ring 1 cian 20–25%, `outline-none`. |
| Dirty | Borde ámbar 60%, fondo ámbar 2%, badge `● PENDIENTE` ámbar 10.5 px mono bold. |
| Error | Borde rojo 80%, foco rojo; mensaje 10 px rojo mono. |
| Múltiples valores | Placeholder `<MÚLTIPLES VALORES>` en gris itálico mono. |
| Deshabilitado | `opacity` reducida por el navegador; sin foco. |
| Helper | 10 px `slate-500` mono. |

**Lógica dirty:** se compara el valor actual contra el valor del archivo (simple) o contra el valor
común del lote (múltiple). Solo los campos realmente distintos muestran PENDIENTE. Esto evita ruido
visual al seleccionar varias pistas.

### 7.6. Barra de guardado sticky

- `sticky bottom-0`, degradado desde el fondo del panel hacia transparente, padding inferior.
- Si guarda: tarjeta `bg-[#050505] border-emerald-500/40`, texto esmeralda mono 11 px con spinner y
  `Guardando X de Y etiquetas...` + porcentaje; barra de 6 px con degradado
  `emerald-500 → teal-400` y borde blanco 10%.
- Botón principal: ancho completo, variante primaria, icono `Save`/`Loader2`.
  - Simple: "Guardar Etiquetas".
  - Lote: "Guardar en Lote (n pistas)".
  - Guardando: "Guardando (x/y)...".
- Sombra verde `0 4px 15px rgba(52,211,153,.35)` para anclar la acción.

---

## 🎧 11. Consola Inferior de Reproducción

Archivo: `src/components/MusicBeeBottomPlayer.tsx`.

Es persistente en **las tres pestañas** y constituye el "doble piso" característico de MusicBee.

### 8.1. Carcasa

- `footer h-16 bg-[#0B0F12] border-t border-white/[0.08] px-3 sm:px-4`, `flex flex-col`,
  `z-30`, sombra superior `0 -15px 35px rgba(0,0,0,.9)`.
- Contiene: barra de progreso (8 px) + renglón principal (56 px restantes).
- `select-none`; el texto de la pista no se selecciona.

### 8.2. Barra de progreso (fader)

- Altura 8 px (`h-2`), hover 10 px (`h-2.5`), transición.
- Fondo `#050505`, bordes superior/inferior `emerald-500/30`, sombra interior.
- Delimitadores de inicio y fin: barras de 4 px esmeralda con glow `0 0 8px rgba(52,211,153,.9)`.
- Relleno: degradado horizontal `emerald-600 → emerald-400 → teal-300`, glow esmeralda.
- Scrubber: punto blanco de 12 px, borde 2 px `slate-950`, glow esmeralda, escala 125% al hover.
- Clic en cualquier punto busca (`seek`) por proporción.
- Tooltip nativo: `tiempo actual / duración`.

### 8.3. Transporte (izquierda)

| Control | Icono | Apariencia |
| :--- | :--- | :--- |
| Aleatorio | `Shuffle` 14 | Activo: esmeralda + fondo 15% + ring 30%. Inactivo: gris, hover blanco. |
| Anterior | `SkipBack` 16 | Gris → blanco. |
| **Play/Pause** | `Play`/`Pause` 16 | **Botón joya**: círculo 36 px, degradado `emerald-400 → emerald-600`, icono `slate-950` relleno, sombra `0 2px 12px rgba(52,211,153,.4)` + bisel; hover más claro; `active:scale-[0.92]`. |
| Stop | `Square` 14 | Gris → rojo, hover fondo rojo 10%. |
| Siguiente | `SkipForward` 16 | Gris → blanco. |
| Repetir | `Repeat`/`Repeat1` 14 | Activo igual que aleatorio. |

### 8.4. Volumen

- Cápsula: `bg-[#050505] ring-1 ring-white/[0.06] px-2 py-1 rounded-md` + sombra interior.
- Icono `Volume2`; si mute o volumen 0 → `VolumeX` rojo.
- Slider nativo de 56/64 px, pista blanca 10%, `accent-emerald-400`, hover pista 20%.
- Tooltip: `Volumen: N%`.

### 8.5. Separadores fluorescentes

Dos barras verticales de **2×20 px**, esmeralda, radio completo, con doble glow
(`0 0 8px #34d399, 0 0 2px #ffffff`). Separan: transporte/volumen ↔ tiempo ↔ formato.

### 8.6. Tiempo y formato

- Cápsula `bg-[#050505] border-white/[0.08] rounded-md px-2 py-0.5` mono 11 px bold.
- Tiempo transcurrido: `emerald-300`.
- Separador `/` blanco 20%.
- Tiempo restante: `slate-400`; **si quedan menos de 30 s y hay duración**, pasa a `red-400`
  con `animate-pulse`. Es la única alerta temporal de la app.
- `FormatBadge` tamaño `xs` a la derecha.

### 8.7. Zona central (doble piso)

Contenedor: `flex flex-col justify-center min-w-0 flex-1 px-3 border-x border-white/[0.06]`.

**Piso 1 — identidad:**

- Título: 12 px semibold `slate-50`, truncado.
- Separador `•` gris.
- Grupo: 12 px medium `emerald-400`.
- Cantante: 11 px `sky-400` con prefijo 🎤.
- Si no hay cantante distinto del grupo, no se duplica.

**Piso 2 — contexto técnico:**

- Álbum: 11 px itálico `slate-400`; si falta, "Sin Álbum" en `slate-500`.
- Género: pastilla `rounded px-1.5 py-0.2 bg-purple-400/10 text-purple-300 border-purple-400/25`
  10.5 px.
- BPM: 10.5 px mono bold ámbar; clic abre el modal DSP; hover subrayado.
- Key: 10.5 px mono bold cian; clic abre DSP.
- Si no hay BPM ni Key: enlace "Analizar BPM" cian con icono `Activity`.
- Todos los separadores son `•` en `slate-600`.

**Sin pista:** texto único 12 px itálico `slate-500`:
"Sin pista en reproducción. Haz doble clic en una canción para reproducir."

### 8.8. Rating (derecha)

- Cápsula `bg-[#050505] px-2 py-1 rounded-md border-amber-500/40` + glow ámbar tenue.
- 5 estrellas de 14 px, `strokeWidth 1.8`.
- Activas: relleno y trazo ámbar + `drop-shadow(0 0 8px rgba(251,191,36,.7))`.
- Inactivas: relleno transparente, trazo ámbar 70%; hover ámbar claro.
- Hover: escala 125%.
- Clic en la misma estrella = 0 (quitar rating).
- No se muestra si no hay pista.

---

## 🧭 12. Vista Explorador

Archivo: `src/features/explorer/ExplorerView.tsx`.

### 9.1. Estructura de tres columnas

```
┌──────────────┬──────────────────────────────────────────┬──────────────┐
│ 1. DIRECTORIO│ 2. ARTISTA / DISCOGRAFÍA                 │ 3. MÁS SONADAS│
│ (colapsable) │                                          │ (colapsable) │
│ Navegar por  │ [foto] NOMBRE  [▶]                       │ Top played   │
│ Género       │ ▶ plays · N producciones · N temas       │ + Ahora suena│
│ Buscar       │ [Discografía][Similares][Estadísticas]   │              │
│ Ordenar      │ ┌──────────────────────────────────────┐ │              │
│ ● Artistas   │ │ Vinilo / portada │ Lista de temas   │ │              │
│ ○ Artistas   │ └──────────────────────────────────────┘ │              │
└──────────────┴──────────────────────────────────────────┴──────────────┘
```

- Fondo general `#050505`; columnas laterales con degradados verticales.
- Ambas laterales se pueden ocultar con chevrons; la central se expande.
- La barra lateral izquierda arranca con degradado `#080C10 → #050505`.
- La derecha usa `#07090C` **sin variante clara**, por lo que en modo claro queda oscura (deuda).

### 9.2. Columna 1 — Directorio

**Anchos:** Laptop `w-56 md:w-60`; Monitor `w-64 md:w-72`. Transición 300 ms.

- **Selector "Navegar Por":** etiqueta 10 px mono esmeralda uppercase + contador.
  `select` con `bg-[#0c1015] border-white/[0.12] rounded-lg px-2.5 py-1.5`; foco borde esmeralda
  + ring 40%. Opciones con emoji: Cantantes 🎤, Grupos 👥, Álbumes 💿, Géneros 🎵, Años 📅,
  Disqueras 🏛️.
- **Filtro por género:** segundo `select`, con "Todos los géneros (n)" y conteos.
  Enlace "Limpiar" esmeralda cuando hay filtro.
- **Buscador:** fondo `black/80`, ring 8%, `rounded-lg`, icono lupa, placeholder
  "Buscar en el catálogo...", `✕` para limpiar.
- **Barra de orden:** "ORDENAR:" + tres pills `A-Z`, `N° Temas`, `Plays`.
  - Activa: `bg-emerald-500/20 text-emerald-300 border-emerald-500/40` bold + flecha ▲/▼.
  - Inactiva: gris, hover blanco.
- **Lista de artistas:**
  - Fila `p-2.5 flex gap-3`, borde inferior `white/3%`.
  - Avatar circular 36 px:
    - Activo: degradado `emerald-950 → black`, texto esmeralda, borde esmeralda 50%,
      glow `0 0 10px rgba(52,211,153,.3)`.
    - Inactivo: `#0d1217`, texto gris, borde 8%.
    - Iniciales de hasta 2 palabras o `♪`.
  - Nombre truncado 12 px medium.
  - Línea inferior 10 px mono: `n temas` + `▶ n` reproducciones en esmeralda bold.
  - **Fila activa:** degradado `from-emerald-950/70 to-transparent`, texto `emerald-200`,
    borde izquierdo de 4 px esmeralda, semibold.
  - Hover inactivo: `bg-white/[0.03]`.
- **Vacío:** texto itálico centrado "No se encontraron resultados para ...".

### 9.3. Columna 2 — Cabecera del artista

- Contenedor: degradado vertical `#0A0F16 → #070B10 → #050505`, borde inferior 8%.
- Renglón 1:
  - Botón colapsar izquierda: `bg-black/60 border-white/[0.1] rounded-lg p-1.5`, chevron esmeralda.
  - Foto/avatar: 44 px (Laptop) o 56 px (Monitor), `rounded-lg`, `ring-2 ring-emerald-500/40`,
    sombra; si no hay arte, iniciales esmeralda grandes.
  - Nombre: 18–24 px black, blanco, tracking tight, truncado.
  - Botón Play All: círculo 28 px esmeralda con `Play` `slate-950` y glow.
  - Stats: `▶ n reproducciones` esmeralda bold · `n producciones` blanco · `n temas locales`
    gris; mono 11–12 px.
- Renglón 2 (pestañas):
  - Fondo `#070A0E`, borde superior 6%.
  - Tres pestañas con borde inferior de 2 px:
    - Activa: borde y texto esmeralda, bold.
    - Inactiva: borde transparente, gris, hover blanco.
  - Cada una lleva contador en pastilla `bg-white/[0.06]` 10 px mono.
  - Iconos: `Disc`, `Sparkles`, `Activity`.
- **Selector de densidad Laptop/Monitor:** cápsula `bg-black/70 border-white/[0.1]` con dos botones;
  activo `bg-emerald-500/25 text-emerald-300 border-emerald-500/40` + icono.
  - Lógica: se guarda en `localStorage` (`kumbia_explorer_density`); si no hay valor manual, se
    elige automáticamente `laptop` cuando `innerHeight < 860`.
- Botón "Editar Tags": `bg-[#0e141c] border-white/[0.08] rounded-lg`, icono `Edit3` cian.
- Botón colapsar derecha: igual que el izquierdo, chevron invertido.

### 9.4. Escenario de vinilo + tracklist

- Contenedor central: `bg-[#070B10] border-white/[0.08] rounded-lg`, sombra 2xl.
- Cabecera de la tarjeta: `bg-black/40`, título del release + botón "Reproducir" esmeralda
  (`bg-emerald-500/15 border-emerald-500/40`).
- Zona superior: portada grande tipo vinilo (hasta ~260 px) con marco oscuro; hover muestra velo
  negro 40% + icono de reproducción.
- Ficha bajo la portada: iconos y pastillas:
  - Cantante `User` esmeralda.
  - Grupo `Users` teal.
  - Año `Calendar` ámbar + pastilla `bg-white/[0.06]`.
  - Sello `Disc` cian + pastilla.
- Tracklist: `table` fija con columnas `9 / 36% / 24% / 16 / 14 / 12 / 14 / 12`.
  - `thead` sticky, `bg-[#0B0F12]`, 10 px mono uppercase, borde inferior 6%.
  - Filas 6–8 px de padding vertical, borde `white/4%`.
  - Hover `bg-white/[0.03]`.
  - Pista sonando: texto esmeralda, icono `Pause` visible; en reposo, `Play` al hover.
  - BPM: pastilla `bg-emerald-500/10 text-emerald-400` 10 px bold.
  - Key: pastilla `bg-sky-500/10 text-sky-400`.
- Paginación inferior: botones `‹ ›` 24 px, fondo `black/60`, borde 8%, hover blanco 8%.
- Otras pestañas:
  - **Similares:** tarjetas `bg-[#0b1016] border-white/[0.08] rounded-xl`; avatar cuadrado 48 px
    con iniciales esmeralda; afinidad y acciones.
  - **Estadísticas:** tarjetas mono con cifras; barras y desgloses.
- Estado sin artista: icono `Disc` 48 px gris + texto centrado.

### 9.5. Columna 3 — Más reproducidas

- `aside` de 224–288 px, `bg-[#07090C]`, borde izquierdo 8%.
- Cabecera `bg-[#090D12]` con título y contador.
- Filas: `p-2 rounded-lg bg-black/40 border-white/[0.04]`, hover `bg-white/[0.03]`.
- Posición numérica mono 10 px gris; título truncado; plays en esmeralda.
- "Ahora suena": bloque con la pista actual, portada pequeña y LED.

### 9.6. Menú contextual del Explorador

- `fixed z-50 w-56 bg-[#0c1218] border-white/[0.12] rounded-xl`
  + sombra `0 15px 35px rgba(0,0,0,.95)`, `py-1.5`.
- Ítems 12 px, separados por `divide-y divide-white/[0.06]`.
- Hover `bg-white/[0.06]`; acciones destructivas en rojo.
- Se cierra al clic fuera (listener global) y con Escape.

### 9.7. Fallbacks de carátula

- Sin imagen y con artista: degradado `#16212E → #090E15 → black`, vinilo genérico con etiqueta
  ámbar.
- Sin imagen y sin artista: degradado `red-950 → #120505 → black`, vinilo rojo con centro oscuro.
- En modo claro, los degradados rojo/marino se convierten en versiones pastel (`#fee2e2→#fecaca`,
  `#e0f2fe→#f1f5f9`).

---

## 📻 13. Vista Reproductor Inmersivo

Archivo: `src/features/player/PlayerView.tsx`.

### 10.1. Estructura

- `flex-1 flex overflow-hidden bg-[#050505]`, 50/50 en escritorio (`md:w-1/2`), apilado en móvil.
- Mitad izquierda: carátula estática gigante + overlays.
- Mitad derecha: ficha editorial (grupo, metadatos, título, resumen de 3 pistas).
- Drawer de cola oculto a la derecha.

### 10.2. Mitad izquierda — Carátula

- Fondo `#040404`, borde derecho 8%, padding 16/24/32 según breakpoint.
- Imagen: `object-contain` (nunca se recorta), `rounded-lg`, `ring-1 ring-white/10`,
  sombra `0 20px 50px rgba(0,0,0,.9)`, `pointer-events-none`.
- **Sin carátula:** panel con degradado `#1C080E → #0D0714 → #040810`, halo radial rojo 18%,
  disco de 144 px con borde y `Disc` rosa.
- **Overlay superior izquierdo:** botón volver tipo píldora `rounded-full bg-black/50 border-white/20`
  con `ArrowLeft`, texto 12 px bold uppercase tracking-wider, `backdrop-blur-md`.
  A su lado, sello tipográfico "KUMBIATAG" 11 px mono uppercase blanco 70%.
- **Overlay inferior izquierdo:** botón "Reproducir todo" tipo píldora `rounded-full bg-black/60
  border-white/25`, icono Play/Pause blanco; hover borde esmeralda. A su lado, badge de formato
  (`FormatBadge`) en cápsula `bg-[#050505] border-white/10`.
- **Overlay superior derecho:** número de pista gigante, monoespaciado técnico (`font-mono font-black tracking-tighter`), 48–96 px, preservando su color rosa coral,
  `text-rose-500/85` + sombra profunda. Es el acento editorial más fuerte de la vista.
- Los overlays usan `backdrop-blur-md` porque flotan sobre arte.

### 10.3. Mitad derecha — Ficha editorial

- Fondo `#07090D`, `relative`, con dos halos ambientales: rojo 10% arriba-derecha y esmeralda 15%
  abajo-izquierda, muy difusos (`blur-[100px]`).
- **Header:** `bg-black/20 backdrop-blur-md`, borde inferior 6%; logo pequeño, badge "HI-FI" o
  similar en esmeralda, botones `Eye/EyeOff` (mostrar resumen) y `Menu` (abrir cola).
  - Botón de menú: `bg-black/60 border-white/15 rounded-lg`, icono esmeralda.
- **Nombre del grupo:** `font-serif italic font-bold`, 36–96 px según breakpoint, esmeralda,
  `leading-[1.08]`, glow `drop-shadow(0 4px 24px rgba(52,211,153,.35))`, `select-text`.
- **Ficha editorial:** una línea mono uppercase tracking-widest 12–14 px, separada por `/`.
  - Cantante `sky-400`.
  - Álbum `purple-300`.
  - Año `rose-400` bold.
  - Sello `amber-400`.
  - Género `orange-400`.
  - Si no hay datos: "AÑO / SINGLE" en rosa.
- **Título gigante:** 30–60 px black uppercase blanco; número de pista en `slate-500` + guion.
  - Al lado, "next track peek" en `slate-600/700`, 20–24 px black, truncado a 140 px; hover más
    claro y clic para reproducir. Solo `xl+`.
- **Mini resumen (3 pistas):** visible por defecto, ocultable.
  - Caja `bg-white/[0.02] border-white/[0.08] rounded-lg backdrop-blur-xl p-3/4`, sombra.
  - Cabecera 10 px mono uppercase: "Resumen de Pista en Reproductor" + "Posición X de Y"
    esmeralda.
  - Filas separadas por `divide-white/[0.04]`.
  - Anterior/siguiente: 12 px mono gris, hover `bg-white/[0.04]`; número `N—` gris; badge de
    formato; duración tabular.
  - Actual: `bg-emerald-50 dark:bg-emerald-950/20`, borde esmeralda 30%, texto blanco semibold,
    icono Play/Pause esmeralda (pausa pulsante), número esmeralda bold, duración esmeralda bold.
  - Filas deshabilitadas: opacidad 40%.

### 10.4. Drawer de cola

- Overlay `fixed inset-0 z-50 flex justify-end`; fondo `bg-black/60 backdrop-blur-sm` clicable.
- Panel: `w-80 md:w-96 h-full bg-[#090d12]/95 backdrop-blur-2xl border-l border-white/[0.12]`
  + sombra `-15px 0 40px rgba(0,0,0,.85)`.
- **Lógica:** es una capa flotante real, por eso sí usa vidrio y desenfoque.
- Cabecera: `ListMusic` esmeralda + "Cola de reproducción"; botones añadir (`Plus`), vaciar
  (`Trash2` rojo al hover), cerrar (`X`).
- Buscador de cola: fondo `black/80`, borde 10%, icono lupa, foco esmeralda.
- Lista: filas con número mono 10 px, título, artista, duración; hover `bg-white/[0.04]`;
  botón eliminar aparece al hover en rojo.
- Pie: contador de temas y duración total en mono 11 px; artista actual truncado en esmeralda.
- **En modo claro este drawer permanece oscuro** (usa hexadecimales fijos). Deuda conocida.

---

## 🪟 14. Ventanas Emergentes, Menús y Capas Flotantes

### 11.1. Regla común

Todo lo que flota cumple cinco condiciones:

1. **Vidrio real:** fondo translúcido + `backdrop-blur` (md, xl o 2xl).
2. **Doble bisel:** borde claro 8–12% + `ring-1` exterior.
3. **Sombra profunda:** de `shadow-2xl` a `0 25px 60px rgba(0,0,0,.9)`.
4. **Radio coherente:** `rounded-lg` para menús, `rounded-xl`/`2xl` para modales.
5. **Cierre claro:** X visible, Escape y clic fuera cuando aplique.

### 11.2. Anatomía del `Modal` genérico

Archivo: `src/components/Modal.tsx`.

**Overlay:**

- `fixed inset-0 z-50 bg-slate-900/60 dark:bg-black/85 backdrop-blur-md`.
- Centrado con `flex items-center justify-center p-4`.
- En claro: `rgba(15,23,42,.45)` + `blur(4px)`.

**Carcasa:**

- `bg-white dark:bg-gradient-to-b dark:from-[#0F161F] dark:via-[#0A0F15] dark:to-[#06090D]`.
- Borde `slate-200`/blanco 12%, `dark:ring-1 dark:ring-white/[0.12]`.
- `rounded-2xl`, `shadow-2xl`, `max-h-[88vh]`, `overflow-hidden`, `flex flex-col`.
- Entrada: `animate-in fade-in zoom-in-95 duration-200` (clase no definida hoy; ver 20).

**Cabecera:**

- `p-4 border-b` + fondo `slate-50`/`black/40` + `backdrop-blur-xl`.
- Icono opcional de 20 px + título 14 px bold tracking-tight + subtítulo 11 px mono gris.
- Botón cerrar: `p-1.5 rounded-lg`, gris → blanco, hover fondo blanco 8%.

**Cuerpo:** `flex-1 overflow-y-auto p-4`.

**Pie:** `p-3.5 border-t` + fondo claro/negro 40%.

**Anchos:** `sm` 384, `md` 448, `lg` 512, `xl` 576, `2xl` 672, `4xl` 896 px.

### 11.3. `ConfirmModal`

- Overlay igual al genérico pero `bg-black/85` + `blur-md`.
- Carcasa `max-w-md`, `rounded-2xl`, gradiente `#101720 → #0B1016 → #070A0E`.
- Icono en cuadrado `rounded-xl`:
  - Peligro/advertencia: `AlertTriangle` ámbar, fondo ámbar 10%, ring ámbar 30%.
  - Informativo/primario: `Info` esmeralda, fondo esmeralda 10%, ring 30%.
- Título 14 px bold; mensaje 12 px `slate-300` con `leading-relaxed`.
- Pie: botón fantasma "Cancelar" + primario/peligro según variante.
- **Lógica:** el botón de confirmar ejecuta la acción y cierra; el texto del botón debe ser verbo
  explícito ("Detener Escaneo", "Recargar Todo"), nunca "OK".

### 11.4. `AnalyzerModal` (DSP / BPM)

- Usa el `Modal` genérico, ancho `2xl`, icono `Activity` ámbar.
- Dos cajas internas `bg-[#050505]/60` (`dark:bg-studio-bg/60`), `rounded-xl`, borde 8%:
  1. **Algoritmos activos:** checkbox ámbar + texto 12 px; nota explicativa con borde izquierdo
     esmeralda 40%.
  2. **Rango de BPM:** icono `Sliders` esmeralda + grid de dos inputs mono (mín/máx).
- Pie: conteo de pistas seleccionadas en mono gris + Cancelar + "Analizar BPM" primario con `Zap`.
- Microcopy aclara que la rueda Camelot se preserva para asignación manual.

### 11.5. `BatchRenamerModal`

- `Modal` ancho `4xl`, icono `FileEdit` esmeralda.
- Subtítulo: "n pistas en plan de cambio" mono.
- Cuerpo:
  - **PatternInput:** input mono grande + dos filas de pills:
    - Tokens (`%artist%`, `%title%`, ...) en esmeralda.
    - Formateadores (`$upper()`, ...) en cian.
    - Pills `rounded`, fondo `#12181D`, borde 20%, hover borde 50% y fondo 10%.
  - **DiffPreview:** tabla de 3 columnas (`1.5fr 1.5fr 130px`):
    - Cabecera `bg-[#0B0F12]/90` mono 11 px.
    - Filas: nombre actual gris, nombre nuevo esmeralda medium, estado.
    - Conflicto: fondo `rose-950/20`, texto `rose-300`, icono `AlertTriangle`.
    - Sin cambios: gris.
    - Válido: `Check` esmeralda.
    - Altura máx. 42 vh con scroll.
- Pie: mensaje de validación (rojo si hay conflictos, gris si está limpio) + Cancelar + "Aplicar
  Renombrado" (deshabilitado si hay conflictos o no hay previews).

### 11.6. `DiscrepancyAnalyzerModal`

- No usa el `Modal` genérico: carcasa propia `max-w-4xl max-h-[90vh]`, `rounded-xl`,
  `bg-[#070A0E]`, borde 10%, `shadow-2xl`.
- Overlay `bg-black/80 backdrop-blur-sm`.
- **Cabecera:** icono `Sparkles` en cápsula esmeralda 28 px con glow + título 14 px bold +
  subtítulo mono; X a la derecha.
- **Barra de selección de columna:** fondo `#090D12`, borde inferior; icono `Search` esmeralda,
  pills de campos objetivo; la activa con acento esmeralda.
- **Banner de éxito:** `bg-emerald-950/80 border-b border-emerald-500/40`, texto esmeralda,
  `CheckCircle2`, aparece temporalmente.
- **Lista de clusters (tarjetas):**
  - `bg-[#0B0F12] rounded-xl border-white/[0.08] p-4`, sombra.
  - Cabecera con número en círculo ámbar 20 px, conteo de variantes en pastilla gris, botón
    "Ignorar" (`EyeOff`).
  - Variantes: cada una con checkbox, valor mono, badge de frecuencia ámbar, badge de estado.
  - Valor canónico sugerido resaltado en esmeralda (`bg-emerald-950/25 border-emerald-500/30`).
  - Input de valor personalizado: `bg-black/80 border-emerald-500/40 rounded-md font-mono`,
    foco ring esmeralda.
  - Botón de aplicar por cluster: esmeralda, texto `slate-950`, icono `Check` o spinner.
- **Estado vacío:** círculo esmeralda 56 px + `CheckCircle2` 28 px + "Sin discrepancias" +
  explicación.
- **Pie:** conteo de clusters y pistas afectadas en mono 11 px + botón "Cerrar".
- **Color por tipo:** ámbar = advertencia de variante; esmeralda = corrección; cian = información;
  rojo = error de guardado.

### 11.7. `FullCoverModal` (lightbox de carátula)

- Overlay `bg-black/90 backdrop-blur-md`, clic fuera cierra.
- Carcasa `max-w-4xl max-h-[90vh] bg-[#070A0E] rounded-xl border-white/10`
  + `shadow-[0_25px_60px_rgba(0,0,0,.9)]`.
- Cabecera `bg-[#0B0F12]`: icono `ImageIcon` esmeralda + título 12 px semibold + pastilla mono
  `FORMATO · WxH px · peso`.
- Cuerpo `bg-black/60`: imagen `object-contain max-h-[75vh]`, `rounded-md`, ring blanco 10%.
- Pie: "Resolución original sin reescalado" en mono gris + "Esc o clic fuera para cerrar".
- **Lógica:** muestra la imagen a resolución nativa, sin zoom ni recorte.

### 11.8. `ColumnHeaderMenu`

- Se abre con clic derecho en la cabecera de la tabla.
- Backdrop invisible `fixed inset-0 z-40`.
- Menú `fixed z-50 w-60 bg-[#0c1820] border-white/10 rounded-lg shadow-2xl`.
- **Posicionamiento:** clamp a 10 px de los bordes; ancho 240, alto estimado 440.
- Cabecera `bg-[#0B0F12]/80`: icono `SlidersHorizontal` esmeralda + "COLUMNAS VISIBLES"
  11 px uppercase + X.
- Lista scrolleable `max-h-72`:
  - Fila con checkbox dibujado (14 px) + label.
  - Visible: checkbox esmeralda con `Check` blanco; texto normal.
  - Oculta: checkbox vacío borde gris; texto `slate-500`.
  - Última columna visible: opacidad 50%, cursor prohibido (no se puede dejar la tabla vacía).
- Pie: "✓ Mostrar todas las columnas" esmeralda + "Restablecer orden y anchos" con `RotateCcw`.

### 11.9. Menú contextual del Explorador

- Ya descrito en 9.6. Es el único menú con `rounded-xl` y `divide-y`.
- Se abre con clic derecho sobre un artista/release; acciones: reproducir, enviar al editor,
  ver estadísticas, etc.

### 11.10. Tooltips

La app usa **tres** mecanismos:

1. **Tooltip nativo** (`title`): la mayoría de botones e iconos. Es inmediato, accesible y no
   consume GPU, pero no se puede estilizar.
2. **Tooltip de carpeta** (custom, sección 6.7): pastilla teal fija junto al rail.
3. **Marquesina de texto** (`HoverMarqueeText`): no es un tooltip, pero resuelve el texto truncado
   al pasar el ratón (sección 13.4).

**Convención de `title`:** frase corta en español, con la acción y, si existe, el atajo entre
paréntesis. Ej.: `"Reproducir (Espacio)"`, `"Cerrar (Esc)"`, `"Clic pausado para renombrar"`.

### 11.11. Notificaciones y alerts

- No existe un sistema de toasts global.
- **Éxito:** banner dentro del modal de discrepancias (esmeralda) o badge de optimización en la
  carátula.
- **Error de guardado:** `alert()` nativo del navegador/Tauri, con lista de archivos fallidos.
- **Error de render:** `ErrorBoundary` a pantalla completa dentro de la vista afectada.
- **Recomendación:** migrar `alert()` a un toast interno con la misma estética (superficie
  `#0B0F12`, borde del color semántico, icono, sombra, autocierre).

### 11.12. ErrorBoundary

- Contenedor centrado `h-full w-full p-6 bg-studio-bg`.
- Tarjeta `max-w-md bg-studio-card border-rose-500/30 rounded-xl p-6` + sombra.
- Icono `AlertTriangle` en círculo 48 px `bg-rose-950/80 border-rose-500/40`.
- Título "Error Inesperado en la Vista" 16 px bold blanco.
- Mensaje 12 px gris.
- Caja de error: `bg-[#081217] border-studio-border/50 rounded p-2.5`, mono 11 px `rose-300/80`,
  scroll horizontal, máx. 128 px de alto.
- Botones: "Reintentar" (secundario) y "Reiniciar Aplicación" (primario).
- **Modo claro:** la tarjeta se adapta parcialmente (fondo blanco), pero el círculo rojo oscuro
  permanece oscuro; es una zona a pulir.

---

## ☀️ 15. Modo Claro: Filosofía, Reglas y Conversión Armonizada

### 12.1. Idea

El modo claro no es "el modo oscuro invertido". Es la misma consola vista con **luz de oficina**:
papel técnico, aluminio claro y acentos joya más profundos para mantener contraste. Se conserva la
jerarquía (chasis, paneles, ranuras, LEDs), pero:

- El negro OLED pasa a `#f1f5f9` (no a blanco puro).
- Las superficies pasan a blanco puro para que las carátulas resalten.
- Los biseles claros desaparecen; la profundidad la dan bordes `#e2e8f0` y sombras de 1–6 px.
- Los acentos se oscurecen 2–3 pasos de la escala Tailwind para cumplir contraste sobre blanco
  (cian 400 → 700, esmeralda 400 → 700, ámbar 400 → 700).
- Los glows se reducen o desaparecen.

### 12.2. Los 15 bloques de conversión de `src/index.css`

| # | Bloque | Qué convierte |
| ---: | :--- | :--- |
| 0 | Base | `body` → `#f1f5f9` / `#0f172a`; `color-scheme: light`. |
| 1 | Chasis | `bg-studio-bg`, `#050505`, `#040404`, `#07090d`, `bg-black` → blanco. |
| 2 | Superficies | 14 hexadecimales de tarjetas/paneles + `bg-studio-card` → blanco. |
| 3 | Elevados | `#12181D` → `#f1f5f9`; `#1A2229` → `#e2e8f0`; negros translúcidos → gris claro. |
| 4 | Degradados | Cabecera de tabla, carpetas L1/L2, sidebar, banner de artista, artista activo, fallbacks de vinilo, fondo sin carátula del reproductor. |
| 5 | Bordes | `border-white/[.04–.25]`, `border-studio-border`, hovers y rings → `#e2e8f0`/`#cbd5e1`. |
| 6 | Texto | `text-white`, `slate-50/100` → `#0f172a`; `slate-200/300/400/500/600` → escala clara. |
| 7 | Colores de tabla | Cantante, álbum, sello, BPM, esmeralda y sus hovers → tonos 700/800. |
| 8 | Pastillas de género | Fondo `#f3e8ff`, texto `#7e22ce`, borde `#d8b4fe`. |
| 9 | Contadores | Teal, esmeralda, ámbar y cian → fondos 100 y textos 700. |
| 10 | Selección | Amarillo → `#fef9c3`, borde `#ca8a04`, hover `#fef08a`. |
| 11 | Formularios | Inputs/textarea/select: blanco, borde `#cbd5e1`, sombra interior 4%, foco cian `#0284c7` + halo. |
| 12 | Peligro | `red-950` → `#fee2e2`, texto `#b91c1c`, borde `#fca5a5`. |
| 13 | Tablas | `thead`/`th` → `#f1f5f9`, texto `#334155`, borde `#cbd5e1`. |
| 14 | Scrollbars | Track `#f1f5f9`, thumb `#cbd5e1`, hover `#94a3b8`. |
| 15 | Sombras/modales | Biseles y sombras profundas → sombras de 1–16 px; overlay `rgba(15,23,42,.45)` + blur 4. |

### 12.3. Detalle por zona en claro

| Zona | Resultado visual |
| :--- | :--- |
| **Cabecera** | Chasis blanco, isla de pestañas gris claro, pestaña activa blanca con borde esmeralda; textos azul marino. |
| **Cabecera fila 2** | Blanca; botones conservan su acento; "Examinar" sigue esmeralda con texto oscuro. |
| **Tabla** | `thead` gris claro; filas blancas; hover `#f1f5f9`; bordes `#e2e8f0`. |
| **Carpeta L1** | Degradado `#e0f2fe → #f0fdfa → #f8fafc`, texto `#0369a1`, bordes `#7dd3fc`. |
| **Carpeta L2** | `#f1f5f9 → #f8fafc`, texto `#334155`. |
| **Selección** | Fondo amarillo pálido `#fef9c3`, borde `#ca8a04`, texto casi negro. |
| **Inspector** | Blanco, borde `#e2e8f0`, cabecera `#f9fafb`. |
| **Inputs** | Blancos, borde `#cbd5e1`; foco cian `#0284c7`; dirty ámbar. |
| **Carátula** | Marco gris claro, zona interior blanca, borde discontinuo `#cbd5e1`. |
| **Consola inferior** | Blanca con borde superior `#e2e8f0`; barra de progreso conserva esmeralda; textos oscuros. |
| **Modales** | Carcasa blanca, cabecera/pie `#f9fafb`, overlay azul grisáceo translúcido. |
| **Explorador** | Sidebar `#f8fafc`; banner blanco; artista activo degradado `#dcfce7 → #f8fafc` con texto `#15803d`. |
| **Reproductor** | Mitad izquierda `#f4f4f5`; mitad derecha blanca; el nombre del grupo sigue esmeralda pero más oscuro por contraste. |

### 12.4. Zonas que hoy permanecen oscuras en modo claro

Estas zonas usan hexadecimales fijos sin variante clara ni override. Son la deuda visual más visible:

1. Drawer de cola del Reproductor (`bg-[#090d12]/95`, `#0a0f15`, `black/80`).
2. Menú de columnas (`bg-[#0c1820]`).
3. Menú contextual del Explorador (`bg-[#0c1218]`).
4. Tooltip del deslizador de carpetas (`bg-[#091b22]`).
5. Panel derecho del Explorador (`bg-[#07090C]`).
6. Círculo de error del `ErrorBoundary` (`bg-rose-950/80`).
7. Overlays y botones del Reproductor con `bg-black/60`.
8. Diversos `text-white` sobre fondos de color (pueden volverse azul marino).
9. El logo del vinilo y los discos genéricos (degradados negros).
10. `FullCoverModal` (lightbox deliberadamente oscuro; esto es correcto, como un visor de fotos).

### 12.5. Reglas para que una zona nueva funcione en ambos modos

1. Escribe primero el modo claro como clase base y luego `dark:` para el oscuro. Ejemplo:
   `bg-white dark:bg-[#0B0F12] text-slate-900 dark:text-slate-100`.
2. Para degradados, define **ambos** explícitamente:
   `bg-gradient-to-b from-white to-slate-100 dark:from-[#0F161F] dark:to-[#06090D]`.
3. Para bordes translúcidos oscuros, añade su par claro:
   `border-slate-200 dark:border-white/[0.08]`.
4. No uses `text-white` como color de texto por defecto; usa `text-slate-900 dark:text-slate-50`.
5. Verifica el foco: en oscuro puede ser cian 400; en claro debe ser cian 600/700.
6. Verifica que ningún badge quede con texto claro sobre fondo claro. Si el badge tiene color
   propio (formato, Camelot), usa **estilos inline** o una paleta dual explícita, como ya hacen
   `FormatBadge` y `camelotColors.ts`.
7. Las sombras con glow deben ir en `dark:` o atenuarse en claro.

---

## ⚡ 16. Movimiento, Respuesta Táctil y Animaciones

### 13.1. Duraciones y curvas

| Movimiento | Duración | Curva | Dónde |
| :--- | ---: | :--- | :--- |
| Transición global de botones | 0.18 s | `cubic-bezier(0.16, 1, 0.3, 1)` | `button`, `[role=button]` |
| Cambio de color de fila/pestaña | 75–180 ms | Tailwind `ease` | Tabla, cabecera |
| Zoom de carátula al hover | 500 ms | `ease` | Dropzone |
| Cambio de funda Diggin' | 300 ms | `ease` | Pila 3D |
| Apertura de drawer | 300 ms | — | Cola del reproductor |
| Desplazamiento de marquesina | `max(1.8, distancia/35)` s | `cubic-bezier(0.25,0.1,0.25,1)` | HoverMarqueeText |
| Pulso de LED | 2 s | `cubic-bezier(0.4,0,0.6,1)` | `animate-pulse` |
| Barra de progreso | 150–200 ms | `ease` | Carga / guardado |
| Cambio de tema | Instantáneo | — | Sin transición global (evita parpadeos) |

### 13.2. El modelo de pulsación (y una advertencia técnica)

**Intención de diseño:** los botones rectangulares se hunden 1 px (`active:translate-y-[1px]`) y
los circulares se encogen (`active:scale-[0.92]` o `0.982`).

**Realidad del código:** `src/index.css` define, fuera de toda `@layer`:

```css
button, [role="button"] { transition: transform .18s cubic-bezier(.16,1,.3,1), ...; }
button:active:not(:disabled), [role="button"]:active { transform: scale(0.982); }
```

Como el CSS no estratificado gana a las utilidades de Tailwind, **hoy casi todos los botones
escalan a 0.982 en lugar de trasladarse 1 px**, y la transición efectiva es la global de 0.18 s.
El efecto es sutil y agradable, pero no coincide con la documentación canónica.

**Recomendación:** mover esa regla a `@layer base` o eliminar el `transform` global y dejar que
cada botón decida (`active:translate-y-[1px]` o `active:scale-*`).

### 13.3. Hover

- Filas: cambio de fondo, nunca de tamaño.
- Botones: fondo + borde + texto; los iconos pueden brillar.
- Carátulas: zoom 105% solo en la Dropzone; en el reproductor no hay zoom.
- Estrellas: escala 125%.
- Scrubber: el punto crece 125%.
- Tooltips nativos: sin retardo; el tooltip de carpeta aparece de inmediato.

### 13.4. Marquesina de texto (`HoverMarqueeText`)

- Solo se activa si el texto desborda más de 2 px.
- **Retardo de intención:** 350 ms al entrar, para evitar que la tabla "baile" al cruzar el cursor.
- Al salir: retorno inmediato a 0 px en 250 ms.
- Distancia: ancho del texto − ancho del contenedor + 12 px.
- Duración proporcional a la distancia (mínimo 1.8 s).
- `will-change: transform` para GPU.
- Se usa en celdas y títulos largos.

### 13.5. LEDs, pulsos y brillos

| Elemento | Comportamiento |
| :--- | :--- |
| LED de pista sonando | Punto de 6 px esmeralda, `animate-pulse`, glow `0 0 6px #34D399`. |
| LED de pestaña Reproductor | Punto de 8 px, pulso, glow `0 0 8px #34d399`. |
| Icono de volumen sonando | Pulso + glow tenue. |
| Botón Detener | `animate-pulse` rojo mientras escanea. |
| Botón Analizar BPM en curso | `animate-pulse` ámbar + spinner. |
| Icono de análisis por fila | `Activity` ámbar pulsante + glow. |
| Estrella activa | Glow estático (sin pulso). |
| Barra de progreso | Brillo esmeralda estático. |
| Logo | Giro lento (clase `animate-spin-slow`, hoy no definida). |

### 13.6. Animaciones que hoy no existen

Se usan clases de `tailwindcss-animate` que **no están instaladas ni configuradas**:

- `animate-fade-in`
- `animate-spin-slow`
- `animate-in`, `fade-in`, `zoom-in-95`, `slide-in-from-right`, `duration-200/300`

**Efecto real:** los modales, drawers y banners aparecen de golpe; el logo no gira. No rompen la
interfaz, pero sí eliminan la sensación de pulido.

**Solución recomendada:** añadir `tailwindcss-animate` a `plugins`, o definir en `tailwind.config.js`:

```js
keyframes: {
  "fade-in": { from: { opacity: 0 }, to: { opacity: 1 } },
  "spin-slow": { to: { transform: "rotate(360deg)" } },
},
animation: {
  "fade-in": "fade-in .18s ease-out",
  "spin-slow": "spin-slow 8s linear infinite",
}
```

Y sustituir `animate-in ...` por `animate-fade-in`/`animate-scale-in` propios.

### 13.7. Preferencia de movimiento reducido

Hoy no hay `@media (prefers-reduced-motion: reduce)`. Recomendación: desactivar marquesina, pulsos y
zoom de carátula, manteniendo solo cambios de color.

---

## 🚦 17. Estados, Feedback y Jerarquía de Datos

### 14.1. Lenguaje de estados

| Estado | Color | Forma | Movimiento | Dónde |
| :--- | :--- | :--- | :--- | :--- |
| **Reposo** | Neutro | — | — | Toda la app |
| **Hover** | Un paso más claro | Fondo/borde | 75–180 ms | Filas, botones, tarjetas |
| **Foco** | Cian | Ring 1 px + halo | — | Inputs, botones |
| **Seleccionado** | Amarillo | Borde izq. 4 px + fondo | — | Filas de tabla |
| **Reproduciendo** | Esmeralda | Borde izq. 2 px + LED | Pulso | Filas, pestaña, consola |
| **Dirty / pendiente** | Ámbar | Borde + badge `● PENDIENTE` | — | Inputs, letra |
| **Analizando** | Ámbar | Spinner + pulso | Giro + pulso | Botón, fila, cabecera |
| **Guardando** | Esmeralda | Barra + spinner | Progreso | Inspector |
| **Cargando** | Esmeralda | Banner + barra | Progreso | Tabla |
| **Éxito** | Esmeralda | Banner/medalla | Aparición | Discrepancias, carátula |
| **Advertencia** | Ámbar | Icono + borde | — | Conflictos suaves, dirty |
| **Error / peligro** | Rojo/rosa | Fondo oscuro + borde + icono | — | Stop, borrar, conflicto, boundary |
| **Deshabilitado** | Opacidad 30–50% | Sin hover | — | Botones sin contexto |

### 14.2. Reglas de feedback

1. Toda acción destructiva pide confirmación con verbo explícito.
2. Toda operación larga muestra progreso numérico y barra.
3. Todo error de archivo se lista con nombre de archivo y motivo.
4. Los estados vacíos explican **cómo salir** de ellos.
5. No se usan spinners sin texto: siempre hay una etiqueta mono que dice qué está pasando.
6. Los datos que cambian en vivo usan `tabular-nums` para no "bailar".

### 14.3. Jerarquía de datos

| Nivel | Tratamiento |
| :--- | :--- |
| **Identidad** | Título de pista: blanco, semibold, 12–60 px según vista. |
| **Contexto** | Grupo (esmeralda), cantante (cian), álbum (teal), sello (naranja), género (púrpura). |
| **Telemetría** | BPM (ámbar mono), key (cian mono Camelot), duración (gris mono), formato (badge). |
| **Acción** | Botones con acento y borde. |
| **Ayuda** | Texto 10–11 px gris, mono, sin negrita. |

El ojo debe poder recorrer: **qué suena → quién lo canta → de qué álbum es → a qué tempo va →
qué puedo hacer**. Ese es el orden de contraste y color.

---

## 👁️ 18. Accesibilidad y Legibilidad

### 15.1. Contraste

- Texto principal oscuro: `#F8FAFC` sobre `#0B0F12` ≈ 16:1.
- Texto secundario: `#94A3B8` sobre `#0B0F12` ≈ 7:1.
- Texto terciario `#64748B` sobre `#0B0F12` ≈ 4.2:1 (apto para texto grande o no esencial).
- Acentos sobre oscuro: esmeralda, cian y ámbar superan 8:1.
- Modo claro: texto `#0f172a` sobre blanco ≈ 17:1; secundario `#475569` ≈ 8:1; `#64748b` ≈ 5:1.
- Los acentos en claro se oscurecen a 600/700 para no bajar de 4.5:1.
- **Riesgo detectado:** textos de 9–10 px en gris `slate-500` sobre `#050505` pueden quedar por
  debajo de 4.5:1. Reservar ese tamaño para metadatos no críticos o subir a `slate-400`.

### 15.2. Foco y teclado

- Botones: `focus-visible:ring-1 focus-visible:ring-sky-400/50`, `outline-none`.
- Inputs: borde cian + ring 1; en claro, cian 600.
- El foco nunca se elimina sin sustituto visible.
- Atajos existentes:
  - `Espacio`: play/pause global (excepto en inputs/textarea/contenteditable).
  - `Ctrl+A`: seleccionar todo.
  - `Esc`: deseleccionar / cerrar modales y menús.
  - `Enter`: confirmar renombrado / enviar ruta.
  - `Shift + clic`: selección por rango.
  - `Ctrl/Cmd + clic`: selección múltiple.
  - `Shift + rueda`: desplazamiento horizontal de columnas.
  - Doble clic en pista: reproducir.
  - Clic pausado en filename: renombrar.
  - Clic derecho en cabecera: menú de columnas.

### 15.3. Tamaños interactivos

- Altura mínima de botón: 24 px (`py-1` + texto 12), ideal 28–32 px.
- Checkbox: 14 px visuales, pero dentro de un área clicable mayor (celda/fila).
- Iconos clicables: mínimo 24×24 px de área.
- El rail del scrubber es estrecho (6 px), pero la zona de arrastre es todo el contenedor de 24 px.
- **Riesgo:** botones de 20–24 px con iconos de 12–14 px son aceptables con ratón, no con touch.
  La app es de escritorio; si se porta a tablet, subir a 32–40 px.

### 15.4. Información no solo por color

- Reproducción: color + LED + borde + texto del título.
- Selección: color + borde + checkbox marcado.
- Dirty: color + badge textual "PENDIENTE".
- Formato: color + sigla textual.
- Camelot: color + código (`8A`).
- Conflictos: color + icono + palabra "Conflicto".
- Errores: color + icono + mensaje.

### 15.5. Lectura y selección

- `select-none` global evita selecciones accidentales al arrastrar filas.
- Se permite seleccionar texto en: nombre de archivo, título del reproductor, valores de campos.
- Los modales abren con el foco en el primer control o en el botón de cierre.
- El scroll de la tabla es independiente del scroll de la página (que no existe).

### 15.6. Movimiento

- Ningún parpadeo supera 3 Hz (los pulsos son de 2 s).
- La marquesina se detiene al salir.
- No hay animaciones de fondo en bucle salvo el logo (que hoy no gira).
- Añadir `prefers-reduced-motion` es una tarea pendiente.

---

## 📐 19. Densidad y Desbordes de Escritorio

### 16.1. Breakpoints usados

| Breakpoint | px | Qué cambia |
| :--- | ---: | :--- |
| `sm` | 640 | Aparecen labels de botones ("Discrepancias", "Analizar BPM", "Seleccionar todo"). |
| `md` | 768 | Aparece la píldora "Ahora suena"; el Reproductor pasa a dos columnas. |
| `lg` | 1024 | Aparece la etiqueta "Modo Claro/Oscuro". |
| `xl` | 1280 | Aparece "AUDIO:" en la bandeja; el "next track peek" del reproductor. |

### 16.2. Ventana mínima

Con 980 px de ancho:

- Inspector fijo 320 px.
- Tabla restante ≈ 660 px, con scroll horizontal (ancho mínimo de tabla 800 px).
- Cabecera: se ocultan labels; quedan iconos y tooltips.
- Explorador: modo Laptop (por altura < 860) con sidebars de 224 px.

### 16.3. Estrategias de desborde

- Nunca se rompe el layout: se trunca (`truncate`) o se hace scroll interno.
- La tabla es la única zona con scroll horizontal visible permanente.
- Los textos largos usan `title` y/o marquesina.
- Las barras de herramientas usan `flex-shrink-0` en acciones críticas y `overflow-x-auto` en filtros.
- El inspector y la consola nunca se colapsan; la tabla cede espacio.

### 16.4. Densidad del Explorador

- **Laptop** (`innerHeight < 860` o selección manual): paddings y tipografías más compactos,
  sidebars de 224–240 px, artista a 18–20 px, portada más pequeña.
- **Monitor** (`innerHeight ≥ 860`): sidebars de 256–288 px, artista a 20–24 px, más aire.
- La elección se guarda en `localStorage` (`kumbia_explorer_density`); si no hay elección manual,
  se recalcula al redimensionar.

### 16.5. Qué no es responsive

- La consola inferior mantiene su doble piso y puede truncar metadatos.
- El inspector no se convierte en drawer; en ventanas muy estrechas simplemente resta espacio.
- Los modales tienen `max-h-[88–90vh]` y scroll interno; no cambian de anatomía.

---

## ✍️ 20. Microcopy y Tono

### 17.1. Voz

- Español neutro con términos del rubro: grupo, cantante, sello, catálogo, pista, tema, carpeta
  madre, diggin', vinilo, cassette.
- Directo, técnico y sin humor forzado.
- Nunca usa "artista" para el campo `artist`: es **Grupo**. Nunca usa "álbum del artista" para
  `album_artist`: es **Cantante**. Esta es una regla de producto, no solo de texto.
- Los botones usan verbo + objeto: "Guardar Etiquetas", "Aplicar Renombrado", "Detener Escaneo".
- Las confirmaciones preguntan y explican la consecuencia.
- Los estados vacíos dicen qué hacer a continuación.

### 17.2. Casing

| Tipo | Estilo | Ejemplo |
| :--- | :--- | :--- |
| Títulos de modal | Sentence case | "Configuración de Análisis de BPM" |
| Etiquetas de formulario | Sentence case | "Número de Catálogo (LP / Vinilo / Cassette)" |
| Botones | Sentence case | "Guardar Etiquetas" |
| Telemetría / mono | MAYÚSCULAS | `AUDIO:`, `COLUMNAS VISIBLES`, `PENDIENTE`, `MODIFICADO` |
| Badges | MAYÚSCULAS | `FLAC`, `LRC`, `8A` |
| Tooltips | Sentence case | "Reproducir (Espacio)" |

### 17.3. Placeholders representativos

- Título: "Título de la pista".
- Grupo: "Grupo".
- Álbum: "Álbum".
- Cantante: "Cantante".
- Año: "1986".
- Género: "Cumbia Norteña".
- BPM: "128.0".
- Clave: "8A / Am".
- Compositor: "Víctor Carrasco Tineo".
- Director: "Walther Arturo Lozada Floriano".
- Sello: "Infopesa, Discos Horóscopo".
- Catálogo: "Ej. INF-1234, LP-9988".
- Ruta: "Ej. F:\Musica\Cumbia Peruana".
- Búsqueda: "Buscar (cantante, grupo, título, director...)".
- Letra: "Letra de la canción o versos LRC...".
- Múltiples: `<MÚLTIPLES VALORES>`, "Varios títulos", "Varios textos de letra...".

### 17.4. Errores

- Formato: qué falló + qué hacer.
- Ejemplo: "Atención: Hubo problemas al guardar 2 archivo(s): • tema.mp3: archivo bloqueado".
- Nunca se muestra un stack trace al usuario; el `ErrorBoundary` muestra el mensaje y ofrece
  reintentar o reiniciar.

---

## 📋 21. Recetario Canónico de Clases Tailwind

### 18.1. Superficie estructural

```tsx
className="bg-white dark:bg-[#0B0F12] border border-slate-200 dark:border-white/[0.08]"
```

### 18.2. Ranura hundida (input, contador, ruta)

```tsx
className="bg-white dark:bg-[#050505] border border-slate-300 dark:border-white/[0.08]
           rounded-md shadow-inner dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.75)]"
```

### 18.3. Botón primario (jewel)

```tsx
className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-md
           bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs
           border border-emerald-400/50
           shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_2px_8px_rgba(52,211,153,0.35)]
           active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-1
           focus-visible:ring-sky-400/50 disabled:opacity-35 disabled:cursor-not-allowed"
```

### 18.4. Botón secundario

```tsx
className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md
           bg-[#0B0F12] text-slate-50 border border-white/[0.08]
           shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_4px_rgba(0,0,0,0.6)]
           hover:bg-[#12181D] hover:border-white/[0.15] text-xs font-medium"
```

### 18.5. Botón fantasma

```tsx
className="bg-transparent text-slate-400 hover:text-white hover:bg-[#12181D]
           border border-transparent hover:border-white/[0.08] rounded-md"
```

### 18.6. Peligro

```tsx
className="bg-red-950/60 text-red-300 border border-red-500/40
           hover:bg-red-900/60 hover:text-white
           shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_2px_6px_rgba(239,68,68,0.3)]"
```

### 18.7. Modal (carcasa)

```tsx
className="bg-white dark:bg-gradient-to-b dark:from-[#0F161F] dark:via-[#0A0F15] dark:to-[#06090D]
           border border-slate-200 dark:border-white/[0.12] dark:ring-1 dark:ring-white/[0.12]
           rounded-2xl shadow-2xl max-h-[88vh] flex flex-col overflow-hidden"
```

### 18.8. Overlay

```tsx
className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-black/85 backdrop-blur-md
           flex items-center justify-center p-4"
```

### 18.9. Pastilla de género

```tsx
className="rounded px-1.5 py-0.5 bg-purple-100 dark:bg-purple-400/10
           text-purple-800 dark:text-purple-300
           border border-purple-300 dark:border-purple-400/25
           font-sans text-[10.5px] font-semibold"
```

### 18.10. LED de reproducción

```tsx
className="h-1.5 w-1.5 rounded-full bg-emerald-400
           shadow-[0_0_6px_#34D399] animate-pulse flex-shrink-0"
```

### 18.11. Separador fluorescente

```tsx
className="w-[2px] h-5 bg-emerald-400 rounded-full
           shadow-[0_0_8px_#34d399,0_0_2px_#ffffff]"
```

### 18.12. Fila de tabla (4 estados)

```tsx
const rowState = isPlaying && isSelected
  ? "border-l-4 border-l-yellow-400 bg-yellow-400/[0.22] hover:bg-yellow-400/[0.28]"
  : isPlaying
  ? "border-l-2 border-l-emerald-400 bg-emerald-400/[0.04] hover:bg-[#12181D]"
  : isSelected
  ? "border-l-4 border-l-yellow-400 bg-yellow-400/[0.18] hover:bg-yellow-400/[0.25]"
  : "border-l-2 border-l-transparent hover:bg-[#12181D]";
```

### 18.13. Tarjeta de modal secundario

```tsx
className="bg-white dark:bg-[#0B0F12] rounded-xl border border-slate-200
           dark:border-white/[0.08] shadow-sm dark:shadow-[0_4px_20px_rgba(0,0,0,0.5)] p-4"
```

---

## 🗺️ 22. Mapa de Archivos Visuales

| Archivo | Responsabilidad visual |
| :--- | :--- |
| `src/index.css` | Base global, scrollbars, helpers de bisel, **todo el modo claro**. |
| `tailwind.config.js` | Paletas `studio.*`/`obsidian.*`, fuentes, sombras. |
| `src/stores/useThemeStore.ts` | Persistencia y aplicación del tema. |
| `src/App.tsx` | Shell de la app, pestañas, orden de capas. |
| `src/components/HeaderToolbar.tsx` | Cabecera de dos renglones, marca, pestañas, filtros, tema. |
| `src/components/Button.tsx` | Botones y variantes. |
| `src/components/Input.tsx` | Inputs y estados dirty/error/múltiple. |
| `src/components/Modal.tsx` | Modal genérico. |
| `src/components/ConfirmModal.tsx` | Confirmaciones. |
| `src/components/FormatBadge.tsx` | Paleta de formatos de audio. |
| `src/components/MusicBeeBottomPlayer.tsx` | Consola inferior. |
| `src/components/ProgressBar.tsx` | Barras de progreso. |
| `src/components/HoverMarqueeText.tsx` | Marquesina con retardo. |
| `src/components/ErrorBoundary.tsx` | Estado de error de vista. |
| `src/components/SpectrumVisualizer.tsx` | Visualizador de espectro (canvas). |
| `src/features/track-table/TrackTable.tsx` | Tabla, filas, carpetas, estados, renombrado. |
| `src/features/track-table/TableColumns.tsx` | Colores y contenidos de cada columna. |
| `src/features/track-table/ColumnHeaderMenu.tsx` | Menú de columnas. |
| `src/features/track-table/FolderQuickScrubber.tsx` | Rail vertical y tooltip. |
| `src/features/track-table/camelotColors.ts` | 12 colores Camelot en dos paletas. |
| `src/features/inspector/MetadataEditor.tsx` | Inspector. |
| `src/features/inspector/CoverArtDropzone.tsx` | Carátula, diggin', optimización. |
| `src/features/inspector/FullCoverModal.tsx` | Lightbox. |
| `src/features/explorer/ExplorerView.tsx` | Tres columnas, cabecera, tracklist, menú. |
| `src/features/player/PlayerView.tsx` | Reproductor de dos mitades + cola. |
| `src/features/dsp-analyzer/AnalyzerModal.tsx` | Modal de BPM. |
| `src/features/batch-renamer/*` | Renombrado masivo y diff. |
| `src/features/discrepancy-analyzer/*` | Analizador de discrepancias. |
| `src-tauri/tauri.conf.json` | Dimensiones y decoración de ventana. |
| `index.html` | Fuentes, fondo inicial, `class="dark"`. |

---

## 🛠️ 23. Deuda Visual y Reglas de Evolución

### 20.1. Decisiones Consolidadas de Diseño y Evolución

| # | Tema | Especificación Inicial | Estado Canónico Aprobado | Justificación y Regla |
| ---: | :--- | :--- | :--- | :--- |
| 8 | Chip inteligente de selección | Botones fijos redundantes | Chip `✓ n seleccionadas ▾` | Despeja la cabecera y muestra menú con Ctrl+A, Invertir y Esc. |
| 9 | Miniatura en consola inferior | Sin carátula en barra | Miniatura 44×44 interactiva | Permite ver el disco que suena y abrir el reproductor con un clic. |
| 10 | Cursor vs Selección en bloque | Misma masa amarilla en todas | Cursor 3px + tinte suave en lote | Evita saturar la tabla y mantiene legibles los colores semánticos. |
| 11 | Carátula compacta en inspector | Fija de 192×192px | Modo compacto (80×80) y expandido | Ahorra 100+ px verticales para ver el formulario sin scroll. |
| 12 | Formulario ergonómico | Columna vertical única larga | Pares de 2 columnas | Agrupa Año/Pistas, Sello/Catálogo y BPM/Key lado a lado. |
| 13 | Ficha editorial en reproductor | Monocroma plana | Colores distintivos (Cian, Violeta, Coral, Ámbar, Naranja) | Asociación visual inmediata de metadatos por color para coleccionistas. |
| 14 | Avatares en Explorador | Círculos con iniciales | Portadas reales del artista | Navegación discográfica fidedigna con la carátula del disco. |
| 1 | Color de selección de fila | Cian (`sky-400`) | Amarillo fluorescente (`yellow-400`) | Máxima visibilidad ergonómica sobre chasis negro OLED y modo claro. |
| 2 | Pulsación | `translate-y-[1px]` | Hundimiento mecánico CNC | Evita el escalado elástico web ("slop") en favor de tacto de hardware. |
| 3 | Radio de modales | Preferencia `rounded-md/lg` | `rounded-2xl` (16 px) | Aceptado como excepción para capas flotantes Obsidian Glass. |
| 4 | Suelo tipográfico | 10.5 px | 10.5 px (`tabular-nums`) | Garantiza legibilidad estricta en tablas densas de metadatos. |
| 5 | Rueda Camelot | Paleta básica | Paleta oficial Virtual DJ | Facilita la mezcla armónica DJ con colores universales de la industria. |
| 6 | Modo claro | No contemplado inicialmente | Soporte integral dual | Fondos diurnos de papel técnico con modales claros armonizados. |
| 7 | Columnas Sello y Álbum | Sin distinción de color | Colores diferenciados | Facilita la identificación visual rápida en colecciones extensas. |

### 20.2. Deuda priorizada

**Alta (afecta la percepción de calidad):**

1. Definir `animate-fade-in`, `animate-spin-slow` y las animaciones de entrada.
2. Completar modo claro en: drawer de cola, menús flotantes, panel derecho del Explorador,
   tooltip del scrubber y ErrorBoundary.
3. Unificar el modelo de pulsación (traducción vs. escala).
4. Revisar `text-white` sobre fondos de acento en claro.

**Media:**

5. Sustituir `alert()` por toasts internos.
6. Subir los textos de 9–10 px a 10.5–11 px donde sean críticos.
7. Añadir `prefers-reduced-motion`.
8. Normalizar los radios de tarjetas del Explorador (`rounded-xl` vs `rounded-lg`).
9. Definir estados de foco claros en todos los botones de icono.
10. Unificar el ancho de sidebars y paddings entre Explorador y Editor.

**Baja:**

11. Añadir un icono de app coherente en la ventana (hoy es el SVG de vinilo).
12. Documentar los colores Camelot en el manual canónico.
13. Revisar el uso de emojis (📁, 🎤, ▶) en contextos donde el icono Lucide sería más nítido.

### 20.3. Reglas de evolución

1. **Un cambio de color se hace en el token, no en 20 componentes.** Si un color se repite más de
   tres veces, debe existir como token en `tailwind.config.js`.
2. **Toda superficie nueva necesita su par claro.** El override global es una red de seguridad, no
   una estrategia.
3. **Toda ventana flotante debe usar vidrio + doble bisel + sombra.** Si no, se confunde con el
   contenido.
4. **Todo estado nuevo debe tener color + forma + texto.** No se acepta solo color.
5. **Los datos numéricos siempre en mono y `tabular-nums`.**
6. **No se añaden radios mayores a 16 px** salvo en elementos circulares.
7. **No se añaden sombras de color** salvo glows de estado (LED, play, estrella, BPM).
8. **La carátula nunca se recorta** en el reproductor ni en el lightbox.
9. **El texto no se selecciona por accidente**, pero los campos y nombres de archivo sí.
10. **Cada nueva vista se prueba en 980×650, 1360×850 y 1920×1080**, en ambos temas.

---

## ✅ 24. Checklist para Nuevas Pantallas

### Identidad

- [ ] Usa `#050505` como fondo y `#0B0F12` como superficie.
- [ ] Los elementos elevados tienen bisel superior claro.
- [ ] Los elementos hundidos tienen sombra interior.
- [ ] Los radios son `md`/`lg`; solo modales usan `2xl`.
- [ ] Los iconos son Lucide y del tamaño correcto.

### Color

- [ ] Esmeralda = acción/reproducción.
- [ ] Cian = selección/edición/cantante/key.
- [ ] Ámbar = BPM/rating/dirty/catálogo.
- [ ] Púrpura = género; naranja = sello; teal = álbum/carpetas.
- [ ] Rojo = peligro/error/alerta.
- [ ] No hay acentos decorativos sin significado.

### Tipografía

- [ ] Texto base 12 px; etiquetas 11 px; telemetría mono 10.5–11 px.
- [ ] Nada crítico por debajo de 10.5 px.
- [ ] Números con `tabular-nums`.
- [ ] Títulos con `tracking-tight`; telemetría con `tracking-wider`/`uppercase`.

### Modo claro

- [ ] Cada fondo oscuro tiene su par claro.
- [ ] Cada borde translúcido tiene su par claro.
- [ ] Ningún texto claro queda sobre fondo claro.
- [ ] Los glows se atenúan o desaparecen.
- [ ] Los inputs usan blanco + borde `#cbd5e1` + foco cian 700.
- [ ] Los overlays usan `rgba(15,23,42,.45)` + blur 4.

### Interacción

- [ ] Hover visible en todos los elementos clicables.
- [ ] Foco visible por teclado.
- [ ] Deshabilitado con opacidad y sin hover.
- [ ] Pulsación coherente.
- [ ] Escape cierra capas flotantes.
- [ ] Clic fuera cierra menús.
- [ ] Tooltip o `title` en iconos sin texto.

### Datos y estados

- [ ] Vacío explicativo con acción sugerida.
- [ ] Carga con spinner + texto + progreso si es largo.
- [ ] Error con causa y qué hacer.
- [ ] Éxito visible y temporal.
- [ ] Dirty marcado explícitamente.
- [ ] Confirmación en acciones destructivas.

### Rendimiento y layout

- [ ] Sin `backdrop-blur` en superficies estructurales.
- [ ] Scroll interno por panel, nunca de página.
- [ ] Textos largos truncados con `title` o marquesina.
- [ ] Probado a 980 px de ancho.
- [ ] Probado con muchas filas (virtualización intacta).
- [ ] Probado en ambos temas y con carátula/no carátula.

---

### Nota final

Este documento describe la apariencia **real** del proyecto en el momento de su creación, no una
aspiración. Si una regla deja de cumplirse, actualiza este archivo o corrige el código; lo que no
debe pasar es que la documentación y la interfaz cuenten historias distintas.

> Archivo local. No versionar. Añadido a `.gitignore`.

