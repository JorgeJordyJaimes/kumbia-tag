# Sistema de Diseño Visual y Tokens UI/UX: Obsidian Glass

> **Propósito:** Definir los tokens de diseño, paletas cromáticas, tipografía, componentes y comportamiento táctil de la interfaz gráfica de KumbiaTag.  
> **Responde a:** ¿Cuáles son los colores y valores hexadecimales oficiales? ¿Qué tipografías y escalas se utilizan? ¿Cómo se implementa el estilo Obsidian Glass y el doble bisel?  
> **Fuente principal de:** Tokens de diseño visual, paletas de modo oscuro y claro, tokens de formato de audio, tipografía y reglas de animación.  
> **No contiene (ver):** Flujos de usuario y atajos → [02-requisitos/flujos-de-usuario.md](../02-requisitos/flujos-de-usuario.md); Especificación de pantallas y modales → [04-diseno/pantallas.md](./pantallas.md).  
> **Depende de:** Ninguno.  
> **Entregar a otra IA para:** Crear nuevos componentes visuales, implementar ventanas modales coherentes o migrar estilos sin romper la identidad de hardware maquinado.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-22 · **Describe la versión:** v0.13.0

---

## 1. 🎨 Concepto Visual: Obsidian Glass & Hardware Maquinado

KumbiaTag se inspira en el diseño industrial de las consolas de estudio analógicas y racks de procesamiento de audio profesional:
- **Lienzo Profundo:** Superficies oscuras táctiles en `#050505` con tarjetas en `#0B0F12` y `#12181D` que eliminan la fatiga visual en sesiones prolongadas de catalogación.
- **Técnica del Doble Bisel (Double-Bezel):** Combinación de bordes exteriores tenues (`border-white/[0.08]`) con sombras interiores (`shadow-inner`) y realces de luz superior (`shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]`).
- **Pulsación Mecánica Realista:** Los botones no se escalan elásticamente; se hunden verticalmente **1 píxel** (`active:translate-y-[1px]`) emulando pulsadores físicos de una consola.

---

## 2. 🌈 Paleta Cromática y Tokens de Color

### 2.1. Superficies y Fondos en Modo Oscuro (Canónico)
- **Fondo Base de Aplicación:** `#050505`
- **Módulos y Tarjetas Elevadas:** `#0B0F12`
- **Paneles Interactivos y Modales:** `#12181D` / `#16181B`
- **Bordes y Divisores de Precisión:** `rgba(255, 255, 255, 0.08)` / `#23272E`

### 2.2. Acentos Funcionales
- **Acento Primario (Verde Esmeralda):** `#10B981` / `#34D399` (indicadores de reproducción, estado activo, badges positivos).
- **Acento Secundario (Ámbar AIMP):** `#F59E0B` / `#FBBF24` (ecualizador de 20 bandas, estrellas de calificación).
- **Fila Activa en Tabla (Amarillo Fluorescente):** `#FACC15` en oscuro y `#C28A12` en claro (riel de 2 px y superficie cálida tenue; ver tokens `--kt-*` en 2.5).
- **Alerta Serena (Rojo Coral):** `#EF4444` / `#F43F5E` (tiempo restante menor a 30s sin parpadeos, cancelaciones).

### 2.3. Paleta Oficial de Formatos de Audio (`FormatBadge`)
- **FLAC:** `#428769` (Verde Esmeralda Salvia)
- **MP3:** `#BF4F4F` (Rojo Coral Ladrillo)
- **WAV / WAVE:** `#828E5D` (Verde Oliva Técnico)
- **WMA:** `#9F5F97` (Púrpura Malva)

Los demás formatos aceptados (M4A, AAC, AIFF, ASF) usan el estilo neutro aluminio/platino translúcido: `rgba(255,255,255,0.04)` de fondo y borde `rgba(255,255,255,0.12)`.

### 2.4. Ficha Editorial en Reproductor Inmersivo
- **Cantante:** `text-sky-400` (Azul Cielo Neón)
- **Álbum:** `text-purple-300` (Violeta Orquídea)
- **Año:** `text-rose-400 font-bold` (Rojo Coral Neón)
- **Sello:** `text-amber-400` (Dorado Ámbar)
- **Género:** `text-orange-400` (Naranja Mandarina)

### 2.5. Tabla de Metadatos del Editor (Tokens `--kt-*`)
La tabla del Editor define su propia jerarquía de superficies en `.kt-metadata-table`, con valores propios para modo oscuro y modo claro. La cabecera es una superficie continua sin divisores en reposo (`10.5 px`, semibold, mayúsculas, tracking `0.065em`); las filas de 36 px no llevan bordes por celda y se separan por bandas y estados.

| Token | Oscuro | Claro | Uso |
| :--- | :--- | :--- | :--- |
| `--kt-canvas` | `#050709` | `#f3f6fa` | Lienzo de la tabla |
| `--kt-header-bg` | `#0a0e14` | `#eef2f7` | Cabecera continua |
| `--kt-row` / `--kt-row-even` | `#070a0e` / `#090d12` | `#ffffff` / `#fafcfe` | Filas y bandas sutiles |
| `--kt-row-hover` | `#0f151d` | `#eef4fa` | Fila bajo el cursor |
| `--kt-row-selected` / `--kt-row-current` | `#17150d` / `#1e1a0e` | `#fbf6e8` / `#f9f1dc` | Selección y fila activa |
| `--kt-row-playing` | `#071512` | `#eef9f5` | Pista en reproducción |
| `--kt-editor-bg` / `--kt-editor-ring` | `#0b1a15` / `rgba(52,211,153,.62)` | `#effaf5` / `rgba(5,150,105,.65)` | Celda en edición |
| `--kt-editor-error-bg` / `--kt-editor-error-ring` | `#1d1114` / `rgba(248,113,113,.70)` | `#fef2f2` / `rgba(220,38,38,.62)` | Error de edición |
| `--kt-footer-bg` | `#070a0e` | `#eef2f7` | Pie de tabla |

Los rieles de estado miden 2 px (`--kt-row-rail-selected`, `--kt-row-rail-current`, `--kt-row-rail-playing`); los checkboxes usan `accent-color` ámbar (`--kt-control-check`). Las columnas fijadas heredan el fondo de su fila/cabecera (`--kt-pinned-line` y `--kt-pinned-shadow` para el límite de la última fijada). Las cabeceras de grupo usan `--kt-group-bg` y `--kt-subgroup-bg`, con nombre y resumen `sticky` horizontal.

---

## 3. 🔤 Tipografía y Jerarquía

| Familia Tipográfica | Aplicación en la Interfaz | Ejemplo |
| :--- | :--- | :--- |
| **Sans-serif (Inter / System)** | Textos de navegación, títulos de pista, botones y etiquetas de formulario. | `KumbiaTag`, `Cariñito` |
| **Monospace (JetBrains Mono)** | Tiempos de audio, BPM, Clave Camelot, códigos de catálogo y faders de frecuencia. | `03:45`, `105 BPM`, `8A`, `31 Hz` |
| **Serif Italic (Editorial)** | Nombre de la agrupación u orquesta titular en la vista inmersiva del reproductor. | *Los Destellos*, *Los Mirlos* |

### 3.1. Letras del Reproductor — Estrofa Fija

| Elemento | Valor |
| :--- | :--- |
| Fondo del escenario | Malla de gradiente Aurora (6 paletas, reactiva al audio) |
| Verso activo | Esmeralda `emerald-600` / `emerald-400` con `drop-shadow` |
| Ya cantado (por encima) | `slate-400` / `slate-500`, 25 % de opacidad, tamaño de previsualización |
| Verso siguiente | `slate-800` / `slate-200`, 80 % de opacidad, un escalón menor |
| Segundo siguiente | `slate-600` / `slate-400`, 45 % de opacidad |
| Tercero siguiente | `slate-400` / `slate-500`, 20 % de opacidad |
| Cuarto siguiente en adelante | Oculto salvo scroll manual |
| Cabecera de estrofa | `red-600` / `red-400`; inactiva `red-700` / `red-300` al 75 % |

- **Tipografía:** centrada; activo `text-4xl → text-7xl` en monitor y `text-2xl → text-4xl` en laptop con `font-black` y `scale-[1.03]`; el siguiente baja a `text-xl → text-4xl` y el resto a `text-lg → text-2xl` o menos.
- **Cabecera:** mono 14 px `font-bold` en rojo (`red-700` al 75 % inactiva, `red-600` activa en claro; `red-300`/`red-400` en oscuro), solo `Estrofa N / total`, alineada a la izquierda en una fila de ancho máximo `4xl`. Las estrofas cuyos versos quedan todos fuera del foco no muestran cabecera.
- **Transición:** se animan `color`, `opacity` y `transform` (300 ms). El `font-size` y el `filter` cambian de golpe para que el layout quede estable antes de medir el ancla; el desplazamiento vertical se anima aparte con 420 ms.
- **Movimiento:** desplazamiento vertical de renglón a renglón de 420 ms con `translate3d` y transición de 300 ms para color, escala y opacidad.
- **Pasaje instrumental:** cápsula esmeralda con nota musical que flota 3 px cada 3.2 s; barra esmeralda de 4 px con `scaleX(1 → 0)` y cuenta de 3 s con tres puntos y `Entra en N`.
- **Nota musical manual:** `Music2` de 56 px en monitor y 40 px en laptop, `emerald-600`/`emerald-400`. Entrada 0.85 → 1 y opacidad 0 → 1 en 300 ms; latido 1 ↔ 1.06 con período `60000 / BPM` (4 s y 0.04 por defecto). Solo `transform` y `opacity`. Aparece solo donde el propietario inserta un `♫` y dura hasta la siguiente línea o el final.
- **Retrato de artista:** 64 px en monitor y 48 px en laptop, WebP de 512 px guardado en `AppData/artists`. Respaldo: portada del primer disco. Al pasar el ratón aparecen tres acciones: previsualizar en grande, cambiar la foto y eliminarla.
- **Miniaturas de carátula:** JPEG de 256 px, cacheadas por hash en `AppData/covers`; la rejilla y la barra lateral las usan en lugar de la portada completa.
- **Fondo del escenario:** 3 orbes saturados + hueco central; la capa escala 1.00–1.07 y su opacidad 0.86–1.00 con los graves del espectro. Se actualiza por rAF sobre variables CSS (`--aurora-pulse`, `--aurora-energy`), sin re-render de React. Scrim radial central para el contraste. Paletas: Esmeralda, Violeta, Atardecer, Océano, Cítrico y Caramelo. En modo claro los orbes usan tonos 300/400 y la viñeta es oscura y tenue para evitar el aspecto lavado.
- **Color del verso activo:** 6 opciones (Esmeralda, Tinta, Ámbar, Cielo, Rosa y Violeta). El resplandor (`drop-shadow`) adopta el color elegido. Se cambia con el botón rápido del escenario o desde el panel de herramientas.
- **Reduced motion:** el desplazamiento se vuelve instantáneo y la nota y la barra quedan estáticas; la cuenta se sustituye por `Restan N s`.

---

## 4. ☀️ Modo Claro de Alto Contraste

KumbiaTag cuenta con un interruptor sol/luna en la cabecera que conmuta al Modo Claro:
- Fondo base en `#F8FAFC` (Slate 50) con tarjetas en `#FFFFFF`.
- Tipografía oscura de máxima legibilidad en `#0F172A` (Slate 900) y grises medios balanceados (`#334155`, `#475569`).
- Pista de navegación rápida (*FolderQuickScrubber*): Raíl en `#E2E8F0` con deslizador esmeralda brillante y globo flotante con fondo blanco níveo, bordes de precisión e iconos de alto contraste.
- Barras de desplazamiento virtualizadas: Pistas en `#F1F5F9` y tiradores en `#CBD5E1` (`hover:#94A3B8`).
- Todos los modales, menús contextuales y paneles laterales (Drawer de Cola de Reproducción, Ecualizador AIMP, Inspector y Menú de Columnas) mantienen el mismo contraste armonizado sin parches oscuros discordantes.

---

## 5. Actualizar cuando

- Se introduzca un nuevo componente base al sistema de diseño.
- Se modifique la paleta de colores de un formato de audio o de Camelot.
- Se ajuste la escala tipográfica o los tokens de espaciado.
