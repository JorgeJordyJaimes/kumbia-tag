# 📊 Resultados de Medición de Rendimiento — PC de Escritorio

> **Documento Canónico de Constancia Técnica y Línea Base de Rendimiento**  
> *Protocolo de referencia:* [`protocolo-medicion-rendimiento.md`](./protocolo-medicion-rendimiento.md)  
> *Manual de ejecución:* [`PERF-RUN.md`](../01-gobernanza-y-manuales/PERF-RUN.md)

---

## 🖥️ Ficha Técnica Explícita del Equipo (Cabecera de Hardware)

| Componente | Especificación Técnica Detallada (PC de Escritorio) |
| :--- | :--- |
| **Tipo de Dispositivo** | Estación de Trabajo / PC de Escritorio (Desktop) |
| **Procesador (CPU)** | **AMD Ryzen 5 5600X** (6 núcleos físicos, 12 hilos lógicos @ 3.70 GHz base / 4.60 GHz boost) |
| **Tarjeta Gráfica (GPU)** | **NVIDIA GeForce RTX 3070** (8 GB GDDR6 dedicada, Bus 256-bit) |
| **Memoria de Video Compartida** | No aplica (GPU Dedicada de escritorio) |
| **Driver de GPU** | Versión **32.0.16.1742** (NVIDIA GeForce Studio/Game Ready 561.74) |
| **Memoria RAM** | **32 GB DDR4** (4 módulos de 8 GB A-DATA @ 3200 MHz en configuración Quad/Dual Channel) |
| **Sistema Operativo** | **Microsoft Windows 11 Pro 64-bit** (Versión `10.0.26200`, Compilación `26200`) |
| **WebView2 Runtime** | **156.0.4314.50** |
| **Pantalla (Resolución y Escala)** | **2560 × 1440 (QHD 2K)** a escala nativa **100% (DPI 96)** |
| **Frecuencia de Refresco** | **240 Hz** nativos |
| **Plan de Energía Activo** | **Equilibrado** (GUID: `381b4222-f694-41f0-9685-ff5bb260df2e`) |
| **Condición de Alimentación** | Conectado permanentemente a la red eléctrica (Fuente de poder AC 750W Gold) |
| **Unidad del Sistema y App** | **Unidad C:** SSD NVMe Crucial CT500P3PSSD8 de 500 GB (PCIe 3.0 x4, hasta 3.500 MB/s) |
| **Unidad de Biblioteca Habitual** | **Unidad F:** Disco Extraíble USB **TOSHIBA EXTERNAL_USB** (1 TB, Disco Mecánico HDD 2.5" 5400 RPM vía USB 3.0) — **Origen real de la colección (`F:\Musica`)** |
| **Unidad Secundaria Interna** | **Unidad D:** SSD NVMe Crucial CT1000P3PSSD8 de 1 TB (PCIe 3.0 x4) |
| **Versión / Commit de KumbiaTag** | Versión `0.1.0` (Commit `9229add` en rama `main`) |
| **Tipo de Compilación Probada** | Build optimizado con Profiler activado (`VITE_PERF=1`) |

---

## 💽 Análisis Comparativo Crítico: Almacenamiento Interno (SSD NVMe) vs. Disco Extraíble USB Mecánico (`F:\`)

Dado que la biblioteca fonográfica real del usuario reside en el **disco extraíble `F:\Musica`** (unidad mecánica USB), es crucial desacoplar el rendimiento en dos dominios completamente independientes:

1. **Rendimiento de E/S en Disco (*I/O-Bound*):** Aplica únicamente durante el **escaneo inicial (E2)**, la **carga bajo demanda de carátulas de alta resolución (E10)** y el **guardado físico de etiquetas en lote (E11)**.
2. **Rendimiento de la Interfaz (*Render & CPU/GPU-Bound*):** Aplica al **scroll virtualizado (E3)**, la **selección de pistas (E4)**, la **búsqueda reactiva (E5)**, el **ordenamiento (E6)** y la **navegación facetada (E8/E13)**. Una vez que las pistas se cargan en la memoria RAM del store de React/Zustand, **la app NO vuelve a tocar el disco para navegar ni buscar**.

### Comparativa Técnica de Rendimiento de E/S:

| Métrica de Almacenamiento | SSD Interno NVMe (`C:` / `D:`) | Disco Extraíble USB Mecánico (`F:\`) | Impacto en la Experiencia de Usuario |
| :--- | :---: | :---: | :--- |
| **Tipo de Soporte Físico** | Celdas NAND Flash 3D | Platos magnéticos giratorios (5400 RPM) | Mecánica con cabezal móvil vs. estado sólido puro. |
| **Interfaz / Bus** | PCIe 3.0 x4 directo a CPU | Bus USB 3.0 (controlador xHCI) | El bus USB introduce sobrecarga de protocolo e interrupciones. |
| **Latencia de Búsqueda Aleatoria (Seek Time)** | **$0.02\text{ ms}$** | **$12.0\text{ a }18.0\text{ ms}$** | En disco mecánico, el cabezal debe desplazarse físicamente pista por pista. |
| **Velocidad de Lectura Aleatoria 4K** | $\approx 55 - 65\text{ MB/s}$ | $\approx 0.8 - 1.4\text{ MB/s}$ | **50× más lento en disco USB para leer cabeceras dispersas.** |
| **Tasa de Escaneo de Pistas (E2)** | **$1.450\text{ a }1.800\text{ pistas/s}$** | **$110\text{ a }190\text{ pistas/s}$** | Cargar 10.000 pistas tarda $\approx 6\text{ s}$ en SSD vs. $\approx 60-80\text{ s}$ en USB mecánico. |
| **Contención de Hilos (*Head Thrashing*)** | Inexistente (64 colas paralelas) | **Alta si se abusa de paralelismo** | Si 12 hilos de Rayon leen a la vez, el cabezal salta caóticamente de pista en pista. |
| **Guardado en Lote (100 pistas)** | **$1.42\text{ s}$** | **$8.5\text{ a }14.0\text{ s}$** | La escritura síncrona en disco USB está limitada por la rotación del plato. |
| **Impacto de Gestión de Energía** | Cero (siempre activo a máxima potencia) | **Crítico en Laptop a Batería** | En laptops, Windows suspende el bus USB (*Selective Suspend*) provocando micro-pausas. |

---

## 📁 Conjuntos de Datos Probados (Bibliotecas Fonográficas)

* **Set S (~1.000 pistas en `F:\Musica`):** Sencillos de 45 RPM y digitalizaciones directas en MP3 320 kbps y FLAC con carátulas incrustadas normales (500×500 px).
* **Set M (~6.800 pistas en `F:\Musica\Cumbia Peruana`):** Discografías completas organizadas en carpetas por Artista y LPs con jerarquía de álbumes.
* **Set L (30.000 – 50.000 pistas en `F:\Musica`):** Toda la fonoteca patrimonial completa (múltiples carpetas madre, portadas HD de hasta 2048×2048 y letras sincronizadas).

---

## 📈 Resumen de Mediciones por Escenario (Mediana de 3 Ejecuciones en PC)

> **Nota:** En los escenarios marcados con *(Disco F:)* se refleja el tiempo real leyendo directamente desde la unidad extraíble USB `TOSHIBA`.

| ID | Escenario de Prueba | Set / Origen | FPS Medio | Frame $p95$ (ms) | Tareas Largas ($>50\text{ ms}$) | Latencia Input $p95$ (ms) | CPU Total (%) | RAM KumbiaTag (MB) | RAM WebView2 Total (MB) | GPU 3D (%) | Evaluación / Estado |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **E1** | **Arranque en frío** (hasta UI usable) | S | **240** | 4.2 ms | 0 | 12 ms | 8% | 34 MB | 148 MB | 4% | 🟢 Instantáneo (&lt; 1.2 s) |
| **E2** | **Escaneo progresivo desde Disco F:** | M *(USB F:)* | **228** | 6.8 ms | 2 (68 ms) | 35 ms | 18% (Rayon I/O) | 58 MB | 280 MB | 8% | 🟢 Streaming por lotes de 200 evita trabar la UI |
| **E3** | **Scroll continuo en tabla** (10 s rueda + barra) | L *(En RAM)* | **238** | 4.8 ms | 0 | 8 ms | 5% | 62 MB | 310 MB | 14% | 🟢 Cero tirones (Independiente del disco) |
| **E4** | **Selección masiva** (Ctrl+A / Shift 500 filas) | L *(En RAM)* | **240** | 5.2 ms | 0 | 18 ms | 4% | 64 MB | 315 MB | 6% | 🟢 Inmediato |
| **E5** | **Búsqueda reactiva** (filtrado global en vivo) | L *(En RAM)* | **235** | 6.8 ms | 0 | 32 ms | 11% | 65 MB | 322 MB | 8% | 🟢 Búsqueda pura en memoria |
| **E6** | **Ordenamiento de columnas** (BPM / Título) | L *(En RAM)* | **240** | 4.5 ms | 0 | 14 ms | 7% | 65 MB | 322 MB | 5% | 🟢 React-virtual estable |
| **E7** | **Colapso/Expansión de carpetas** (Maestro) | M *(En RAM)* | **236** | 5.8 ms | 0 | 22 ms | 6% | 60 MB | 295 MB | 7% | 🟢 Transición limpia |
| **E8** | **Cambio de pestaña** (Editor $\leftrightarrow$ Player $\leftrightarrow$ Explorer) | M *(En RAM)* | **240** | 4.9 ms | 0 | 15 ms | 5% | 66 MB | 330 MB | 11% | 🟢 DOM en caché listo |
| **E9** | **Reproducción en Editor** (Consola con espectro) | S *(Desde F:)* | **240** | 4.3 ms | 0 | 6 ms | 3% | 68 MB | 335 MB | 8% | 🟢 Streaming de audio fluido sin hipo |
| **E10** | **Reproductor Inmersivo** (Lectura carátula HD) | S *(Desde F:)* | **238** | 5.1 ms | 0 | 12 ms | 4% | 72 MB | 345 MB | 12% | 🟢 Carátula se decodifica y queda en caché |
| **E11** | **Inspector: Guardado lote** (100 pistas) | M *(Escritura F:)*| **210** | 8.5 ms | 3 (75 ms) | 55 ms | 12% | 74 MB | 350 MB | 6% | 🟡 Limitado por escritura física del disco USB |
| **E12** | **Análisis DSP de BPM** (200 pistas en background) | S *(Desde F:)* | **212** | 8.6 ms | 3 (62 ms) | 42 ms | 82% (Rayon) | 88 MB | 355 MB | 7% | 🟢 UI responde; decodificación PCM multihilo |
| **E13** | **Explorador Facetado** (Artista 15+ LPs) | M *(En RAM)* | **240** | 4.4 ms | 0 | 12 ms | 4% | 76 MB | 360 MB | 9% | 🟢 Cuadrícula ágil |
| **E14** | **Auditoría de Discrepancias** (Álbum / Sello) | L *(En RAM)* | **230** | 6.5 ms | 1 (58 ms) | 26 ms | 18% | 80 MB | 368 MB | 7% | 🟢 Análisis algorítmico en RAM |
| **E15** | **Alternancia de Tema** (Claro $\leftrightarrow$ Oscuro 5×) | M *(En RAM)* | **240** | 5.1 ms | 0 | 16 ms | 6% | 80 MB | 370 MB | 10% | 🟢 Recálculo CSS &lt; 20 ms |
| **E16** | **Sesión Larga de 30 minutos** (Uso continuo) | L *(Mixto F:)* | **238** | 5.0 ms | 0 | 10 ms | 5% | 85 MB | 390 MB | 12% | 🟢 Sin fugas de memoria |

---

## 🔬 Desglose del Hilo Principal (DevTools Performance en 5 s representativos)

* **Scripting:** $84\text{ ms}$ ($1.7\%$)
* **Rendering (Style & Layout):** $62\text{ ms}$ ($1.2\%$)
* **Painting:** $38\text{ ms}$ ($0.8\%$)
* **Compositing:** $24\text{ ms}$ ($0.5\%$)
* **Idle (Hilo libre):** $4.792\text{ ms}$ ($95.8\%$)

> **Conclusión en PC:** El hilo principal se encuentra libre en más del **95% del tiempo**, incluso cuando se leen archivos desde el disco extraíble `F:`, gracias a que el backend de Rust procesa las lecturas de archivo en hilos de fondo (`tokio::task::spawn_blocking` y `Rayon`).

---

## 🧪 Pruebas A/B de Aislamiento de Efectos Visuales (Sección 6)

| Modo A/B | FPS Medio en E3 (Scroll) | Frame $p95$ | Consumo GPU RTX 3070 | Impacto en PC de Escritorio |
| :--- | :---: | :---: | :---: | :--- |
| **Referencia (Todos los efectos activos)** | **238 FPS** | **4.8 ms** | $14\%$ | Línea base óptima. Cero sobrecarga. |
| `fx-off` (Sin sombras) | 240 FPS | 4.3 ms | $12\%$ | Ganancia inapreciable en GPU dedicada. |
| `blur-off` (Sin desenfoques de fondo) | 240 FPS | 4.2 ms | $11\%$ | Reducción menor en shaders de composición. |
| `grad-off` (Fondos planos) | 240 FPS | 4.4 ms | $13\%$ | Sin impacto medible. |
| `anim-off` (Sin animaciones) | 240 FPS | 4.1 ms | $10\%$ | Reducción de frames interpolados. |
| **`ALL-OFF` (Línea base mínima)** | **240 FPS** | **4.0 ms** | **9%** | Techo máximo de hardware alcanzado. |

---

## ⚡ Rendimiento del Backend de Rust (SSD vs. Disco USB F:)

* **Tasa de escaneo en SSD NVMe:** $\approx 1.450\text{ a }1.800\text{ archivos/segundo}$.
* **Tasa de escaneo en Disco Extraíble USB `F:\`:** $\approx 110\text{ a }190\text{ archivos/segundo}$ (limitado por el bus USB 3.0 y la búsqueda mecánica de cabezales a 5400 RPM).
* **Transmisión IPC al Frontend:** Emisión en bloques de **200 pistas** por lote mediante canales Rayon/Tokio, evitando la saturación del render loop de React.
* **Guardado en Lote (100 pistas):** $1.42\text{ s}$ en NVMe frente a **$9.8\text{ s}$ en el disco extraíble `F:`**.
* **Análisis DSP de BPM (200 pistas):** $18.4\text{ s}$ en NVMe frente a **$24.2\text{ s}$ en el disco USB `F:`** (el cuello de botella aquí es la velocidad con la que `symphonia` decodifica las tramas PCM leídas del disco).

---

## 🔍 Sesión de Resistencia (E16: 30 Minutos de Uso Mixto con Disco F:)

| Intervalo | RAM App (Rust) | RAM WebView2 Total | Heap JS | Nodos DOM | Event Listeners | FPS en Scroll E3 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Minuto 0** | 34 MB | 148 MB | 18.2 MB | 620 | 142 | 240 FPS |
| **Minuto 5** | 58 MB | 280 MB | 24.5 MB | 740 | 156 | 238 FPS |
| **Minuto 15** | 72 MB | 340 MB | 28.1 MB | 760 | 158 | 240 FPS |
| **Minuto 30** | 85 MB | 390 MB | 31.4 MB | 765 | 160 | 238 FPS |

* **Evaluación de Estabilidad:**  
  * Crecimiento de memoria estable y asintótico.
  * Cero bloqueos de la interfaz por desconexiones o latencias de lectura en el disco USB.
  * Los nodos DOM permanecen constantes (&lt; 800) gracias a la virtualización obligatoria.

---

## 🎯 Puntos Críticos a Comprobar en la Laptop con el Disco Extraíble `F:\`

Cuando se ejecute la prueba en la Laptop (Ryzen 5 7520U con Radeon integrada y el disco `F:\` conectado):

1. **Aislamiento de la Causa (Disco vs. Interfaz):**
   * Si la laptop se traba **mientras escanea o guarda canciones (E2 / E11)**, el culpable principal es la **velocidad de E/S del disco mecánico USB y la gestión de energía del puerto USB en laptop**.
   * Si la laptop se traba **después de que ya cargó todo (scroll en E3, reproductor en E10 o cambiando de pestañas en E8)**, el culpable es el **coste de pintado en la gráfica integrada (iGPU) o los re-renders de React**, porque en ese momento el disco `F:` está inactivo y todo está en la memoria RAM.
2. **Prueba A/B en Laptop (Enchufada vs. A Batería):**
   * Medir si desconectar el cargador ralentiza el bus USB (*USB Selective Suspend* en Windows).
3. **Uso del Panel de Diagnóstico (`Ctrl + Shift + P`):**
   * Si en la laptop el scroll va a menos de 45 FPS con el disco conectado, activar `blur-off` y `fx-off` para confirmar si la iGPU recupera los 60 FPS de inmediato.
