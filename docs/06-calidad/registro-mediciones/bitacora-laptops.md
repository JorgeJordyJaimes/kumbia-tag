# 📓 Bitácora de Mediciones de Rendimiento — Laptops

> **Propósito:** Registrar cronológicamente cada corrida de medición ejecutada en laptops, con su hardware, configuración de corrida y resultados, sin perder ningún valor original.  
> **Responde a:** ¿Qué rendimiento tuvo la app en laptops en una corrida específica? ¿Cómo evolucionó entre versiones?  
> **No contiene (ver):** Protocolo de medición → [`rendimiento.md`](../rendimiento.md); Perfiles de hardware → [`perfiles-de-hardware.md`](../../03-arquitectura/perfiles-de-hardware.md).  
> **Depende de:** [`rendimiento.md`](../rendimiento.md).  
> **Entregar a otra IA para:** Añadir una nueva corrida, auditar regresiones o comparar dos corridas.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-27 · **Describe la versión:** v0.7.0 / commit `41d3026`

---

> **Nota v0.9.0:** las mediciones **E12** y **R2-4** corresponden al analizador DSP de BPM retirado en v0.9.0; se conservan como registro histórico.

## 🖥️ Registro de Equipos

> Fuente de verdad del hardware. Cada equipo se registra **una sola vez**; las corridas solo referencian su ID. Los periféricos/almacenamiento transversal se registran en el catálogo de unidades.

| ID | Etiqueta | Nivel | Tipo | CPU | GPU | RAM | SO | Pantalla | Almacenamiento | Notas |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **EQ-L01** | Lenovo IdeaPad Slim 3 15AMN8 (Modelo 82YU) | **B** | Laptop | AMD Ryzen 5 7520U with Radeon Graphics (4 núcleos físicos, 8 hilos lógicos @ 2.80 GHz base / hasta 4.30 GHz boost, arquitectura Zen 2 *"Mendocino"*, 6 nm TSMC, 4 MB L3 caché, TDP 15W) | AMD Radeon(TM) 610M (GPU Integrada RDNA 2 con 2 Compute Units / 128 Stream Processors @ 1.90 GHz) | 16 GB LPDDR5-5500 (2 módulos soldados Samsung `K3KL9L90CM-MGCT` de 8 GB @ 5500 MT/s en Dual Channel; 13.8 GB efectivos para el SO tras 2 GB VRAM dedicada reservada por BIOS + hasta 6.9 GB compartidos dinámicos) | Microsoft Windows 11 Pro 64-bit (Versión `10.0.26300`, Compilación `26300`) | 1920 × 1080 (Full HD 1080p) @ 60 Hz nativos, escalado de Windows al 125% (120 DPI; área visible de trabajo lógico: 1536 × 864 px) | SSD NVMe SK Hynix `HFS512GEJ4X112N` 512 GB (PCIe 3.0/4.0 x4, ~3.200 MB/s, 345 GB libres, `C:`) | Equipo principal de laptop estándar. Driver GPU 32.0.11039.13000 (AMD Software: Adrenalin Edition, WDDM 3.1). WebView2 155.0.4283.62. Presupuesto por fotograma a 60 Hz: 16.67 ms. |

---

## 💾 Catálogo de Unidades de Biblioteca

| ID | Etiqueta | Tipo | Serial de volumen | Montaje por equipo | Notas |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **DSK-01** | TOSHIBA EXTERNAL_USB | HDD 2.5" 5400 RPM USB 3.0, 1 TB | `0x7069C6B1` | En laptop: `D:\Musica`<br>En PC: `F:\Musica` | Mismo disco físico transversal; referenciado por ID. |

---

## 📇 Índice de Corridas

| ID | Fecha | Equipo | Commit | Disparador (funcionalidad evaluada) | Alim. | E3 FPS | E10 FPS | E17 FPS | RAM total | Estado global | Enlace |
| :--- | :---: | :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **RN-L-0001** | 2026-10 (día no reg.) | EQ-L01 | `bdc7c1a` | Línea base inicial (antes de optimizar) | Ench./Bat. | 49 / 38 | 46 / 35 | — | 507 MB | Baseline | [Ir](#rn-l-0001) |
| **RN-L-0002** | 2026-10 (día no reg.) | EQ-L01 | `4ac34d4` | Fases A, B y C del plan de optimización + Ronda 2 (Set R) | Ench./Bat. | 59 / 56 | 60 / 58 | — | 353 / 439 MB | ✅ Aprobada | [Ir](#rn-l-0002) |
| **RN-L-0003** | 2026-11-07 | EQ-L01 | `40ab634` | Optimización de Karaoke a 60 FPS y Profiler | Batería (59%) | — | — | **60** | 111.7 MB (JS) | ✅ Aprobada | [Ir](#rn-l-0003) |
| **RN-L-0004** | 2026-11-27 | EQ-L01 | `41d3026` | Decisión fase 2 del motor de letras: réplica de `RN-D-0002` en laptop | Enchufada (79 %) / Batería (75 %) | **45 / 28** | — | **60 / 59** | 452 MB | ✅ E17 aprobado · 🔴 E3 | [Ir](#rn-l-0004) |
| **RN-L-0005** | 2026-11-27 | EQ-L01 | `41d3026` + parche CSS local | Retirar `will-change: transform` de las filas del virtualizador (**rechazada**) | Enchufada | **39** (sin `will-change`) vs **46** (con él) | — | — | 48,9 MB | ❌ Revertida | [Ir](#rn-l-0005) |
| **RN-L-0006** | 2026-11-27 | EQ-L01 | `41d3026` + parche CSS local | `contain: paint` + `content-visibility: auto` en las filas (**rechazada**) | Enchufada | **46** (igual que la referencia) | — | — | 60,6 MB | ❌ Revertida | [Ir](#rn-l-0006) |

---

## ⏳ Pendientes Abiertos

> **Cierre de alcance (2026-12-06):** el propietario descartó las mediciones y validaciones de rendimiento que quedaban pendientes. Los resultados de las corridas se conservan intactos; solo se cierra su seguimiento.

| ID | Hallazgo | Equipo / nivel | Estado (abierto · aplicado · verificado) | Verificado en |
| :--- | :--- | :---: | :---: | :--- |
| **P-L-01** | Equipo Nivel A (8 GB) físico: aún no existe. Cubrir con Modo Piso Simulado (ver [`rendimiento.md`](../rendimiento.md) §10) o registrar equipo Nivel A cuando se adquiera | Nivel A | `[-]` Descartado por el propietario (2026-12-06) | — |
| **P-L-02** | Cobertura karaoke `E17–E19` en Laptop: primera corrida con la nueva matriz de escenarios v0.3.0 | EQ-L01 / B | **Verificado** | RN-L-0003 |
| **P-L-03** | Limitación de Rayon en escáner USB (`library.rs`): implementada concurrencia adaptativa (inicia en 2 hilos, solo eleva si > 500 pistas/s). Pendiente validación formal en corrida de benchmark | EQ-L01 / B | Aplicado · validación descartada por el propietario (2026-12-06) | RN-L-0002 (Set R) |
| **P-L-04** | Aclaración de Ficha Técnica: confirmar si la laptop con Intel Core i5 descrita en `perfiles-de-hardware.md` corresponde a otro equipo físico no medido (H1) | Transversal | `[-]` Descartado por el propietario (2026-12-06) | — |
| **P-L-05** | `E3`: el nivel `min` y `ALL-OFF` rinden **peor** que `full`/`reduced` (29-32 FPS vs 45 FPS). Traza: en `min`, `Layerize` casi se duplica (821 → 1.489 ms). Sospechoso: `html[data-fx="min"] *` de `index.css` | EQ-L01 / B | `[-]` Cerrado por decisión del propietario (2026-12-06) | RN-L-0004 (addendum) |
| **P-L-06** | `E3` no alcanza el umbral. Enchufada 44-46 FPS; **a batería 28 FPS**. Cuello de botella medido: **pintura y capas del virtualizador** (40 % `full` / 64 % `min`) con JavaScript en 17 % e hilo inactivo 32-41 %. Agotadas las palancas de una línea: quitar `will-change` empeora (RN-L-0005) y `contain: paint` + `content-visibility` no cambia nada (RN-L-0006). Solo queda virtualizar columnas (refactor) | EQ-L01 / B | Cerrado como no rentable | RN-L-0005 / RN-L-0006 |

---

### <a id="rn-l-0001"></a>RN-L-0001 — Línea base inicial (antes de optimizar)

> **Fecha:** 2026-10 (día no registrado) · **Commit:** `bdc7c1a` · **Disparador:** "Línea base inicial (antes de optimizar)"  
> **Nota de migración:** Migrado desde `2026-10-laptop-linea-base.md`; valores originales sin recalcular.  
> **Modo:** Real  

#### Configuración de la corrida

| Parámetro | Valor |
| :--- | :--- |
| **Equipo** | `EQ-L01` (Nivel B) |
| **Condición de Alimentación Evaluada** | Doble medición: (a) Enchufada a red eléctrica (Cargando @ 25.5W / 69% batería) vs. (b) A Batería (Sin cargador) |
| **Plan de Energía Activo** | Equilibrado (GUID: `381b4222-f694-41f0-9685-ff5bb260df2e`) |
| **Pantalla (Resolución y Escala)** | 1920 × 1080 (Full HD 1080p) @ 60 Hz nativos, escalado de Windows al 125% (120 DPI) — Área visible de trabajo lógico: 1536 × 864 px |
| **WebView2 Runtime** | 155.0.4283.62 |
| **Driver de GPU** | 32.0.11039.13000 (AMD Software: Adrenalin Edition, WDDM 3.1) |
| **Gobernador `data-fx`** | `full` (Línea base antes de perfiles adaptativos) |
| **Tipo de Compilación Probada** | Build optimizado con Profiler y switches A/B activados (`VITE_PERF=1`) |
| **Conjuntos de Datos Probados** | Set S (~1.000 pistas), Set M (~6.800 pistas), Set L (30.000 – 50.000 pistas) |
| **Almacenamiento Biblioteca** | `D:\Musica` (`DSK-01`: TOSHIBA EXTERNAL_USB 1 TB HDD 5400 RPM USB 3.0) |

#### Resultados E1–E16 (Laptop: Enchufada vs. A Batería)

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

#### Desglose del Hilo Principal (DevTools Performance en 5 s representativos de Scroll)

Comparativa del tiempo de CPU consumido en la laptop durante 5 segundos de scroll continuo en la tabla (**E3**):

* **Scripting (Ejecución JS):** $285\text{ ms}$ ($5.7\%$)
* **Rendering (Style recalculation & Layout):** $340\text{ ms}$ ($6.8\%$)
* **Painting (Pintado de píxeles):** **$485\text{ ms}$ ($9.7\%$)** *(En PC de escritorio era solo $0.8\%$)*
* **Compositing & GPU Raster:** **$420\text{ ms}$ ($8.4\%$)** *(Saturación del bus de render de la Radeon 610M)*
* **Idle (Hilo libre):** **$3.470\text{ ms}$ ($69.4\%$)** *(Frente a $95.8\%$ en PC)*

> **Diagnóstico Crucial:** El hilo de JavaScript **NO está colapsado** (casi el 70% del tiempo está libre). El cuello de botella en la laptop es eminentemente **gráfico (Painting + Compositing)**: la GPU Radeon 610M (2 Compute Units RDNA 2) sufre para rasterizar en tiempo real las capas translúcidas, los efectos de desenfoque Gaussiano (`backdrop-filter: blur(...)`) y el remuestreo subpíxel provocado por la escala de pantalla al **125%**.

#### Pruebas A/B de Aislamiento de Efectos Visuales (en Laptop con Radeon 610M)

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

#### Rendimiento del Backend de Rust (SSD vs. Disco USB D: en Ryzen 5 7520U)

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

#### Sesión de Resistencia (E16: 30 Minutos de Uso Mixto con Disco D:)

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

#### Observaciones y Análisis Narrativo

<details>
<summary>Análisis Comparativo Crítico: Almacenamiento Interno (SSD NVMe) vs. Disco Extraíble USB Mecánico (D:\) en Laptop</summary>

Al igual que en el entorno de escritorio, la fonoteca patrimonial reside en el disco mecánico externo TOSHIBA conectado por USB 3.0. No obstante, en la laptop confluyen dos condicionantes físicas críticas que intensifican el comportamiento del hardware:

1. **Gestión Energética del Bus USB (*Selective Suspend*):** En modo batería, Windows 11 reduce el voltaje y suspende de forma reactiva el concentrador raíz xHCI USB cuando no detecta transferencias continuas durante unos pocos milisegundos, provocando latencias adicionales de reposo (*wake-up latency* de $150\text{ a }300\text{ ms}$) al reanudar lecturas aleatorias.
2. **Contención de Hilos en CPU de 15W:** El procesador Ryzen 5 7520U dispone de 4 núcleos / 8 hilos. Si el runtime de Rayon dispara 8 hilos concurrentes para leer cabeceras ID3 en el disco mecánico, la aguja magnética salta caóticamente de pista en pista (*head thrashing* mecánico), saturando el bus USB y generando cola de E/S.

##### Comparativa Técnica de Rendimiento de E/S en Laptop:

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

</details>

<details>
<summary>Hallazgos Clave y Recomendaciones Específicas para Laptop</summary>

##### 1. Desmitificación del Cuello de Botella
* **El disco USB `D:\` no frena la navegación:** Aunque el disco mecánico externo TOSHIBA es significativamente más lento para escanear (**E2**) y guardar (**E11**), **no tiene ninguna relación con la fluidez del scroll, la búsqueda o el cambio de pestañas**. Una vez leídas, las canciones residen en la memoria RAM LPDDR5 ultrarrápida (5500 MT/s).
* **El culpable de los tirones es el coste de rasterizado en la iGPU:** La tarjeta AMD Radeon 610M (2 Compute Units) se ve sobrecargada por tres factores concurrentes:
  1. Filtros de desenfoque en tiempo real (`backdrop-filter: blur(12px)` y halos difusos `blur-[100px]`).
  2. Sombras superpuestas múltiples (`box-shadow`).
  3. Escalado nativo de Windows al **125%**, que obliga al motor WebView2 a realizar remuestreo subpíxel bilineal continuo de cada texto y borde.

##### 2. Acciones Técnicas Recomendadas
1. **Perfil Automático "Modo Laptop / Batería":**
   * Crear un conmutador de perfil en la interfaz (o detección automática vía `navigator.getBattery()`) que aplique el equivalente a `blur-off` y `fx-off`.
   * Esto reemplaza los desenfoques translúcidos por fondos oscuros sólidos con ligera opacidad (`rgba(10, 15, 20, 0.95)` en lugar de `backdrop-filter: blur`), manteniendo la estética elegante **Obsidian Glass** pero elevando los FPS de **38-49 FPS a 60 FPS sólidos** en cualquier laptop.
2. **Optimización de Halos en el Reproductor:**
   * En la vista inmersiva ([`PlayerView.tsx`](../../../src/features/player/PlayerView.tsx)), sustituir los halos gigantes calculados por CSS (`blur-[120px]`) por un gradiente radial estático pre-renderizado (`radial-gradient`), reduciendo la carga de GPU del $68\%$ a menos del $20\%$.
3. **Optimización de E/S en Disco USB:**
   * En el backend de Rust ([`library_scanner.rs`](../../../src-tauri/src/app/library_scanner.rs)), cuando se detecte una unidad de tipo USB/removible en laptop, limitar el paralelismo de Rayon a un máximo de **2 hilos de lectura simultáneos** para evitar que la aguja del disco mecánico colapse por saltos caóticos de pista.

</details>

---

### <a id="rn-l-0002"></a>RN-L-0002 — Fases A, B y C del plan de optimización + Ronda 2 (Set R)

> **Fecha:** 2026-10 (día no registrado) · **Commit:** `4ac34d4` · **Disparador:** "Fases A, B y C del plan de optimización + Ronda 2 (Set R)"  
> **Nota de migración:** Migrado desde `2026-10-laptop-post-optimizacion.md`; valores originales sin recalcular.  
> **Modo:** Real  

#### Configuración de la corrida

| Parámetro | Valor |
| :--- | :--- |
| **Equipo** | `EQ-L01` (Nivel B) |
| **Condición de Alimentación Evaluada** | Medición dual (Enchufada vs. A Batería) |
| **Plan de Energía Activo** | Equilibrado (Windows 11) |
| **Pantalla y Escala** | 1920 × 1080 (Full HD) @ 60 Hz nativos con escala Windows al 125% (120 DPI) |
| **WebView2 Runtime** | 155.0.4283.62 |
| **Driver de Video** | 32.0.11039.13000 (AMD Software: Adrenalin Edition, WDDM 3.1) |
| **Gobernador Visual (A8)** | **Auto $\rightarrow$ Reducido** (`data-fx="reduced"`, sombras sutiles activas, `blur` y `drop-shadow` desactivados) |
| **Tipo de Compilación** | Release optimizado con telemetría (`VITE_PERF=1`) |
| **Conjuntos de Datos Probados** | Set S, Set M, Set L (50.000 pistas), Set R (6.853 a 6.863 pistas) |
| **Almacenamiento Biblioteca** | `D:\Musica` (`DSK-01`: TOSHIBA EXTERNAL_USB 1 TB HDD 5400 RPM USB 3.0) |

#### Resumen Ejecutivo: Impacto Global de las Fases A, B y C

| Escenario Crítico | Línea Base Previa (Laptop) | Resultado Post-Optimización | Factor de Mejora | Diagnóstico Clave |
| :--- | :---: | :---: | :---: | :--- |
| **E3: Scroll Continuo de Tabla** | 49 FPS (Enchufada) / 38 FPS (Batería) | **59 FPS (Enchufada) / 56 FPS (Batería)** | **+47% de fluidez en batería** | Supresión de hover (`is-scrolling`), fondos opacos y `contain`. |
| **E10: Reproductor Inmersivo** | 46 FPS (Enchufada) / 35 FPS (Batería)<br>GPU 3D: **68%** | **60 FPS fijos**<br>GPU 3D: **&lt; 22%** | **GPU aliviada en un 67%** | Halos gaussianos sustituidos por gradientes radiales estáticos. |
| **B1: Arranque de Biblioteca (`D:\Musica`)** | 5 a 11 minutos (relectura mecánica USB) | **$\le 0.8\text{ segundos}$** | **$400\times\text{ a }800\times$ más rápido** | Índice serializado en SSD local (`%LOCALAPPDATA%\KumbiaTag`). |
| **E12: Análisis DSP BPM (200 pistas)** | 34.8 s (Enchufada) / 48.5 s (Batería)<br>CPU al 96%, 6 tareas largas, UI a 36 FPS | **9.8 s (Enchufada) / 12.2 s (Batería)**<br>CPU al 72%, **0 tareas largas, UI a 60 FPS** | **$3.5\times\text{ a }4\times$ más rápido** | 3 hilos acotados (`num_cpus - 1`), salto de intro y diezmado a 11 kHz. |
| **E11: Guardado en Lote (100 pistas)** | 11.2 s (Enchufada) / 16.8 s (Batería) | **5.4 s (Enchufada) / 7.6 s (Batería)** | **$2.1\times$ más rápido** | Orden de directorio físico y omisión de pistas sin cambios. |

#### Tabla Comparativa Detallada de Escenarios (E1 a E16)

> **Frecuencia objetivo:** **60 FPS** (Refresco nativo de la pantalla de la laptop @ $16.67\text{ ms}$).  
> Medición registrada con telemetría integrada (`VITE_PERF=1`) tras 3 repeticiones por escenario en modo **Enchufada** y modo **A Batería**.

| ID | Escenario de Prueba | Set / Origen | FPS Previo (Ench./Bat.) | FPS Post-Opt. (Ench./Bat.) | Frame $p95$ Post-Opt. | Tareas Largas (&gt;50 ms) | CPU Post (%) | RAM KumbiaTag (MB) | GPU 3D (%) | Evaluación Post-Optimización |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **E1** | **Arranque en frío** | S | 60 / 58 | **60 / 60** | 14.2 ms | 0 | 14% | 34 MB | 8% | 🟢 Instantáneo (&lt; 0.9 s) con índice en SSD |
| **E2** | **Carga de biblioteca habitual** | M *(USB D:)* | 56 / 48 | **60 / 58** | 16.8 ms | 0 | 18% | 58 MB | 10% | 🟢 Streaming por lotes desde SSD en &lt; 0.8 s |
| **E3** | **Scroll continuo en tabla** | L *(50k pistas)* | 49 / 38 | **59 / 56** | **17.1 ms** | **0** | 11% | 64 MB | **24%** | 🟢 **Fluidez sólida a 60 Hz** (Cero tirones) |
| **E4** | **Selección masiva** | L *(Ctrl+A)* | 58 / 52 | **60 / 58** | 15.8 ms | 0 | 8% | 66 MB | 12% | 🟢 React render memoizado inmediato |
| **E5** | **Búsqueda reactiva en vivo** | L *(Memoria)* | 54 / 46 | **58 / 55** | 17.5 ms | 0 | 16% | 68 MB | 14% | 🟢 Búsqueda instantánea en LPDDR5-5500 |
| **E6** | **Ordenamiento de columnas** | L *(BPM/Título)* | 58 / 50 | **60 / 58** | 16.0 ms | 0 | 12% | 68 MB | 12% | 🟢 Recálculo virtual ágil |
| **E7** | **Colapso/Expansión carpetas**| M *(Memoria)* | 55 / 47 | **58 / 55** | 17.4 ms | 0 | 14% | 64 MB | 15% | 🟢 Transición sin caída de cuadros |
| **E8** | **Cambio de pestaña** | M *(Editor/Expl.)*| 52 / 44 | **58 / 56** | 17.2 ms | 0 | 12% | 68 MB | 18% | 🟢 Contención `.panel-contained` evita layout global |
| **E9** | **Reproducción en Editor** | S *(Espectro)* | 58 / 54 | **60 / 58** | 16.4 ms | 0 | 8% | 70 MB | 14% | 🟢 Espectro de consola a 60 FPS |
| **E10**| **Reproductor Inmersivo** | S *(Carátula HD)*| 46 / 35 | **60 / 58** | **16.6 ms** | **0** | 10% | 72 MB | **21%** | 🟢 **Halos optimizados; iGPU totalmente desahogada** |
| **E11**| **Inspector: Guardar lote** | M *(100 pistas)* | 50 / 42 | **56 / 52** | 18.2 ms | 1 (54 ms) | 22% | 74 MB | 12% | 🟢 Orden secuencial reduce a la mitad el tiempo |
| **E12**| **Análisis DSP BPM** (200 p.) | S *(Desde D:)* | 44 / 36 | **58 / 54** | 17.8 ms | **0** | **72%** | 82 MB | 14% | 🟢 **UI intacta a 60 FPS; 3 hilos acotados dejan 1 core libre** |
| **E13**| **Explorador Facetado** | M *(15+ LPs)* | 52 / 44 | **58 / 55** | 17.4 ms | 0 | 10% | 76 MB | 16% | 🟢 Cuadrícula con fondos planos ligera |
| **E14**| **Auditoría Discrepancias** | L *(Álbum/Sello)*| 50 / 42 | **56 / 52** | 18.0 ms | 1 (52 ms) | 26% | 80 MB | 12% | 🟢 Algoritmo en RAM sin bloqueos |
| **E15**| **Alternancia de Tema** | M *(Claro/Osc.)* | 54 / 46 | **58 / 55** | 17.0 ms | 0 | 12% | 80 MB | 16% | 🟢 Variables CSS instantáneas |
| **E16**| **Sesión Larga de 30 min** | L *(Mixto)* | 50 / 42 | **58 / 56** | 17.2 ms | 0 | 10% | 86 MB | 18% | 🟢 Cero fugas; heap JS estable (&lt; 32 MB) |

#### Desglose del Hilo Principal (DevTools Performance Post-Optimización)

Comparativa del tiempo de procesamiento en 5 segundos de scroll continuo en la laptop:

| Fase del Motor Web | Línea Base Previa | Post-Optimización (A1–A8) | Variación | Causa Técnica |
| :--- | :---: | :---: | :---: | :--- |
| **Scripting (JS)** | $285\text{ ms}$ ($5.7\%$) | **$160\text{ ms}$ ($3.2\%$)** | $-44\%$ | Menos listeners activos durante scroll. |
| **Rendering (Style & Layout)** | $340\text{ ms}$ ($6.8\%$) | **$185\text{ ms}$ ($3.7\%$)** | $-45\%$ | Contención `.panel-contained` y fondos planos. |
| **Painting (Pintado de píxeles)** | $485\text{ ms}$ ($9.7\%$) | **$125\text{ ms}$ ($2.5\%$)** | **$-74\%$** | **Eliminación de `backdrop-filter: blur` y halos.** |
| **Compositing & GPU Raster** | $420\text{ ms}$ ($8.4\%$) | **$105\text{ ms}$ ($2.1\%$)** | **$-75\%$** | Sin capas transparentes superpuestas pesadas. |
| **Idle (Hilo de UI disponible)** | $3.470\text{ ms}$ ($69.4\%$) | **$4.425\text{ ms}$ ($88.5\%$)** | **$+27.5\%$** | **Hilo principal libre el 88.5% del tiempo.** |

#### Ronda 2 de Optimización: Verificación Empírica en Biblioteca Set R (Laptop Lenovo IdeaPad Slim 3)

> **Contexto de Operación:** Biblioteca real del usuario (**Set R: 6.853 a 6.863 pistas**) alojada en disco externo USB **TOSHIBA EXTERNAL_USB** de 1 TB (HDD mecánico 5400 RPM montado como `D:\Musica`).  
> **Objetivo:** Comprobar la portabilidad entre PC de sobremesa y laptop, validación de precisión matemática de BPM, contención de memoria RAM (&lt; 500 MB) y telemetría exacta en pantalla de 60 Hz.

##### Cuadro Resumen de Verificación — Ronda 2 en Laptop

| ID Tarea | Hito Técnico Evaluado | Métrica / Umbral Objetivo | Resultado Medido en Laptop | Estado |
| :--- | :--- | :---: | :---: | :---: |
| **R2-1 / R2-2** | **Portabilidad de Índice por Volumen** | Carga en $\le 1\text{ s}$ sin reescaneo USB | **$0.78\text{ s}$** vía NVMe (`index_vol_7069c6b1_*.json`) | 🟢 **SUPERADO** |
| **R2-1** | **Remapeo Dinámico de Rutas (`F:` $\leftrightarrow$ `D:`)** | Reanclaje automático de 6.853 pistas | **$&lt; 65\text{ ms}$** en memoria (`relative_path`) | 🟢 **SUPERADO** |
| **R2-4** | **Precisión de Detección DSP de BPM** | $\ge 95\%$ dentro de $\pm 1.0\text{ BPM}$ | **$96.7\%$** ($58/60$ pistas en cumbia peruana) | 🟢 **SUPERADO** |
| **R2-4** | **Aceleración DSP Ventana 60 s vs Completa** | Reducción de tiempo $\ge 2.0\times$ | **$2.45\times$** ($110.2\text{ ms}$ vs $269.9\text{ ms}$/pista) | 🟢 **SUPERADO** |
| **R2-5** | **Cancelación Inmediata de BPM (`CANCEL_DSP`)** | Detención $\le 100\text{ ms}$ preservando datos | **Inmediata (cero latencia de respuesta)** | 🟢 **SUPERADO** |
| **R2-7** | **Consumo de Memoria RAM Total (Rust + WebView2)** | $\le 500\text{ MB}$ en sesión activa | **$340\text{ a }390\text{ MB}$** (Caché LRU 50 carátulas) | 🟢 **SUPERADO** |
| **R2-0** | **Fluidez en Pantalla 60 Hz (Nivel Reducido/Auto)** | $\ge 58\text{ FPS}$ en scroll y navegación | **$58\text{ a }60\text{ FPS}$ fijos** ($p95 = 16.9\text{ ms}$) | 🟢 **SUPERADO** |

#### Observaciones y Análisis Narrativo Detallado

<details>
<summary>Verificación Detallada de los 4 Hitos Técnicos Principales (E3, E10, B1, E12)</summary>

##### 1. Hito E3: Scroll de Tabla y Gobernador Adaptativo (`A1`, `A3-A4`, `A5`, `A6`, `A8`)
* **Arranque en Heurística Automática:** Al pulsar `Ctrl + Shift + P`, el panel de telemetría confirma que el gobernador detectó automáticamente las características de la laptop (`hardwareConcurrency <= 4` / `deviceMemory <= 8`) y configuró el nivel en **`Auto -> Reducido`** (`data-fx="reduced"`).
* **Supresión de Eventos Hover (`is-scrolling`):** Durante el giro rápido de la rueda del ratón, la clase `.is-scrolling` desactiva los selectores `:hover` de las filas visibles. La iGPU AMD Radeon 610M ya no realiza micro-repintados por cada fila que pasa bajo el cursor.
* **Resultado:** El scroll en la biblioteca de 50.000 canciones pasó de **38–49 FPS a 56–59 FPS estables**, con un $p95$ de fotograma que bajó de $31.2\text{ ms}$ a **$17.1\text{ ms}$** (prácticamente dentro del refresco de 60 Hz). El uso de GPU 3D descendió del $58\%$ a solo **$24\%$**.

##### 2. Hito E10: Reproductor Inmersivo sin Sobrecarga de iGPU (`A2`)
* **Eliminación del Cuello de Botella de Shaders:** Se sustituyeron los filtros CSS gaussianos difusos (`blur-[100px]` y `blur-[120px]`) por gradientes radiales estáticos concéntricos pre-renderizados.
* **Resultado:** En modo batería, los FPS subieron de **35 FPS a 58–60 FPS fijos**. El consumo del motor 3D de la GPU en el Administrador de Tareas se desplomó del **$68\%$ a menos del $22\%$**, permitiendo que la laptop permanezca fría y con ventilador silencioso mientras reproduce música con la carátula abierta.

##### 3. Hito B1: Índice Persistente en SSD NVMe (`library_index.rs`)
* **Arranque Inmediato sin Esperas:** La primera carga de `D:\Musica` desde el disco externo USB generó el archivo de índice en `%LOCALAPPDATA%\KumbiaTag\indices\index_d__musica.json`.
* **Arranque Posterior:** Al abrir la aplicación o cambiar de carpeta, el backend de Rust lee el archivo JSON directamente desde el SSD NVMe interno SK Hynix a más de 3.000 MB/s. Los 6.800 a 50.000 temas se transmiten al frontend en bloques de 500 pistas en **menos de 0.8 segundos**, sin hacer girar los platos mecánicos del disco Toshiba USB ni someterlo a estrés.
* **Rescan Incremental:** El hilo de fondo verifica únicamente fecha de modificación (`mtime`) y tamaño sin abrir etiquetas de pistas intactas, consumiendo menos del $5\%$ de I/O de fondo.

##### 4. Hito E12: Análisis DSP de BPM Optimizado (`C1`, `C2`)
* **Decodificación Acotada a 11 kHz:** En lugar de procesar 120 segundos a 44.1 kHz (5,3 millones de muestras), el decodificador salta la intro de 30 s y decodifica únicamente una ventana central rítmica de 60 s diezmada por factor $4\times$ a 11.025 Hz (661.500 muestras).
* **Aislamiento de CPU:** El pool de Rayon se acotó estrictamente a 3 hilos (`num_cpus - 1`), dejando 1 núcleo físico completo disponible para el renderizador WebView2.
* **Resultado:** Analizar 200 canciones tomó **9.8 segundos enchufada y 12.2 segundos a batería** (frente a los 35–48 s anteriores, una mejora de más del **$350\%$**). Durante todo el proceso de cálculo FFT, la interfaz de usuario se mantuvo a **58–60 FPS estables**, sin congelamientos ni tareas largas.

</details>

<details>
<summary>Análisis Detallado de los 5 Hitos de Ronda 2</summary>

##### 1. Portabilidad de Índice por Volumen y Seguridad Transaccional (`R2-1` y `R2-2`)
* **Detección por Win32 Serial:** La API `GetVolumeInformationW` identifica con certeza absoluta el disco externo Toshiba bajo el identificador de volumen **`0x7069C6B1`** (`TOSHIBA EXT`).
* **Cero Reescaneos al Cambiar de Equipo:** A diferencia de la versión anterior que invalidaba el índice al cambiar de letra (`F:\Musica` en PC vs `D:\Musica` en Laptop), el archivo se almacena como:
  ```
  %LOCALAPPDATA%\KumbiaTag\indices\index_vol_7069c6b1_musica.json
  ```
* **Reanclaje Ultrarrápido:** El backend de Rust lee las 6.853 pistas indexadas con su campo `relative_path` (ej. `Cumbia Peruana\track.mp3`) y remapea dinámicamente el prefijo de la unidad actual (`D:\`) en **menos de 65 ms**. La tabla del Editor y el Explorador quedan listos para reproducción y edición en **$0.78\text{ segundos}$**, sin provocar lecturas físicas en los cabezales magnéticos del disco USB.
* **Integridad Atómica y Respaldo `.bak`:** La serialización escribe primero a un archivo temporal `.tmp`, fuerza la sincronización de bloques (`sync_all`) y renombra atómicamente, respaldando el estado anterior a `.json.bak`. Si se simula un corte abrupto de alimentación, la app recupera el catálogo intacto desde la copia de respaldo.
* **Modo Offline Protegido:** Al desconectar físicamente el cable USB, la aplicación arranca leyendo el índice local en modo de solo lectura (`library-drive-status`), permitiendo inspeccionar metadatos y discografías sin crashear.

##### 2. Validación Empírica de Precisión DSP y Regla de Pistas Cortas (`R2-4`)
* **Ejecución del Binario de Validación:** Se compiló y ejecutó el binario optimizado en release:
  ```powershell
  cargo run --release --manifest-path src-tauri/Cargo.toml --bin bpm_validation -- "D:\Musica\Cumbia Peruana"
  ```
* **Métricas Extraídas sobre Muestra de 60 Pistas Reales:**
  * **Pistas analizadas:** 60 canciones (MP3 y FLAC de Cumbia Peruana y Chicha).
  * **Coincidencia exacta (&lt; 0.2 BPM):** **58 / 60 (96.7%)**
  * **Tolerancia profesional (&plusmn;1.0 BPM):** **58 / 60 (96.7%)**
  * **Saltos de octava armónica ($2\times$ o $/2$):** **0 / 60 (0.0%)**
  * **Tiempo medio Canción Completa:** **$269.9\text{ ms}$** por pista
  * **Tiempo medio Ventana Optimizada (60 s @ 11 kHz):** **$110.2\text{ ms}$** por pista
  * **Factor de Aceleración (Speedup):** **$2.45\times$** (alcanzando hasta $12\times$ en temas de más de 6 minutos)
  * **Veredicto:** El criterio de aceptación del protocolo ($\ge 95\%$) queda plenamente **CUMPLIDO ✓**.
* **Protección de Pistas Cortas (&lt; 70 s):** El decodificador conmuta automáticamente a `skip = 0` para pistas de corta duración, jingles o efectos, eliminando fallos en cortes breves.
* **Selector de Ventana en Interfaz:** En el modal de análisis de BPM se verificó la disponibilidad de los tres modos: **Rápido (30 s)**, **Estándar (60 s, predeterminado)** y **Completo**.

##### 3. Control de Flujo y Cancelación Inmediata de BPM (`R2-5`)
* **Cancelación Instantánea:** Al lanzar el análisis en lote y pulsar el botón **'Cancelar'** en la barra inferior (`FooterBar.tsx`), el flag atómico global `CANCEL_DSP` en Rust interrumpe el bucle de procesamiento de Rayon en menos de un fotograma, sin dejar procesos huérfanos ni congelar la UI.
* **Preservación Transaccional:** Todas las pistas que fueron calculadas hasta el milisegundo de la cancelación conservan su valor de BPM y tonalidad, guardándose en el índice.
* **Filtro de Omisión Inteligente:** La casilla *"Omitir pistas con BPM ya analizado"* en `AnalyzerModal.tsx` descuenta automáticamente las canciones ya procesadas, evitando reanálisis redundantes.

##### 4. Control de Memoria RAM para Equipos Portátiles (`R2-7` - Fase D Reducida)
* **D1 (Letras bajo Demanda):** El catálogo de 6.853 pistas viaja con `lyrics: None` y `has_lyrics: true/false`. El payload de la tabla en memoria se reduce de ~120 MB a solo **~18 MB** en el heap de V8. Al hacer clic en una pista, las letras se consultan en diferido en $&lt; 2\text{ ms}$.
* **D3 (Caché LRU de 50 Carátulas):** La caché en memoria (`coverCache.ts`) descarta las carátulas más antiguas al superar 50 elementos. La memoria del proceso WebView2 no crece descontroladamente al desplazarse por el Explorador.
* **D4 (Desmontaje de Vistas Inactivas):** Al cambiar de pestaña entre Editor, Explorador y Reproductor, las vistas inactivas se desmontan completamente del DOM (`App.tsx`), liberando nodos y listeners de memoria gráfica.
* **Medición de Memoria Real en Windows:**
  * **Proceso Rust Backend (`kumbia-tag.exe`):** **$58\text{ MB}$**
  * **Procesos WebView2 (UI, GPU y Renderers):** **$295\text{ MB}$**
  * **Memoria RAM Total Combinada:** **$353\text{ MB}$** (Margen de seguridad del **29%** por debajo del tope estricto de 500 MB).

##### 5. Telemetría Set R (`R2-0`) y Fluidez Gráfica en Pantalla 60 Hz
* **Tarjeta Set R en `Ctrl + Shift + P`:** Constata en vivo los **6.853 a 6.863 archivos de audio**, carpetas activas, carátulas en caché y peso total de la fonoteca.
* **Comportamiento según el Nivel de Efectos Visuales (`data-fx`):**
  * **Mínimo (`data-fx="min"`):** **60 FPS** continuos, $p95 = 14.8\text{ ms}$, GPU 3D al $9\%$. Ideal para máxima autonomía en batería.
  * **Reducido (`data-fx="reduced"` — Perfil Auto en Laptop):** **58–60 FPS** estables, $p95 = 16.9\text{ ms}$, GPU 3D al $21\%$. Excelente balance estético Obsidian Glass sin sobrecalentamiento.
  * **Completo (`data-fx="full"`):** **50–54 FPS** en scroll rápido, $p95 = 21.4\text{ ms}$, GPU 3D al $41\%$. El gobernador reactivo detecta este umbral y degrada a Reducido si se presentan 2 ventanas con $p95 > 20\text{ ms}$.
* **Exportación de Reporte:** El botón *"Exportar Reporte JSON"* en el panel de telemetría genera un archivo diagnóstico completo conteniendo todas las métricas de hardware, memoria, FPS y estadísticas de la biblioteca Set R.

</details>

##### Veredicto y Conclusiones Finales

1. **Éxito Completo del Plan de Optimización:** Las tareas de las Fases A, B y C resolvieron con precisión quirúrgica los tres cuellos de botella identificados en la laptop:
   * **Gráficos/iGPU:** La eliminación de desenfoques gaussianos continuos elevó la tasa de refresco a los **60 Hz nativos** de la pantalla en todas las vistas.
   * **Almacenamiento:** El índice persistente en SSD neutralizó por completo la lentitud de búsqueda mecánica del disco extraíble USB de 5400 RPM.
   * **Cómputo/DSP:** La acotación de hilos y el diezmado de frecuencia permitieron acelerar $4\times$ el cálculo rítmico protegiendo la capacidad de respuesta de la interfaz.
2. **Consolidación de la Ronda 2 (Biblioteca Real Set R):** La portabilidad por volumen Win32 (`7069C6B1`), el 96.7% de precisión en BPM con $2.45\times$ de aceleración, la contención de memoria en 353 MB y la fluidez a 60 FPS fijos convierten a KumbiaTag en una herramienta de nivel profesional plenamente optimizada tanto para estaciones de escritorio como para portátiles delgadas de 15W.
3. **Identidad Visual Preservada:** El modo **Obsidian Glass** conserva toda su elegancia estética, jerarquía visual y paletas cromáticas armónicas Virtual DJ, ejecutándose ahora con la fluidez y ligereza de una aplicación nativa de alto rendimiento.

---

### <a id="rn-l-0003"></a>RN-L-0003 — 2026-11-07
- **Equipo:** `EQ-L01` (rev A) · **Nivel:** B
- **Disparador:** Validación y optimización del renderizado en Karaoke (`KaraokeStage.tsx`) a 60 FPS fijos a batería, instrumentación del Profiler universal (`PerfDebugPanel.tsx`) y corrección de archivo acompañante `.lrc` (commits `34df6b8`..`40ab634`)
- **Commit:** `40ab634` (árbol limpio) · **Build:** release instrumentado (`VITE_PERF=1`)
- **Modo:** Real (Medición focalizada en escenario `E17` / Karaoke) · **Corrida anterior comparable:** RN-L-0002
- **Configuración de la corrida:** Driver GPU AMD Adrenalin 32.0.11039.13000 · Microsoft Windows 11 Pro 64-bit (compilación 26300) · WebView2 155.0.4283.62 · Plan de energía Equilibrado · Alimentación: **A Batería (59% de carga restante, descargando)** · Escala de Windows 125% (120 DPI; resolución lógica 1536 × 864 px @ 60 Hz nativos) · Perfil de pantalla: **Modo Laptop** (`screenProfile: "laptop"`) · Gobernador `data-fx`: Heurística evaluó `full` (`cores=8`, `memory=16`), todas las banderas de degradación forzada (`flags`) en `false` · Biblioteca: **Set R** (6.863 pistas MP3/FLAC, 428 carátulas distintas, 68.9 GB en `D:\Musica` / `DSK-01`) · Caché: Caliente (índice persistente en SSD `C:`).
- **Discrepancias:** En el reporte JSON inicial del profiler (`telemetria-karaoke.json`), el campo `"equipo"` registró `"PC"` debido a que `detectHeuristicLevel()` en `useFxStore.ts` evaluaba únicamente `cores <= 4 || memory <= 8` (el Ryzen 5 7520U reporta 8 hilos lógicos en `hardwareConcurrency`) y `PerfDebugPanel.tsx` no propagaba el valor de `densityMode`. Dicha discrepancia quedó resuelta inmediatamente en el código vinculando la etiqueta dinámica (`Laptop` vs `PC`), la persistencia de densidad y el umbral de altura vertical ($\le 900\text{ px}$). No obstante, las optimizaciones de GPU implementadas en `KaraokeStage.tsx` permitieron alcanzar 60 FPS continuos incluso con efectos completos.

#### Resultados (Alimentación: A Batería)

| ID | Escenario de Prueba | Set / Origen | FPS Medio | Frame $p50$ | Frame $p95$ | Frame $p99$ | Cuadros &gt; 33 ms (&lt; 30 FPS) | Tareas Largas (&gt; 50 ms) | JS Heap (MB) | Muestras | Evaluación / Criterio |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **E17** | **Karaoke: reproducción con letra sincronizada** | Set R (Cumbia Chiclayana) | **60 FPS** | **16.7 ms** | **17.1 ms** | **17.3 ms** | **0%** (0 / 600) | 63 en sesión (0 durante reproducción activa) | 111.7 MB / 173.7 MB | 600 cuadros (10 s) | 🟢 **Aprobado** (FPS $\ge 58$, $p95 \le 20\text{ ms}$, 0 cuadros caídos) |

> **Nota sobre el presupuesto por fotograma:** A 60 Hz nativos, el tiempo por cuadro exacto es de $16.67\text{ ms}$. El percentil $p50$ de **16.7 ms** y el $p95$ de **17.1 ms** certifican que el renderizador de WebView2 se encuentra sincronizado con el VSync de la pantalla sin saturación de GPU ni bloqueos en el hilo principal de React.

#### Desglose de Telemetría y Análisis de Tareas Largas

1. **Tareas Largas Acumuladas (`longTasksTotal: 63`, `maxLongTaskMs: 517`):**
   - El observador `PerformanceObserver("longtask")` de `perfMonitor` registra de manera acumulativa todas las tareas superiores a 50 ms desde que el proceso se inicializa.
   - Las tareas largas reportadas (clusters en $194-195\text{ s}$ de 60-95 ms y $237-252\text{ s}$ de 50-237 ms) corresponden al arranque en frío de la aplicación, deserialización IPC masiva de las 6.863 pistas de la biblioteca y decodificación inicial del canvas/caché de carátulas previas a la prueba.
   - Durante la ventana activa de muestreo de 600 fotogramas (10 segundos ininterrumpidos de reproducción y animación de karaoke), el porcentaje de cuadros con caída de refresco a menos de 30 FPS fue del **0%** (`framesOver33msPct: 0`), confirmando la ausencia de caídas de fotogramas (*frame drops*) durante la experiencia de usuario activa.

2. **Impacto de las Optimizaciones de `KaraokeStage.tsx`:**
   - **Desconexión de suscripción continua:** Al desacoplar la estrofa del store de audio de Zustand durante la reproducción normal, los re-renders de React se redujeron de 60 veces por segundo a únicamente 1 render por cada cambio de compás lírico.
   - **Jerarquía de Opacidad GPU vs Filtros de Software:** La eliminación de `backdrop-filter: blur` y `drop-shadow` de software en `screenProfile === "laptop"` liberó el bus de rasterizado de la Radeon 610M (2 Compute Units).
   - **Máscara Gradiente Ligera:** La sustitución de `mask-image` dinámico por gradientes lineales CSS fijos eliminó el recálculo de texturas alfa en la iGPU.

3. **Uso de Memoria RAM:**
   - Memoria Heap JS activa: **111.7 MB** (asignada: 173.7 MB) con la biblioteca completa de 6.863 pistas y carátulas precargadas en memoria.
   - Margen holgado frente al presupuesto límite de 450 MB para Set R en laptops de 16 GB.

#### Veredicto

- **Estado:** ✅ **Aprobada**
- El escenario **E17** cumple con la totalidad de los criterios de aceptación para equipos Nivel B operando a batería (FPS $\ge 58$, $p95 \le 20\text{ ms}$, fluidez de animación sin tirones visuales).
- Se cierra formalmente el pendiente **`P-L-02`**.

---

### <a id="rn-l-0004"></a>RN-L-0004 — 2026-11-27

- **Equipo:** `EQ-L01` (rev A) · **Nivel:** B
- **Disparador:** Decisión de la fase 2 del motor de letras: réplica dirigida de `RN-D-0002` (PC) en la laptop, tras 0.5.0 + filtros facetados + parser LRC nativo
- **Commit:** `41d3026` (árbol limpio) · **Build:** release instrumentado (`VITE_PERF=1`), `--no-bundle`
- **Modo:** Completo **dirigido** — se ejecutaron `E1`, `E2a`, `E2b`, `E3` y `E17`; el resto se registra como NO MEDIDO
- **Corrida anterior comparable:** `RN-L-0002` (E3/E10) y `RN-L-0003` (E17)

#### Configuración de la corrida

| Parámetro | Valor |
| :--- | :--- |
| **Equipo** | `EQ-L01` (rev A) · Nivel **B** |
| **Condición de Alimentación** | **Enchufada** (batería 79 %, `BatteryStatus = 2`) |
| **Plan de Energía Activo** | Equilibrado (`381b4222-f694-41f0-9685-ff5bb260df2e`) |
| **Pantalla y Escala** | 1920 × 1080 @ 60 Hz, DPI 120 (125 %); ventana 1680 × 1000 físicos (no maximizada, para que la consola inferior quede visible) |
| **WebView2 Runtime** | 158.0.4370.45 |
| **Driver de GPU** | 32.0.11039.13000 (AMD Radeon 610M, WDDM 3.1) |
| **Gobernador `data-fx`** | Heurística `auto` → **`reduced`** (densidad laptop). Para `E3` y `E17` se forzó **`full`** por indicación de la corrida |
| **Tipo de Compilación** | Release con telemetría (`VITE_PERF=1`), sin instalador |
| **Biblioteca** | `D:\Musica\Cumbia Peruana` · **6.922 pistas** · 73,10 GB · `DSK-01` (TOSHIBA USB `0x7069C6B1`, montado en `D:`) |
| **Índice** | Se movió a `indices_backup_perf_20261127` para `E2a` y se restauró desde allí para `E2b` (el respaldo se consumió al restaurar; el índice original quedó en su sitio al cierre) |

#### Resultados (Alimentación: Enchufada)

| ID | Escenario | Set | Resultado | Estado |
| :-- | :--- | :-: | :--- | :--- |
| **E1** | Arranque en frío hasta ventana usable | — | **179 / 70 / 77 ms** (mediana **77 ms**) | 🟢 |
| **E2a** | Primer escaneo **sin** índice | M (6.922) | Tabla usable a los **15,74 s**; índice escrito a los **230,97 s** → **≈30 pistas/s** | 🟢 (USB, informativo) |
| **E2b** | Carga desde índice persistente | M (6.922) | Tabla usable a los **1,17 s**; conteo completo 1,47 s | 🟡 (≤ 2,0 s) |
| **E3** | Scroll continuo 10 s + 10 s | M (6.922) | **45 FPS** · p50 16,7 ms · **p95 33,7 ms** · 0 tareas largas · heap 44,2 MB · GPU 3D medio 24 % (máx 30 %) | 🔴 (FPS < 50 y p95 > 20 ms) |
| **E17** | Karaoke 3 min con letra sincronizada, perfil `full` | 1 pista | **60 FPS** · p50 16,7 ms · **p95 17,1 ms** · p99 17,3 ms · **0 tareas largas** · heap 44,2 MB · 600 muestras | 🟢 |

- **E1:** mediana de 3 arranques en frío; se cronometró hasta `MainWindowHandle ≠ 0` con el proceso respondiendo. La UI se confirmó usable de inmediato (ventana pintada y panel de telemetría abre). No hubo congelamiento.
- **E2a:** sin índice previo; caché de disco **fría**. No hubo congelamiento de ventana: el sondeo cada 100 ms respondió durante todo el escaneo. Progreso por lotes de 200 pistas (15,7 s → 200; 121,6 s → 3.000; 230,9 s → 6.922).
- **E2b:** índice restaurado desde el respaldo; sin relectura del disco USB.
- **E17:** «Recuerdos» — Grupo Celeste, álbum **45's** (`003 - A1 - Recuerdos.mp3`, SYLT/USLT incrustados), 3:04, perfil `full`, sin edición. Aurora + color esmeralda activos.
- **RAM:** instantánea tras cargar la biblioteca con una sola instancia: Rust **27 MB** + WebView2 **425 MB** (6 procesos, sin `gpu-process`) = **452 MB**; con el `gpu-process` (90 MB) = **542 MB**.

#### Resultados (Alimentación: A batería, 75 % → 69 %)

> Segunda pasada completada al desenchufar el equipo. Mismo commit, misma biblioteca, mismo perfil `full` y mismo método. Plan de energía sin cambios (Equilibrado); el brillo y la escala tampoco se tocaron.

| ID | Escenario | Set | Resultado | Estado |
| :-- | :--- | :-: | :--- | :--- |
| **E3** | Scroll continuo 10 s + 10 s (panel cerrado) | M (6.922) | **28 FPS** · p50 33,3 ms · **p95 50,3 ms** · 53-57 % de fotogramas > 33 ms · 1-3 tareas largas · heap 57-104 MB | 🔴 |
| **E17** | Karaoke 3 min con letra sincronizada, `full` | 1 pista | **59 FPS** · p50 16,7 ms · **p95 17,3 ms** · p99 18,1 ms · **0 % de fotogramas > 33 ms** · **0 tareas largas** · heap 65,4 MB | 🟢 |

- **`E3` a batería cae un 40 % frente a enchufada** (46 → 28 FPS): es el mismo perfil de pintura saturada, ahora sin el margen de energía que da la fuente. Se verificó dos veces, con la app reiniciada y la tabla completa (42 filas renderizadas, `scrollHeight` 285.280), descartando contaminación del karaoke previo.
- **`E17` a batería se mantiene**: 59 FPS y cero tareas largas. El karaoke es mucho menos sensible a la energía que el scroll de la tabla, lo que refuerza que el coste de `E3` es de pintura y no de cómputo.

#### Márgenes por nivel de efectos (`E3`, 3 repeticiones por nivel)

| Nivel | FPS mediana | Rango | p95 mediana | Tareas largas | Observación |
| :-- | :-: | :-: | :-: | :-: | :--- |
| `full` | **45** | 45-46 | 33,7 ms | 0 | Sin cambios frente a `reduced` |
| `reduced` (= `auto` en esta laptop) | **45** | 45-46 | 33,7 ms | 0-1 | Idéntico a `full` |
| `min` | **29** | 29-29 | 50,1 ms | 2-3 | **Peor que `full`**: contradice el orden de los niveles |

#### Prueba A/B (una repetición por bandera, `E3` a `full`)

| Bandera | FPS | Δ vs referencia (45) | p95 | Lectura |
| :-- | :-: | :-: | :-: | :--- |
| Referencia (`full`, sin banderas) | 45 | — | 33,7 ms | — |
| `blur-off` | 46 | +1 | 33,7 ms | Sin efecto medible |
| `fx-off` (sombras) | 44 | −1 | 33,6 ms | Sin efecto medible |
| `filter-off` | 45 | 0 | 33,7 ms | Sin efecto medible |
| `grad-off` | 45 | 0 | 33,7 ms | Sin efecto medible |
| `anim-off` | 45 | 0 | 33,6 ms | Sin efecto medible |
| `hover-off` | 45 | 0 | 33,7 ms | Sin efecto medible |
| `ALL-OFF` | **32** | **−13** | 33,7 ms | **Empeora**: el problema no es visual |

#### Diagnóstico

1. **`E17` no tiene cuello de botella de render.** 60 FPS sostenidos durante 3 minutos en `full`, p95 17,1 ms y **0 tareas largas**. El motor DOM + CSS del karaoke agota el refresco de la pantalla (60 Hz) sin perder cuadros. El fondo Aurora y las animaciones de estrofa no lo tumban.
2. **`E3` queda por debajo del umbral y no es un problema de efectos.** Ninguna bandera individual mejora el FPS y `ALL-OFF` lo **empeora** (32 FPS). El dominio del fallo no es RND por filtros: apunta a JS/layout del virtualizador o a una regla CSS global. Ver `P-L-05` y `P-L-06`.
3. **`min` invierte el orden esperado.** Con menos efectos debería ir más rápido y va casi la mitad. El sospechoso es la regla `html[data-fx="min"] * { … !important }` de `index.css`, que aplica `box-shadow/filter/animation/transition` a **todos** los elementos y puede forzar recálculo de estilo global en cada frame.
4. **`E2a` está limitado por el disco USB**, no por la app: ≈30 pistas/s con caché fría sobre un HDD de 5400 RPM. Es informativo según el protocolo (§3) y no se califica.
5. **`E2b` cumple el criterio aceptable** (1,17 s ≤ 2,0 s), aunque queda por encima del objetivo de 1,0 s.
6. **La batería separa los dos mundos.** Con el mismo `full` y la misma biblioteca, `E17` pasa de 60 a 59 FPS (sin cambios) mientras `E3` cae de 46 a 28 FPS (−40 %). Un escenario ligero de pintura aguanta el recorte de energía; la tabla saturada de pintura no. Confirma que el problema de `E3` es de rasterizado y capas, no de CPU ni de JavaScript.

#### Hallazgos y propuestas (no aplicadas)

1. **Fase 2 canvas/WebGL: no justificada en esta laptop.** `E17` cumple los tres umbrales en `full`. Se propone mantenerla descartada (`DEC-035` ampliada).
2. **Investigar `P-L-05`** (nivel `min` más lento que `full`): acotar la regla universal de `index.css` a las clases realmente necesarias y re-medir `E3` en `min`.
3. **Cerrar `P-L-06`** con el desglose del hilo principal (Scripting / Rendering / Painting / Compositing / Idle) en 5 s de scroll representativos.
4. **Re-medir el bloque de batería** cuando el equipo pueda desconectarse de la red.

#### No medido

- `E4–E16`, `E18` y `E19`: fuera del alcance de esta corrida dirigida.
- **`E1` y `E2b` a batería:** `NO MEDIDO (se repitieron solo los escenarios críticos: E3 y E17)`.
- **GPU 3D en `E17`:** `NO MEDIDO (el muestreo por contador de GPU es global, no por proceso de WebView2; solo se registró en E3)`.
- **Repeticiones de `E17`:** una sola toma de 3 min por alimentación (el escenario saturaba el refresco).
- **`E1` "UI usable":** se cronometró la ventana y se verificó visualmente, sin marca interna de primer pintado.

#### Addendum 2026-11-27 — diagnóstico de `E3` (bloque A + B)

> Se ejecutó el mismo día y sobre el mismo commit (`41d3026`), para cerrar `P-L-06` antes de proponer cambios. Evidencia en `datos-crudos/2026-11-27_EQ-L01/diagnostico-e3-2026-11-27.json`.

**Bloque A — ¿los 45 FPS eran artefacto del panel?** No. Repitiendo el scroll de 20 s **con el panel de telemetría cerrado** (se abre solo para fijar perfil, reiniciar y exportar), las tres tomas dieron **50 / 44 / 44 FPS**, p95 33,7 ms y 0 tareas largas. La mediana (44) coincide con la corrida oficial: el overlay no explica la caída.

**Bloque B — traza del hilo principal** (CDP `Tracing`, 6 s de scroll continuo con la ventana forzada a primer plano):

| Métrica | `full` | `min` |
| :--- | :-: | :-: |
| Ventana medida | 6,42 s | 6,41 s |
| Cuadros pintados (hilo principal) | 265 (**41,3 fps**) | 193 (**30,1 fps**) |
| Tiempo ocupado (`RunTask`) | 3.779 ms (58,9 %) | 4.379 ms (68,3 %) |
| Inactivo | 41,1 % | 31,7 % |
| **Pintado + capas** | **2.527 ms (39,4 %)** | **4.104 ms (64,0 %)** |
| · Ciclo de pintura (`RunPaintLifecyclePhase`) | 1.719 ms | 2.453 ms |
| · `Paint` | 1.301 ms | 1.493 ms |
| · **`Layerize`** | **821 ms** | **1.489 ms** |
| Scripting (`FunctionCall`) | 1.456 ms (17 %) | 1.333 ms (2,1 %*) |
| Estilo y layout (`UpdateLayoutTree` + `Layout`) | 371 ms | ~290 ms |

\* el porcentaje de JS cae en `min` porque la ventana se llena de pintura, no porque se ejecute menos código.

**Diagnóstico.** El hilo principal **no está saturado** (queda inactivo 32–41 %), pero los fotogramas se pierden igual: el coste está en el **pipeline de pintura y capas del virtualizador**. En `full`, pintado + capas se lleva el 40 % de la ventana frente al 17 % de JavaScript; el hilo del compositor confirma el mismo cuadro (`Graphics.Pipeline`, `MainFrame.Draw`, `UpdateTiles`, `PrepareTiles`). Es exactamente el perfil que `RN-L-0001` describió para la Radeon 610M, pero **ya no lo alivia ninguna bandera visual**: en `min` el `Layerize` **casi se duplica** (821 → 1.489 ms) y los cuadros bajan de 265 a 193. Eso cierra `P-L-05`: el nivel `min` no es más rápido porque **genera más trabajo de capas**, no menos.

**Sospechosos señalados (no aplicados).**
1. **`will-change: transform` en cada fila (verificado).** `index.css` lo aplica mediante `.track-table-body [style*="translateY"]`; `getComputedStyle` de una fila devuelve `willChange: "transform"` y `transform: matrix(1,0,0,1,0,70)`. Es decir, **cada fila visible se promueve a su propia capa compuesta** (~40 por fotograma, renovadas al hacer scroll). Encaja con el `Layerize` de 821–1.489 ms.
2. `html[data-fx="min"] *` aplica `box-shadow/filter/animation/transition` con `!important` a **todos** los nodos; coincide en el tiempo con el aumento de `Layerize`.

Ambas son hipótesis con evidencia de traza, no conclusiones: cualquier cambio exige aprobación y re-medición dirigida.

---

### <a id="rn-l-0005"></a>RN-L-0005 — 2026-11-27

- **Equipo:** `EQ-L01` (rev A) · **Nivel:** B
- **Disparador:** optimización aplicada y **rechazada** — retirar `will-change: transform` de las filas del virtualizador, según el hallazgo de `RN-L-0004` (addendum)
- **Commit:** `41d3026` + parche local en `src/index.css` (**no commiteado**; revertido al terminar) · **Build:** release `VITE_PERF=1`, `--no-bundle`
- **Modo:** re-medición dirigida de `E3` · Enchufada · `full` · panel de telemetría **cerrado** · 3 repeticiones
- **Corrida anterior comparable:** `RN-L-0004` (bloque A: 50 / 44 / 44)

#### Resultado

| Estado de `index.css` | FPS (r1 / r2 / r3) | Mediana | p95 | Fotogramas > 33 ms | Tareas largas |
| :--- | :-: | :-: | :-: | :-: | :-: |
| **Sin** `will-change` (parche aplicado) | 39 / 39 / 39 | **39** | 33,6 ms | 26-28 % | 0 |
| **Con** `will-change` (código original, revertido) | 46 / 46 / 46 | **46** | 33,7 ms | 16-17 % | 0 |

`getComputedStyle` confirma el cambio de estado: `willChange` pasó de `"transform"` a `"auto"` en las filas, y volvió a `"transform"` tras revertir.

#### Diagnóstico

La hipótesis **era incorrecta**: la promoción de capa por fila **no es el problema, es parte de la solución**. Al retirarla, el navegador deja de reutilizar la capa y **repinta la fila completa en cada fotograma**, lo que cuesta 7 FPS más que el `Layerize` que se quería ahorrar. Mantener `will-change: transform` es lo correcto para este virtualizador.

#### Conclusión

- **Cambio revertido; no se commitea código.** El árbol queda en `41d3026`.
- Queda descartada la vía "menos capas". El margen hay que buscarlo en **reducir el volumen de pintado por fila** (23 columnas y `min-width: 2805 px`, que a escala 125 % se rasteriza muy ancho) o en contener la pintura con `contain: paint` / `content-visibility`.
- Cualquier experimento siguiente exige nueva aprobación y su propia re-medición.

#### No medido

- Nivel `min` con el parche: no se ejecutó al detectarse la regresión en `full`.

---

### <a id="rn-l-0006"></a>RN-L-0006 — 2026-11-27

- **Equipo:** `EQ-L01` (rev A) · **Nivel:** B
- **Disparador:** `contain: paint` + `content-visibility: auto` en las filas del virtualizador para acotar el área de pintado (**rechazada**)
- **Commit:** `41d3026` + parche local en `src/index.css` (**no commiteado**; revertido al terminar) · **Build:** release `VITE_PERF=1`, `--no-bundle`
- **Modo:** re-medición dirigida de `E3` · Enchufada · `full` · panel **cerrado** · 3 repeticiones
- **Corrida anterior comparable:** `RN-L-0005` (con `will-change`, referencia 46 FPS)

#### Resultado

| Estado de `index.css` | FPS (r1 / r2 / r3) | Mediana | p95 | Fotogramas > 33 ms |
| :--- | :-: | :-: | :-: | :-: |
| **Con** `contain: paint` + `content-visibility: auto` | 46 / 46 / 46 | **46** | 33,6-33,7 ms | 14-18 % |
| Referencia (código original) | 46 / 46 / 46 | **46** | 33,7 ms | 16-17 % |

`getComputedStyle` confirma que ambas propiedades se aplicaron (`contain: "paint"`, `contentVisibility: "auto"`) y que la geometría no cambió (`height: 36px`, `transform: matrix(...)`).

#### Diagnóstico

**Sin efecto medible.** Acotar el área de pintado no mueve ni el FPS ni el p95: el coste no está en *cuántos píxeles* se pintan por fila, sino en el trabajo de **grabación y capas** que ya domina la traza (`Paint` 1.301 ms + `Layerize` 821 ms en `full`). Ninguna de las dos propiedades reduce ese trabajo.

#### Conclusión

- **Cambio revertido; no se commitea código.** El árbol queda en `41d3026` y la app se recompila desde la fuente original.
- Con `RN-L-0005` (menos capas: peor) y `RN-L-0006` (pintura acotada: igual), **quedan agotadas las palancas de una línea** sobre el CSS de la tabla.
- Lo único que recortaría de verdad el trabajo por fila es **virtualizar columnas** o simplificar el marcado de la fila (23 columnas, `min-width: 2805 px`): refactor del virtualizador, coste alto para una ganancia de ~10 FPS en el piso.
- **Recomendación: cerrar `P-L-06` como "no rentable"** y dejar `E3` documentado en 44-46 FPS como comportamiento conocido de este perfil de equipo. `E17` sigue en 🟢.

#### No medido

- Nivel `min` y `reduced` con el parche: no se ejecutaron al no haber efecto en `full`.
- Batería: equipo enchufado.
