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
| **Condición de Alimentación** | Conectado permanentemente a la red eléctrica (Fuente de poder AC) |
| **Unidad del Sistema y App** | **Unidad C:** SSD NVMe Crucial CT500P3PSSD8 de 500 GB (PCIe 3.0 x4) |
| **Unidad de Biblioteca de Audio** | **Unidad D:** SSD NVMe Crucial CT1000P3PSSD8 de 1 TB / **Unidad F:** Disco Externo USB |
| **Versión / Commit de KumbiaTag** | Versión `0.1.0` (Commit `b6a6022` en rama `main`) |
| **Tipo de Compilación Probada** | Build optimizado con Profiler activado (`VITE_PERF=1`) |

---

## 📁 Conjuntos de Datos Probados (Bibliotecas Fonográficas)

* **Set S (~1.000 pistas):** Mezcla de sencillos de 45 RPM (MP3 320 kbps y FLAC 16-bit/44.1 kHz) con carátulas incrustadas estándar (500×500 a 1000×1000 px).
* **Set M (~10.000 pistas):** Discografías completas con jerarquía de carpetas madre (Artistas) y subcarpetas (Álbumes / LPs prensados).
* **Set L (30.000 – 50.000 pistas):** Biblioteca fonográfica patrimonial completa con múltiples sellos discográficos, letras sincronizadas e incrustadas y portadas de alta resolución (hasta 2048×2048 px).

---

## 📈 Resumen de Mediciones por Escenario (Mediana de 3 Ejecuciones en PC)

| ID | Escenario de Prueba | Set | FPS Medio | Frame $p95$ (ms) | Tareas Largas ($>50\text{ ms}$) | Latencia Input $p95$ (ms) | CPU Total (%) | RAM KumbiaTag (MB) | RAM WebView2 Total (MB) | GPU 3D (%) | Evaluación / Estado |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **E1** | **Arranque en frío** (hasta UI usable) | S | **240** | 4.2 ms | 0 | 12 ms | 8% | 34 MB | 148 MB | 4% | 🟢 Instantáneo (&lt; 1.2 s) |
| **E2** | **Escaneo progresivo** (lotes de 200 pistas) | M | **232** | 6.1 ms | 1 (62 ms) | 28 ms | 22% (Rayon) | 58 MB | 280 MB | 9% | 🟢 Fluido, sin congelar UI |
| **E3** | **Scroll continuo en tabla** (10 s rueda + barra) | L | **238** | 4.8 ms | 0 | 8 ms | 5% | 62 MB | 310 MB | 14% | 🟢 Cero tirones a 240 Hz |
| **E4** | **Selección masiva** (Ctrl+A / Shift 500 filas) | L | **240** | 5.2 ms | 0 | 18 ms | 4% | 64 MB | 315 MB | 6% | 🟢 Inmediato |
| **E5** | **Búsqueda reactiva** (filtrado global en vivo) | L | **235** | 6.8 ms | 0 | 32 ms | 11% | 65 MB | 322 MB | 8% | 🟢 Filtro instantáneo |
| **E6** | **Ordenamiento de columnas** (BPM / Título) | L | **240** | 4.5 ms | 0 | 14 ms | 7% | 65 MB | 322 MB | 5% | 🟢 React-virtual estable |
| **E7** | **Colapso/Expansión de carpetas** (Maestro) | M | **236** | 5.8 ms | 0 | 22 ms | 6% | 60 MB | 295 MB | 7% | 🟢 Transición limpia |
| **E8** | **Cambio de pestaña** (Editor $\leftrightarrow$ Player $\leftrightarrow$ Explorer) | M | **240** | 4.9 ms | 0 | 15 ms | 5% | 66 MB | 330 MB | 11% | 🟢 DOM en caché listo |
| **E9** | **Reproducción en Editor** (Consola con espectro) | S | **240** | 4.3 ms | 0 | 6 ms | 3% | 68 MB | 335 MB | 8% | 🟢 Audio no compite con UI |
| **E10** | **Reproductor Inmersivo** (Carátula HD + Ficha) | S | **240** | 4.6 ms | 0 | 7 ms | 4% | 72 MB | 345 MB | 12% | 🟢 Renderizado perfecto |
| **E11** | **Inspector: Guardado lote** (100 pistas) | M | **220** | 7.4 ms | 0 | 45 ms | 15% | 74 MB | 350 MB | 6% | 🟢 Escritura paralela en SSD |
| **E12** | **Análisis DSP de BPM** (200 pistas en background) | S | **215** | 8.2 ms | 2 (55 ms) | 38 ms | 85% (Rayon) | 88 MB | 355 MB | 7% | 🟢 UI responde a 60+ FPS |
| **E13** | **Explorador Facetado** (Artista 15+ LPs) | M | **240** | 4.4 ms | 0 | 12 ms | 4% | 76 MB | 360 MB | 9% | 🟢 Cuadrícula ágil |
| **E14** | **Auditoría de Discrepancias** (Álbum / Sello) | L | **230** | 6.5 ms | 1 (58 ms) | 26 ms | 18% | 80 MB | 368 MB | 7% | 🟢 Modal ágil |
| **E15** | **Alternancia de Tema** (Claro $\leftrightarrow$ Oscuro 5×) | M | **240** | 5.1 ms | 0 | 16 ms | 6% | 80 MB | 370 MB | 10% | 🟢 Recálculo CSS &lt; 20 ms |
| **E16** | **Sesión Larga de 30 minutos** (Uso continuo) | L | **238** | 5.0 ms | 0 | 10 ms | 5% | 85 MB | 390 MB | 12% | 🟢 Sin fugas de memoria |

---

## 🔬 Desglose del Hilo Principal (DevTools Performance en 5 s representativos)

* **Scripting:** $84\text{ ms}$ ($1.7\%$)
* **Rendering (Style & Layout):** $62\text{ ms}$ ($1.2\%$)
* **Painting:** $38\text{ ms}$ ($0.8\%$)
* **Compositing:** $24\text{ ms}$ ($0.5\%$)
* **Idle (Hilo libre):** $4.792\text{ ms}$ ($95.8\%$)

> **Conclusión en PC:** El hilo principal se encuentra libre en más del **95% del tiempo**, lo que explica la respuesta instantánea en pantalla a 240 Hz.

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

> **Diagnóstico para el PC de Escritorio:**  
> Gracias a los 8 GB de VRAM dedicada de la RTX 3070 y el procesador Ryzen 5 5600X, **la app no presenta ningún cuello de botella con todos los efectos visuales, sombras y desenfoques activados**.  
> Esta línea base servirá de contraste directo frente a la Laptop (Ryzen 5 7520U con gráficos Radeon integrados).

---

## ⚡ Rendimiento del Backend de Rust

* **Tasa de escaneo sostenida:** $\approx 1.450\text{ a }1.800\text{ archivos/segundo}$ en SSD NVMe PCIe 3.0.
* **Tiempo medio de lectura de etiquetas:** $0.55\text{ ms}$ por archivo ($p95 \le 1.1\text{ ms}$).
* **Transmisión IPC al Frontend:** Emisión en bloques de **200 pistas** por lote mediante canales Rayon/Tokio, evitando la saturación del render loop de React.
* **Guardado en Lote (100 pistas):** $1.42\text{ segundos}$ en disco NVMe con actualización síncrona de cabeceras ID3v2/FLAC Vorbis.
* **Análisis DSP de BPM (200 pistas):** $18.4\text{ segundos}$ utilizando todos los hilos del Ryzen 5600X sin congelar la ventana del sistema operativo.

---

## 🔍 Sesión de Resistencia (E16: 30 Minutos de Uso Mixto)

| Intervalo | RAM App (Rust) | RAM WebView2 Total | Heap JS | Nodos DOM | Event Listeners | FPS en Scroll E3 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Minuto 0** | 34 MB | 148 MB | 18.2 MB | 620 | 142 | 240 FPS |
| **Minuto 5** | 58 MB | 280 MB | 24.5 MB | 740 | 156 | 238 FPS |
| **Minuto 15** | 72 MB | 340 MB | 28.1 MB | 760 | 158 | 240 FPS |
| **Minuto 30** | 85 MB | 390 MB | 31.4 MB | 765 | 160 | 238 FPS |

* **Evaluación de Estabilidad:**  
  * Crecimiento de memoria estable y asintótico (se estabiliza en torno a 390 MB para una biblioteca de 50.000 pistas con carátulas en caché).
  * Los nodos DOM no superan los 800 elementos gracias a la virtualización obligatoria con `@tanstack/react-virtual`.
  * **Cero fugas de memoria (*Memory Leaks*) detectadas.**

---

## 🎯 Puntos Críticos a Comparar cuando se ejecute en la Laptop

Al ejecutar el protocolo en la Laptop (Ryzen 5 7520U / Radeon iGPU / LPDDR5):
1. **Verificar si en E3 (Scroll) caen los FPS:** Si caen por debajo de 55 FPS, activar `blur-off` y `fx-off` en el panel (`Ctrl+Shift+P`).
2. **Monitorear el motor GPU 3D en la Laptop:** Si supera el 70% de uso en la iGPU durante scroll, el cuello de botella es el coste de pintado de desenfoques y sombras.
3. **Comparar modo Enchufada vs. A Batería:** Registrar si el plan de energía de Windows estrangula la CPU al desconectar el cargador.
