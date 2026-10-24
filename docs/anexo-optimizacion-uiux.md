# 🎛️ KumbiaTag // Anexo de Auditoría y Estandarización UI/UX

> **CLASIFICACIÓN:** `PARCHE DE SISTEMA DE DISEÑO // FOLIO MATA-001`  
> **DOCUMENTO BASE AUDITADO:** `MANUAL DE IDENTIDAD VISUAL KUMBIATAG (OBSIDIAN GLASS)`  
> **PROPÓSITO:** `CORRECCIÓN DE FÍSICA CNC, JERARQUÍA SEMÁNTICA, RENDIMIENTO GPU Y ESTADOS DE EDICIÓN`

---

## 1. 🔩 Física del Hardware Maquinado (CNC) y Rendimiento GPU

Para que la interfaz se perciba como un **bloque de aluminio negro anodizado fresado por CNC con paneles de cristal ahumado**, las micro-interacciones y las capas deben comportarse bajo leyes ópticas y mecánicas reales.

### 1.1. Sustitución de Escalado Elástico por Hundimiento Mecánico Vertical
* **El ajuste:** Se restringe el uso de `active:scale-[0.96]` exclusivamente a botones icónicos circulares o cuadrados aislados (como `Play` o `Stop`). En pestañas, filas, selectores y botones rectangulares con texto, el escalado hacia el centro produce un efecto elástico propio de interfaces móviles, rompiendo la rigidez del metal maquinado.
* **La regla física CNC:** Al presionar un control físico de estudio, la pieza desciende verticalmente $1\text{ px}$ (`active:translate-y-[1px]`) y su bisel superior iluminado se invierte, pasando de reflejar luz cenital a mostrar sombra de cavidad interna:
  * **Reposo (`Double-Bezel`):** `border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_4px_rgba(0,0,0,0.6)]`
  * **Hover (`Iluminación de Borde`):** `hover:bg-[#12181D] hover:border-white/[0.15]`
  * **Active (`Depresión Mecánica`):** `active:translate-y-[1px] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)]`

### 1.2. Optimización de `Obsidian Glass` y Coste de GPU
Aplicar `bg-[#0B0F12]/95` con `backdrop-blur-2xl` sobre un lienzo plano `#050505` hace que el desenfoque sea ópticamente imperceptible, pero penaliza el rendimiento de la GPU al hacer scroll sobre bibliotecas de miles de pistas.
* **Paneles Estructurales Fijos (Editor, Explorador, Cabeceras):** Deben usar color sólido al $100\%$ (`bg-[#0B0F12]`) sin `backdrop-blur`.
* **Capas Flotantes Reales (Modales, Menús Contextuales, Popovers, Tooltips):** Reservan el efecto *Obsidian Glass* auténtico con `bg-[#0B0F12]/80 backdrop-blur-xl border border-white/[0.12]`.

### 1.3. Corrección del Radio de Curvatura en Carátulas (`CoverArtImage`)
Un radio de `rounded-2xl` ($16\text{ px}$) recorta las esquinas de las portadas originales de los vinilos y suaviza en exceso la geometría del chasis.
* **Regla de Corte Biselado:** Todas las carátulas (`CoverArtImage`), tarjetas e inspectores adoptan un radio técnico de `rounded-md` ($6\text{ px}$) o un máximo de `rounded-lg` ($8\text{ px}$), preservando la integridad gráfica de las fundas discográficas.

---

## 2. 🎨 Sincronización Cromática y Desambiguación Semántica

### 2.1. Tabla de Tokens Sincronizada (Hex Real vs. Clases Tailwind)
Se corrigen las discrepancias entre los valores hexadecimales documentados y las clases reales de Tailwind, estandarizando los tonos luminosos de la serie `400` para garantizar un contraste óptimo sobre el fondo OLED `#050505`:

| Rol Semántico | Nombre Conceptual | Hex Sincronizado | Clase Tailwind Exacta | Uso Estricto en la Interfaz |
| :--- | :--- | :--- | :--- | :--- |
| **Lienzo Base** | Negro OLED Absoluto | `#050505` | `bg-[#050505]` | Fondo global de la ventana y cavidades de inputs. |
| **Chasis Principal** | Obsidian Surface | `#0B0F12` | `bg-[#0B0F12]` | Superficie sólida de paneles, barras e inspectores. |
| **Chasis Hover** | Anodized Slate | `#12181D` | `bg-[#12181D]` | Iluminación sutil de filas y botones al pasar el cursor. |
| **Acento Primario** | Verde Esmeralda Joya | `#34D399` | `text-emerald-400` | Pista en reproducción activa, botón Play, pestaña activa y Grupo. |
| **Acento Secundario** | Cyan Glacial | `#38BDF8` | `text-sky-400` | Pista seleccionada para edición, `album_artist` y clave Camelot (`KEY`). |
| **Acento Técnico / Master** | Oro Puro / Ámbar | `#FBBF24` | `text-amber-400` | Valor de `BPM`, calificación de estrellas, formatos Lossless y *Dirty State*. |
| **Acento Editorial** | Púrpura Neón | `#C084FC` | `text-purple-400` | Badges de género y subgénero musical (`Cumbia Peruana`, `Chicha`). |
| **Alerta / Peligro** | Rojo Estudio | `#F87171` | `text-red-400` | Alerta de fin de pista ($< 30\text{ s}$), sobreescritura y bitrate crítico. |
| **Jerarquía Primaria** | Blanco Satinado | `#F8FAFC` | `text-slate-50` | Títulos de canciones, valores editables activos y encabezados. |
| **Jerarquía Secundaria**| Gris Platino | `#94A3B8` | `text-slate-400` | Nombres de álbum, etiquetas de formulario y contadores en estado normal. |

### 2.2. Racionalización de `FormatBadge` (Fin del «Efecto Árbol de Navidad»)
Asignar 8 colores distintos a los formatos de archivo genera colisión semántica con los indicadores de `BPM`, `KEY`, `Grupo`, `Género` y `Alertas` cuando coinciden en una misma fila o en el reproductor inferior. El componente `FormatBadge` pasa a codificarse por **rango de fidelidad acústica**:

1. **Rango Master / Lossless (`FLAC`, `WAV`, `AIFF`):**  
   Identificados con el token de calidad **Oro / Ámbar**:  
   `bg-amber-400/10 text-amber-300 border border-amber-400/30`
2. **Rango Estándar / Lossy (`MP3 320k`, `M4A`, `OGG`, `OPUS`, `WMA`):**  
   Identificados con un acabado **Aluminio Neutro / Platino** que no compite con los metadatos musicales:  
   `bg-white/[0.04] text-slate-300 border border-white/[0.10]`
3. **Rango Crítico / Baja Calidad (Cualquier archivo con bitrate $< 128\text{ kbps}$ o cabecera corrupta):**  
   Identificado con **Rojo Estudio** para alertar al coleccionista o DJ:  
   `bg-red-500/15 text-red-400 border border-red-500/40`

### 2.3. Lógica Dinámica del Contador de Tiempo Restante (`-MM:SS`)
Siguiendo el estándar de consolas profesionales (Pioneer CDJ / Denon DJ), el tiempo restante **no debe mostrarse en rojo permanente**:
* **Duración normal ($\ge 30\text{ s}$ restantes):** `text-slate-400 font-mono tabular-nums`
* **Umbral de advertencia ($< 30\text{ s}$ restantes):** Transición automática a `text-red-400 font-mono tabular-nums` (con parpadeo suave opcional en los últimos $10\text{ s}$).

---

## 3. 🎛️ Ergonomía del Reproductor (`MusicBeeBottomPlayer`) y Marquesina

### 3.1. Arquitectura de Doble Piso en la Zona Central (`h-16`)
Para evitar que una cadena horizontal única de 6 metadatos colapse en pantallas de $1366\text{ px}$ o $1440\text{ px}$, la zona central de la consola inferior (`h-16` / $64\text{ px}$) se divide verticalmente en dos líneas de alta legibilidad:

* **Línea Superior (Identidad Principal):**  
  `Título de la Canción (text-slate-50 font-semibold)` $\bullet$ `Grupo (text-emerald-400 font-medium)` $\bullet$ `🎤 Cantante Solista (text-sky-400)`
* **Línea Inferior (Contexto Técnico y Catalogación):**  
  `Álbum (text-slate-400 italic)` $\bullet$ `[Badge Género]` $\bullet$ `96.0 BPM (text-amber-400 font-mono)` $\bullet$ `8A KEY (text-sky-400 font-mono)`

### 3.2. Eliminación de Navegación Redundante en la Barra Inferior
Se suprime el botón `Volver al Editor` del extremo derecho del `MusicBeeBottomPlayer`. El cambio de modo (`[ 📝 Editor ]`, `[ 🧭 Explorador ]`, `[ 🎧 Reproductor ]`) reside exclusivamente en la **Isla Maquinada Superior**, liberando espacio en la consola inferior para el control de volumen, la calificación de 5 estrellas y un botón de bloqueo de edición rápida.

### 3.3. Retardo de Intención en `HoverMarqueeText`
Para evitar que decenas de títulos se deslicen simultáneamente cuando el usuario cruza la tabla con el ratón, el componente `HoverMarqueeText` incorpora un **retardo de activación obligatorio de $350\text{ ms}$** (`transition-delay` / `setTimeout` en `onMouseEnter`). El deslizamiento se detiene y regresa a su origen (`0px`) de forma inmediata en `onMouseLeave`.

---

## 4. 📝 Estados Críticos del Editor de Tags & Analizador DJ

### 4.1. Distinción entre «Pista en Reproducción» y «Pista Seleccionada para Editar»
En un flujo de trabajo de etiquetado masivo, el usuario escucha una pista mientras edita otra o selecciona un lote completo:

| Estado de la Fila en Tabla | Indicador Izquierdo (`Columna #`) | Fondo de la Fila | Color del Título |
| :--- | :--- | :--- | :--- |
| **Reposo** | Número en `text-slate-500 font-mono` | `bg-transparent hover:bg-[#12181D]` | `text-slate-50` |
| **En Reproducción Activa** | Icono LED/Ecualizador en `text-emerald-400` + `border-l-2 border-emerald-400` | `bg-emerald-400/[0.04]` | `text-emerald-400 font-semibold` |
| **Seleccionada para Edición** | Checkbox o número en `text-sky-400` + `border-l-2 border-sky-400` | `bg-sky-400/[0.08]` | `text-slate-50` |
| **Reproduciendo + Seleccionada**| Icono LED en `text-emerald-400` + `border-l-2 border-sky-400` | `bg-sky-400/[0.12]` | `text-emerald-400 font-semibold` |

### 4.2. Estados de los Campos de Entrada en el Editor (`Input States`)
Cada campo del inspector de metadatos se diseña como una cavidad fresada sobre el aluminio con cuatro estados inequívocos:
1. **Reposo (Sincronizado con el archivo):** `bg-[#050505] border border-white/[0.08] text-slate-50 shadow-[inset_0_2px_4px_rgba(0,0,0,0.75)]`
2. **Focus (En edición):** `border-sky-400/70 ring-1 ring-sky-400/20 outline-none`
3. **Modificado sin Guardar (*Dirty State*):** Cuando el valor en pantalla difiere del tag escrito en disco, el borde cambia a ámbar (`border-amber-400/60 bg-amber-400/[0.02]`) y muestra el indicador `● MODIFICADO` en la cabecera del campo hasta que el usuario ejecuta `Guardar Tags (Ctrl+S)`.
4. **Valores Múltiples (Edición por Lotes):** Cuando se seleccionan varias pistas con valores distintos entre sí, el placeholder muestra `<MÚLTIPLES VALORES>` en `text-slate-500 italic font-mono`.

---

## 5. 🛠️ Catálogo de Snippets CNC & Obsidian Glass (Listos para Producción)

### 5.1. Botón Maquinado CNC con Doble Bisel y LED de Estado
```tsx
<button
  type="button"
  className="bg-[#0B0F12] text-slate-50 border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_4px_rgba(0,0,0,0.6)] hover:bg-[#12181D] hover:border-white/[0.15] active:translate-y-[1px] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/50 rounded-md px-3.5 py-1.5 font-sans text-xs font-medium tracking-[-0.015em] transition-all duration-75 flex items-center gap-2 cursor-pointer select-none"
>
  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
  <span>Analizar BPM / Key</span>
</button>
```

### 5.2. Sistema `FormatBadge` Racionalizado por Rango Acústico
```tsx
{/* 1. Rango Lossless / Master (FLAC, WAV, AIFF) */}
<span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold tracking-tight tabular-nums bg-amber-400/10 text-amber-300 border border-amber-400/30">
  <span>FLAC</span>
  <span className="text-amber-400/70 font-normal">24b</span>
</span>

{/* 2. Rango Estándar Lossy (MP3 320k, M4A, OGG, OPUS) */}
<span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold tracking-tight tabular-nums bg-white/[0.04] text-slate-300 border border-white/[0.10]">
  <span>MP3</span>
  <span className="text-slate-400 font-normal">320k</span>
</span>

{/* 3. Rango Crítico / Baja Fidelidad (< 128 kbps) */}
<span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold tracking-tight tabular-nums bg-red-500/15 text-red-400 border border-red-500/40" title="Bitrate crítico detectado">
  <span>⚠ MP3</span>
  <span>96k</span>
</span>
```

### 5.3. Input de Metadatos con Cavidad Fresada y *Dirty State* (Modificado)
```tsx
<div className="flex flex-col gap-1.5">
  <div className="flex items-center justify-between">
    <label
      htmlFor="tag-album-artist"
      className="font-sans text-[11px] font-medium text-slate-400 tracking-[-0.015em]"
    >
      CANTANTE SOLISTA (ALBUM_ARTIST)
    </label>
    {/* Visible únicamente cuando el valor difiere del archivo físico */}
    <span className="font-mono text-[10.5px] font-bold text-amber-400 flex items-center gap-1">
      <span>●</span>
      <span>PENDIENTE</span>
    </span>
  </div>
  <input
    id="tag-album-artist"
    type="text"
    defaultValue="Chacalón"
    className="w-full bg-[#050505] text-sky-400 font-sans text-xs font-medium px-3 py-2 rounded-md border border-amber-400/60 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)] focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400/25 transition-colors"
  />
</div>
```

### 5.4. Fila de Tabla de Pistas (Diferenciación de Selección vs. Reproducción)
```tsx
{/* Ejemplo de fila seleccionada para edición (borde y fondo Sky) que además está sonando (texto Emerald) */}
<div className="grid grid-cols-12 items-center gap-3 px-3 py-2 border-b border-white/[0.04] border-l-2 border-l-sky-400 bg-sky-400/[0.08] hover:bg-[#12181D] transition-colors text-xs select-none">
  {/* # / Indicador LED */}
  <div className="col-span-1 font-mono text-[11px] font-bold tabular-nums text-emerald-400 flex items-center gap-1.5">
    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34D399]" />
    <span>01</span>
  </div>

  {/* Título */}
  <div className="col-span-4 font-sans font-semibold text-emerald-400 truncate tracking-[-0.015em]">
    Cariñito
  </div>

  {/* Grupo + Cantante */}
  <div className="col-span-3 truncate font-sans">
    <span className="text-slate-200 font-medium">Los Hijos del Sol</span>
    <span className="text-slate-500 mx-1.5">•</span>
    <span className="text-sky-400 text-[11px]">Ángel Aníbal</span>
  </div>

  {/* BPM */}
  <div className="col-span-1 text-right font-mono text-[11px] font-bold tabular-nums text-amber-400">
    96.0
  </div>

  {/* KEY (Camelot) */}
  <div className="col-span-1 text-center">
    <span className="inline-block rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums bg-sky-400/10 text-sky-400 border border-sky-400/25">
      8A
    </span>
  </div>

  {/* Formato / Calidad */}
  <div className="col-span-2 flex justify-end">
    <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold tracking-tight tabular-nums bg-amber-400/10 text-amber-300 border border-amber-400/30">
      <span>FLAC</span>
      <span className="text-amber-400/70 font-normal">24b</span>
    </span>
  </div>
</div>
```

### 5.5. Zona Central de Dos Pisos para `MusicBeeBottomPlayer`
```tsx
<div className="flex flex-col justify-center min-w-0 flex-1 px-4 border-x border-white/[0.06] h-full">
  {/* Piso 1: Tema • Grupo • Cantante */}
  <div className="flex items-center gap-2 truncate text-xs tracking-[-0.015em]">
    <span className="font-sans font-semibold text-slate-50 truncate">
      Cariñito
    </span>
    <span className="text-slate-600 select-none">•</span>
    <span className="font-sans font-medium text-emerald-400 truncate">
      Los Hijos del Sol
    </span>
    <span className="text-slate-600 select-none">•</span>
    <span className="font-sans text-[11px] text-sky-400 truncate">
      🎤 Ángel Aníbal Rosado
    </span>
  </div>

  {/* Piso 2: Álbum • Género • BPM • Key */}
  <div className="flex items-center gap-2 truncate mt-0.5">
    <span className="font-sans text-[11px] text-slate-400 italic truncate">
      Éxitos de Oro (Infopesa 1979)
    </span>
    <span className="text-slate-600 select-none">•</span>
    <span className="rounded px-1.5 py-0.2 bg-purple-400/10 text-purple-300 border border-purple-400/25 font-sans text-[10.5px] font-medium">
      Cumbia Amazónica
    </span>
    <span className="text-slate-600 select-none">•</span>
    <span className="font-mono text-[10.5px] font-bold tabular-nums text-amber-400">
      96.0 BPM
    </span>
    <span className="text-slate-600 select-none">•</span>
    <span className="font-mono text-[10.5px] font-bold tabular-nums text-sky-400">
      8A
    </span>
  </div>
</div>
```
