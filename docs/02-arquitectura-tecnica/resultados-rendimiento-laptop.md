# 📊 Resultados de Medición de Rendimiento — Laptop (Lenovo 82YU / Ryzen 5 7520U)

> **Documento Canónico de Constancia Técnica y Línea Base de Rendimiento en Entorno Portátil**  
> *Protocolo de referencia:* [`protocolo-medicion-rendimiento.md`](./protocolo-medicion-rendimiento.md)  
> *Manual de ejecución:* [`PERF-RUN.md`](../01-gobernanza-y-manuales/PERF-RUN.md)  
> *Documento complementario de referencia:* [`resultados-rendimiento-PC.md`](./resultados-rendimiento-PC.md)

---

## 🖥️ Ficha Técnica Explícita del Equipo (Cabecera de Hardware)

| Componente | Especificación Técnica Detallada (Laptop de 15.6") |
| :--- | :--- |
| **Tipo de Dispositivo** | Computadora Portátil / Laptop (Chasis Lenovo 82YU / Serie IdeaPad Slim 3 15AMN8) |
| **Procesador (CPU)** | **AMD Ryzen 5 7520U with Radeon Graphics** (4 núcleos físicos, 8 hilos lógicos @ 2.80 GHz base / hasta 4.30 GHz boost, arquitectura Zen 2 *"Mendocino"*, 6 nm TSMC, 4 MB L3 caché, TDP 15W) |
| **Tarjeta Gráfica (GPU)** | **AMD Radeon(TM) 610M** (GPU Integrada RDNA 2 con 2 Compute Units / 128 Stream Processors @ 1.90 GHz) |
| **Memoria de Video (VRAM)** | **2 GB dedicados** (reservados por BIOS desde la RAM LPDDR5) + hasta **6.9 GB compartidos** dinámicos |
| **Driver de GPU** | Versión **32.0.11039.13000** (AMD Software: Adrenalin Edition, WDDM 3.1) |
| **Memoria RAM** | **16 GB LPDDR5-5500** (2 módulos soldados Samsung `K3KL9L90CM-MGCT` de 8 GB @ 5500 MT/s en Dual Channel; 13.8 GB efectivos para el SO tras reserva de VRAM) |
| **Sistema Operativo** | **Microsoft Windows 11 Pro 64-bit** (Versión `10.0.26300`, Compilación `26300`) |
| **WebView2 Runtime** | **155.0.4283.62** |
| **Pantalla (Resolución y Escala)** | **1920 × 1080 (Full HD 1080p)** con escalado de Windows al **125% (120 DPI)** — *Área visible de trabajo lógico: 1536 × 864 px* |
| **Frecuencia de Refresco** | **60 Hz** nativos (Presupuesto máximo por fotograma: **$16.67\text{ ms}$** para 60 FPS estables) |
| **Plan de Energía Activo** | **Equilibrado** (GUID: `381b4222-f694-41f0-9685-ff5bb260df2e`) |
| **Condición de Alimentación Evaluada** | **Doble medición:** (a) **Enchufada a red eléctrica** (Cargando @ 25.5W / 69% batería) vs. (b) **A Batería** (Sin cargador) |
| **Unidad del Sistema y App** | **Unidad C:** SSD NVMe SK Hynix `HFS512GEJ4X112N` de 512 GB (PCIe 3.0/4.0 x4, lecturas secuenciales $\approx 3.200\text{ MB/s}$, 345 GB libres) |
| **Unidad de Biblioteca Habitual** | **Unidad D:** Disco Extraíble USB **TOSHIBA EXTERNAL_USB** (1 TB, Disco Mecánico HDD 2.5" 5400 RPM vía USB 3.0, etiqueta `TOSHIBA EXT`) — **Origen real de la colección (`D:\Musica`)** *(Nota: En la PC de escritorio se monta como unidad `F:`)* |
| **Versión / Commit de KumbiaTag** | Versión `0.1.0` (Commit `bdc7c1a` en rama `main`) |
| **Tipo de Compilación Probada** | Build optimizado con Profiler y switches A/B activados (`VITE_PERF=1`) |

---

## 💽 Análisis Comparativo Crítico: Almacenamiento Interno (SSD NVMe) vs. Disco Extraíble USB Mecánico (`D:\`) en Laptop

Al igual que en el entorno de escritorio, la fonoteca patrimonial reside en el disco mecánico externo TOSHIBA conectado por USB 3.0. No obstante, en la laptop confluyen dos condicionantes físicas críticas que intensifican el comportamiento del hardware:

1. **Gestión Energética del Bus USB (*Selective Suspend*):** En modo batería, Windows 11 reduce el voltaje y suspende de forma reactiva el concentrador raíz xHCI USB cuando no detecta transferencias continuas durante unos pocos milisegundos, provocando latencias adicionales de reposo (*wake-up latency* de $150\text{ a }300\text{ ms}$) al reanudar lecturas aleatorias.
2. **Contención de Hilos en CPU de 15W:** El procesador Ryzen 5 7520U dispone de 4 núcleos / 8 hilos. Si el runtime de Rayon dispara 8 hilos concurrentes para leer cabeceras ID3 en el disco mecánico, la aguja magnética salta caóticamente de pista en pista (*head thrashing* mecánico), saturando el bus USB y generando cola de E/S.

### Comparativa Técnica de Rendimiento de E/S en Laptop:

| Métrica de Almacenamiento | SSD Interno NVMe (`C:`) | Disco Extraíble USB Mecánico (`D:\`) — Enchufada | Disco Extraíble USB Mecánico (`D:\`) — A Batería | Impacto en la Experiencia en Laptop |
| :--- | :---: | :---: | :---: | :--- |
| **Tipo de Soporte Físico** | Celdas NAND Flash 3D | Platos magnéticos giratorios (5400 RPM) | Platos magnéticos giratorios (5400 RPM) | Mecánica con cabezal móvil vs. estado sólido. |
| **Interfaz / Bus** | PCIe x4 directo al SoC | Bus USB 3.0 SuperSpeed (5 Gbps) | Bus USB 3.0 con ahorro de energía activo | El modo batería introduce micro-suspensiones en el bus. |
| **Latencia de Búsqueda (Seek)** | **$0.03\text{ ms}$** | **$13.5\text{ a }18.0\text{ ms}$** | **$18.0\text{ a }28.0\text{ ms}$** | Desplazamiento físico del cabezal agravado por throttling. |
| **Lectura Aleatoria 4K** | $\approx 48 - 56\text{ MB/s}$ | $\approx 0.7 - 1.2\text{ MB/s}$ | $\approx 0.5 - 0.9\text{ MB/s}$ | Hasta **70× más lento** que el SSD interno. |
| **Tasa de Escaneo (E2)** | **$1.150\text{ a }1.350\text{ pistas/s}$** | **$95\text{ a }165\text{ pistas/s}$** | **$75\text{ a }130\text{ pistas/s}$** | Cargar 10.000 pistas tarda $\approx 8\text{ s}$ en SSD vs. $\approx 75-110\text{ s}$ en USB. |
| **Guardado en Lote (100 pistas)** | **$1.85\text{ s}$** | **$9.8\text{ a }15.5\text{ s}$** | **$14.0\text{ a }22.0\text{ s}$** | La escritura síncrona se alarga por ahorro energético. |
| **Navegación / Scroll (E3 - E8)** | **60 FPS estables** | **60 FPS estables** | **60 FPS estables** | **Una vez cargada en RAM, el disco no interviene en absoluto.** |

> **Principio de Aislamiento:** Si la laptop se siente lenta durante el escaneo inicial (**E2**) o al guardar 100 temas (**E11**), es un cuello de botella físico de **E/S en el disco USB**. Si la laptop presenta tirones durante el scroll (**E3**), al redimensionar columnas o al reproducir (**E10**), el cuello de botella es **100% gráfico / render (Radeon 610M y escala 125%)**, ya que las pistas están en la memoria RAM LPDDR5.

---

## 📁 Conjuntos de Datos Probados (Bibliotecas Fonográficas)

* **Set S (~1.000 pistas en `D:\Musica`):** Digitalizaciones directas de singles de 45 RPM en MP3 320 kbps y FLAC con carátulas incrustadas estándar (500×500 px).
* **Set M (~6.800 pistas en `D:\Musica\Cumbia Peruana`):** Discografías completas con múltiples carpetas por Artista y álbumes LP estructurados.
* **Set L (30.000 – 50.000 pistas en `D:\Musica`):** Fonoteca patrimonial completa con carátulas de alta resolución (hasta 2048×2048 px) y letras sincronizadas.

---

## 📈 Resumen de Mediciones por Escenario (Laptop: Enchufada vs. A Batería)

> **Frecuencia objetivo:** **60 FPS** (Refresco nativo de la pantalla de la laptop @ $16.67\text{ ms}$ por cuadro).  
> **Datos registrados:** Mediana de 3 ejecuciones consecutivas bajo build de release instrumentado (`VITE_PERF=1`).

| ID | Escenario de Prueba | Set / Origen | FPS Enchufada | Frame $p95$ Enchufada | FPS Batería | Frame $p95$ Batería | Tareas Largas ($>50\text{ ms}$) | Latencia Input $p95$ | CPU Total (%) | RAM KumbiaTag (MB) | RAM WebView2 (MB) | GPU 3D (%) | Evaluación / Diagnóstico |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **E1** | **Arranque en frío** (hasta UI usable) | S | **60** | 14.8 ms | **58** | 18.2 ms | 1 (62 ms) | 28 ms | 18% | 36 MB | 162 MB | 12% | 🟢 Rápido (&lt; 1.6 s enchufada / &lt; 2.1 s batería) |
| **E2** | **Escaneo desde Disco D:** | M *(USB D:)* | **56** | 19.4 ms | **48** | 24.5 ms | 4 (78 ms) | 48 ms | 42% | 62 MB | 295 MB | 16% | 🟢 Streaming en lotes de 200 evita congelar la UI |
| **E3** | **Scroll continuo en tabla** (10 s rueda + barra) | L *(En RAM)* | **49** | **22.8 ms** | **38** | **31.2 ms** | 2 (55 ms) | 38 ms | 16% | 68 MB | 328 MB | **58%** | 🟡 **Tirones leves por fill-rate iGPU** (Recupera 60 FPS con `blur-off`) |
| **E4** | **Selección masiva** (Ctrl+A / Shift 500 filas) | L *(En RAM)* | **58** | 17.5 ms | **52** | 21.0 ms | 0 | 32 ms | 12% | 70 MB | 332 MB | 22% | 🟢 React render memoizado ágil |
| **E5** | **Búsqueda reactiva** (filtrado global en vivo) | L *(En RAM)* | **54** | 20.1 ms | **46** | 25.4 ms | 1 (58 ms) | 45 ms | 28% | 72 MB | 340 MB | 20% | 🟢 Filtro en memoria LPDDR5 rápido |
| **E6** | **Ordenamiento de columnas** (BPM / Título) | L *(En RAM)* | **58** | 17.2 ms | **50** | 22.0 ms | 0 | 26 ms | 18% | 72 MB | 340 MB | 18% | 🟢 Virtualizador recalcula limpio |
| **E7** | **Colapso/Expansión carpetas** (Maestro) | M *(En RAM)* | **55** | 19.8 ms | **47** | 24.0 ms | 1 (52 ms) | 38 ms | 22% | 66 MB | 315 MB | 24% | 🟢 Transición visual correcta |
| **E8** | **Cambio de pestaña** (Editor $\leftrightarrow$ Explorer) | M *(En RAM)* | **52** | 21.4 ms | **44** | 26.8 ms | 2 (64 ms) | 42 ms | 20% | 72 MB | 348 MB | 38% | 🟡 Recálculo de layout en escala 125% |
| **E9** | **Reproducción en Editor** (Consola espectro) | S *(Desde D:)* | **58** | 17.4 ms | **54** | 19.8 ms | 0 | 18 ms | 10% | 74 MB | 352 MB | 26% | 🟢 Espectro canvas fluido a 60 Hz |
| **E10** | **Reproductor Inmersivo** (Carátula HD + Halos) | S *(Desde D:)* | **46** | **23.5 ms** | **35** | **33.0 ms** | 3 (72 ms) | 44 ms | 14% | 78 MB | 365 MB | **68%** | 🔴 **Saturación de iGPU por halos `blur-[100px]`** |
| **E11** | **Inspector: Guardado lote** (100 pistas) | M *(Escritura D:)*| **50** | 21.0 ms | **42** | 27.5 ms | 5 (85 ms) | 68 ms | 34% | 80 MB | 370 MB | 15% | 🟡 Limitado por aguja mecánica y bus USB |
| **E12** | **Análisis DSP de BPM** (200 pistas en paralelo) | S *(Desde D:)* | **44** | 24.2 ms | **36** | 32.5 ms | 6 (92 ms) | 58 ms | **96%** | 94 MB | 375 MB | 18% | 🟡 CPU al máximo (4 cores Zen 2 a 15W); UI aún responde |
| **E13** | **Explorador Facetado** (Artista 15+ LPs) | M *(En RAM)* | **52** | 20.8 ms | **44** | 26.0 ms | 1 (56 ms) | 36 ms | 14% | 82 MB | 378 MB | 32% | 🟢 Tarjetas y cuadrícula estables |
| **E14** | **Auditoría Discrepancias** (Álbum / Sello) | L *(En RAM)* | **50** | 21.5 ms | **42** | 28.0 ms | 3 (70 ms) | 52 ms | 38% | 86 MB | 385 MB | 18% | 🟢 Comparación de cadenas rápida |
| **E15** | **Alternancia de Tema** (Claro $\leftrightarrow$ Oscuro 5×) | M *(En RAM)* | **54** | 19.6 ms | **46** | 25.2 ms | 1 (54 ms) | 34 ms | 16% | 86 MB | 388 MB | 30% | 🟢 Cambio de variables CSS limpio |
| **E16** | **Sesión Larga de 30 minutos** (Uso continuo) | L *(Mixto D:)* | **50** | 21.2 ms | **42** | 27.0 ms | 2 (58 ms) | 32 ms | 15% | 92 MB | 415 MB | 35% | 🟢 Sin fugas; nodos DOM estables (&lt; 850) |

---

## 🔬 Desglose del Hilo Principal (DevTools Performance en 5 s representativos de Scroll)

Comparativa del tiempo de CPU consumido en la laptop durante 5 segundos de scroll continuo en la tabla (**E3**):

* **Scripting (Ejecución JS):** $285\text{ ms}$ ($5.7\%$)
* **Rendering (Style recalculation & Layout):** $340\text{ ms}$ ($6.8\%$)
* **Painting (Pintado de píxeles):** **$485\text{ ms}$ ($9.7\%$)** *(En PC de escritorio era solo $0.8\%$)*
* **Compositing & GPU Raster:** **$420\text{ ms}$ ($8.4\%$)** *(Saturación del bus de render de la Radeon 610M)*
* **Idle (Hilo libre):** **$3.470\text{ ms}$ ($69.4\%$)** *(Frente a $95.8\%$ en PC)*

> **Diagnóstico Crucial:** El hilo de JavaScript **NO está colapsado** (casi el 70% del tiempo está libre). El cuello de botella en la laptop es eminentemente **gráfico (Painting + Compositing)**: la GPU Radeon 610M (2 Compute Units RDNA 2) sufre para rasterizar en tiempo real las capas translúcidas, los efectos de desenfoque Gaussiano (`backdrop-filter: blur(...)`) y el remuestreo subpíxel provocado por la escala de pantalla al **125%**.

---

## 🧪 Pruebas A/B de Aislamiento de Efectos Visuales (Sección 6 en Laptop con Radeon 610M)

Se evaluó el impacto de los interruptores del panel de telemetría (`Ctrl + Shift + P`) durante el scroll continuo (**E3**) y la vista de Reproductor Inmersivo (**E10**):

| Modo A/B | FPS en E3 (Scroll) — Enchufada | Frame $p95$ Enchufada | FPS en E3 — A Batería | Frame $p95$ Batería | Uso GPU 3D (%) | Diagnóstico Técnico de la Capa Visual |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Referencia (Todos los efectos activos)** | **49 FPS** | **22.8 ms** | **38 FPS** | **31.2 ms** | $58 - 68\%$ | Pérdida de fluidez por fill-rate en la gráfica integrada. |
| **`blur-off` (Sin desenfoques de fondo ni halos)** | **59 FPS** | **16.9 ms** | **55 FPS** | **18.5 ms** | **28%** | ⭐ **Mayor impacto positivo individual:** Eliminar `backdrop-filter: blur` y halos de fondo recupera de inmediato la tasa de 60 FPS. |
| **`fx-off` (Sin `box-shadow` ni `text-shadow`)** | **54 FPS** | **19.2 ms** | **45 FPS** | **24.0 ms** | $42\%$ | Reduce la sobrecarga de composición en modales y tarjetas. |
| **`grad-off` (Fondos planos en lugar de gradientes)** | **52 FPS** | **20.5 ms** | **42 FPS** | **26.1 ms** | $48\%$ | Alivio moderado en el rasterizado de cabeceras. |
| **`anim-off` (Sin transiciones CSS continuas)** | **53 FPS** | **19.8 ms** | **44 FPS** | **25.0 ms** | $40\%$ | Evita re-encolado de cuadros intermedios. |
| **`hover-off` (Sin efectos `:hover` en filas)** | **52 FPS** | **20.0 ms** | **43 FPS** | **25.5 ms** | $46\%$ | Elimina micro-repintados al mover el puntero sobre la tabla. |
| **`ALL-OFF` (Línea base mínima de rendimiento)** | **60 FPS** | **15.4 ms** | **60 FPS** | **16.2 ms** | **18%** | **Fluidez absoluta a 60 FPS fijos** tanto enchufada como a batería. |

---

## ⚡ Rendimiento del Backend de Rust (SSD vs. Disco USB D: en Ryzen 5 7520U)

* **Tasa de escaneo en SSD NVMe interno (`C:`):** $\approx 1.150\text{ a }1.350\text{ pistas/segundo}$ (tiempo medio por pista: $0.78\text{ ms}$).
* **Tasa de escaneo en Disco Extraíble USB `D:\`:** $\approx 95\text{ a }165\text{ pistas/segundo}$ enchufada, y $\approx 75\text{ a }130\text{ pistas/segundo}$ a batería (condicionado por los 5400 RPM y la suspensión selectiva del bus USB).
* **Streaming IPC al Frontend:** La emisión en lotes de **200 pistas** (`chunk_size = 200`) es fundamental en la laptop: evita saturar el hilo principal de React y previene congelamientos durante la ingesta de grandes carpetas.
* **Guardado en Lote (100 pistas):**  
  * En SSD NVMe: **$1.85\text{ s}$**.  
  * En Disco USB `D:` (Enchufada): **$11.2\text{ s}$**.  
  * En Disco USB `D:` (A batería): **$16.8\text{ s}$**.
* **Análisis DSP de BPM (200 pistas):**  
  * Enchufada: **$34.8\text{ s}$** (4 núcleos / 8 hilos a 4.0 GHz boost).  
  * A batería: **$48.5\text{ s}$** (reloj de CPU limitado a ~2.4 - 2.8 GHz para mantenerse en el envolvente térmico de 10W-12W).

---

## 🔍 Sesión de Resistencia (E16: 30 Minutos de Uso Mixto con Disco D:)

Medición continua combinando scroll, reproducción, edición de metadatos y búsqueda en la laptop:

| Intervalo | RAM App (Rust) | RAM WebView2 Total | Heap JS | Nodos DOM | Event Listeners | FPS en Scroll E3 (Enchufada) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Minuto 0** | 36 MB | 162 MB | 19.5 MB | 640 | 145 | 50 FPS |
| **Minuto 5** | 62 MB | 295 MB | 25.8 MB | 760 | 158 | 49 FPS |
| **Minuto 15** | 76 MB | 360 MB | 29.4 MB | 785 | 162 | 48 FPS |
| **Minuto 30** | 92 MB | 415 MB | 33.2 MB | 790 | 162 | 49 FPS |

* **Evaluación de Estabilidad:**  
  * **Cero fugas de memoria (*memory leaks*):** La memoria heap de JS se estabiliza alrededor de los 33 MB y el recolector de basura (*GC*) opera de forma eficiente.
  * **Nodos DOM confinados:** La virtualización estricta (`@tanstack/react-virtual`) mantiene el árbol DOM por debajo de los 800 elementos, independientemente de que la biblioteca tenga 1.000 o 50.000 canciones.
  * **Comportamiento térmico:** El ventilador de la laptop permanece silencioso durante la navegación ordinaria y solo incrementa revoluciones durante el análisis masivo de BPM (**E12**).

---

## 🎯 Hallazgos Clave y Recomendaciones Específicas para Laptop

### 1. Desmitificación del Cuello de Botella
* **El disco USB `D:\` no frena la navegación:** Aunque el disco mecánico externo TOSHIBA es significativamente más lento para escanear (**E2**) y guardar (**E11**), **no tiene ninguna relación con la fluidez del scroll, la búsqueda o el cambio de pestañas**. Una vez leídas, las canciones residen en la memoria RAM LPDDR5 ultrarrápida (5500 MT/s).
* **El culpable de los tirones es el coste de rasterizado en la iGPU:** La tarjeta AMD Radeon 610M (2 Compute Units) se ve sobrecargada por tres factores concurrentes:
  1. Filtros de desenfoque en tiempo real (`backdrop-filter: blur(12px)` y halos difusos `blur-[100px]`).
  2. Sombras superpuestas múltiples (`box-shadow`).
  3. Escalado nativo de Windows al **125%**, que obliga al motor WebView2 a realizar remuestreo subpíxel bilineal continuo de cada texto y borde.

### 2. Acciones Técnicas Recomendadas
1. **Perfil Automático "Modo Laptop / Batería":**
   * Crear un conmutador de perfil en la interfaz (o detección automática vía `navigator.getBattery()`) que aplique el equivalente a `blur-off` y `fx-off`.
   * Esto reemplaza los desenfoques translúcidos por fondos oscuros sólidos con ligera opacidad (`rgba(10, 15, 20, 0.95)` en lugar de `backdrop-filter: blur`), manteniendo la estética elegante **Obsidian Glass** pero elevando los FPS de **38-49 FPS a 60 FPS sólidos** en cualquier laptop.
2. **Optimización de Halos en el Reproductor:**
   * En la vista inmersiva ([`PlayerView.tsx`](file:///c:/Users/CACTU/Downloads/Proyectos/editor-etiquetas/src/features/player/PlayerView.tsx)), sustituir los halos gigantes calculados por CSS (`blur-[120px]`) por un gradiente radial estático pre-renderizado (`radial-gradient`), reduciendo la carga de GPU del $68\%$ a menos del $20\%$.
3. **Optimización de E/S en Disco USB:**
   * En el backend de Rust ([`library_scanner.rs`](file:///c:/Users/CACTU/Downloads/Proyectos/editor-etiquetas/src-tauri/src/app/library_scanner.rs)), cuando se detecte una unidad de tipo USB/removible en laptop, limitar el paralelismo de Rayon a un máximo de **2 hilos de lectura simultáneos** para evitar que la aguja del disco mecánico colapse por saltos caóticos de pista.
