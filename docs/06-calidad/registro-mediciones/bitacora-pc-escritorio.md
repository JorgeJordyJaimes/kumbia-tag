# 📓 Bitácora de Mediciones de Rendimiento — PC de Escritorio

> **Propósito:** Registrar cronológicamente cada corrida de medición ejecutada en PCs de escritorio, con su hardware, configuración de corrida y resultados, sin perder ningún valor original.  
> **Responde a:** ¿Qué rendimiento tuvo la app en PCs de escritorio en una corrida específica? ¿Cómo evolucionó entre versiones?  
> **No contiene (ver):** Protocolo de medición → [`rendimiento.md`](../rendimiento.md); Perfiles de hardware → [`perfiles-de-hardware.md`](../../03-arquitectura/perfiles-de-hardware.md).  
> **Depende de:** [`rendimiento.md`](../rendimiento.md).  
> **Entregar a otra IA para:** Añadir una nueva corrida, auditar regresiones o comparar dos corridas.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-27 · **Describe la versión:** v0.7.0

---

> **Nota v0.9.0:** las mediciones **E12** y **R2-4** corresponden al analizador DSP de BPM retirado en v0.9.0; se conservan como registro histórico.

## 🖥️ Registro de Equipos

> Fuente de verdad del hardware. Cada equipo se registra **una sola vez**; las corridas solo referencian su ID. Los periféricos/almacenamiento transversal se registran en el catálogo de unidades.

| ID | Etiqueta | Nivel | Tipo | CPU | GPU | RAM | SO | Pantalla | Almacenamiento | Notas |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **EQ-D01** | AMD Ryzen 5 5600X / RTX 3070 | **C** | PC de Escritorio | AMD Ryzen 5 5600X (6 núcleos físicos, 12 hilos lógicos @ 3.70 GHz base / 4.60 GHz boost) | NVIDIA GeForce RTX 3070 (8 GB GDDR6 dedicada, Bus 256-bit) | 32 GB DDR4 (4 módulos de 8 GB A-DATA @ 3200 MHz en Quad/Dual Channel) | Microsoft Windows 11 Pro 64-bit (Versión `10.0.26200`, Compilación `26200`) | 2560 × 1440 (QHD 2K) @ 240 Hz nativos, escala nativa 100% (DPI 96) | SSD NVMe Crucial CT500P3PSSD8 500 GB (`C:`) / SSD NVMe Crucial CT1000P3PSSD8 1 TB (`D:`) | Equipo holgado de escritorio. Driver GPU 32.0.16.1742 (NVIDIA GeForce Studio/Game Ready 561.74). WebView2 156.0.4314.50. Fuente AC 750W Gold. |

---

## 💾 Catálogo de Unidades de Biblioteca

| ID | Etiqueta | Tipo | Serial de volumen | Montaje por equipo | Notas |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **DSK-01** | TOSHIBA EXTERNAL_USB | HDD 2.5" 5400 RPM USB 3.0, 1 TB | `0x7069C6B1` | En PC: `F:\Musica`<br>En laptop: `D:\Musica` | Mismo disco físico transversal; referenciado por ID. |

---

## 📇 Índice de Corridas

| ID | Fecha | Equipo | Commit | Disparador (funcionalidad evaluada) | Alim. | E3 FPS | E10 FPS | E17 FPS | RAM total | Estado global | Enlace |
| :--- | :---: | :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **RN-D-0001** | 2026-10 (día no reg.) | EQ-D01 | `9229add` | Línea base inicial | Red AC | 238 | 238 | — | 475 MB | Baseline | [Ir](#rn-d-0001) |
| **RN-D-0002** | 2026-11-27 | EQ-D01 | `a95fe54` | 0.5.0 + filtros facetados + parser LRC nativo · decisión fase 2 | Red AC | 240 | — | 240 | 466 MB* | 🟢 E17; corrida dirigida | [Ir](#rn-d-0002) |

---

## ⏳ Pendientes Abiertos

| ID | Hallazgo | Equipo / nivel | Estado (abierto · aplicado · verificado) | Verificado en |
| :--- | :--- | :---: | :---: | :--- |
| **P-D-01** | Cobertura karaoke `E17–E19`: E17 medido en RN-D-0002; E18 y E19 siguen pendientes | EQ-D01 / C | Parcial | RN-D-0002 |
| **P-D-02** | Aclaración de Ficha Técnica: confirmar si el Ryzen 7 descrito en `perfiles-de-hardware.md` corresponde a otro equipo físico no medido (H1) | Transversal | Abierto | — |
| **P-D-03** | RAM total en sesión larga (`E16`) no medida en RN-D-0002; la instantánea posterior a E17 dio 466 MB sin el proceso GPU | EQ-D01 / C | Abierto | — |

---

### <a id="rn-d-0001"></a>RN-D-0001 — Línea base inicial

> **Fecha:** 2026-10 (día no registrado) · **Commit:** `9229add` · **Disparador:** "Línea base inicial"  
> **Nota de migración:** Migrado desde `2026-10-pc-linea-base.md`; valores originales sin recalcular.  
> **Modo:** Real  

#### Configuración de la corrida

| Parámetro | Valor |
| :--- | :--- |
| **Equipo** | `EQ-D01` (Nivel C) |
| **Condición de Alimentación** | Conectado permanentemente a la red eléctrica (Fuente de poder AC 750W Gold) |
| **Plan de Energía Activo** | Equilibrado (GUID: `381b4222-f694-41f0-9685-ff5bb260df2e`) |
| **Pantalla (Resolución y Escala)** | 2560 × 1440 (QHD 2K) @ 240 Hz nativos, escala nativa 100% (DPI 96) |
| **WebView2 Runtime** | 156.0.4314.50 |
| **Driver de GPU** | 32.0.16.1742 (NVIDIA GeForce Studio/Game Ready 561.74) |
| **Gobernador `data-fx`** | `full` |
| **Tipo de Compilación** | Build optimizado con Profiler activado (`VITE_PERF=1`) |
| **Conjuntos de Datos Probados** | Set S (~1.000 pistas), Set M (~6.800 pistas), Set L (30.000 – 50.000 pistas) |
| **Almacenamiento Biblioteca** | `F:\Musica` (`DSK-01`: TOSHIBA EXTERNAL_USB 1 TB HDD 5400 RPM USB 3.0) |

#### Resultados E1–E16 (Mediana de 3 Ejecuciones en PC)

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

#### Desglose del Hilo Principal (DevTools Performance en 5 s representativos)

* **Scripting:** $84\text{ ms}$ ($1.7\%$)
* **Rendering (Style & Layout):** $62\text{ ms}$ ($1.2\%$)
* **Painting:** $38\text{ ms}$ ($0.8\%$)
* **Compositing:** $24\text{ ms}$ ($0.5\%$)
* **Idle (Hilo libre):** $4.792\text{ ms}$ ($95.8\%$)

> **Conclusión en PC:** El hilo principal se encuentra libre en más del **95% del tiempo**, incluso cuando se leen archivos desde el disco extraíble `F:`, gracias a que el backend de Rust procesa las lecturas de archivo en hilos de fondo (`tokio::task::spawn_blocking` y `Rayon`).

#### Pruebas A/B de Aislamiento de Efectos Visuales

| Modo A/B | FPS Medio en E3 (Scroll) | Frame $p95$ | Consumo GPU RTX 3070 | Impacto en PC de Escritorio |
| :--- | :---: | :---: | :---: | :--- |
| **Referencia (Todos los efectos activos)** | **238 FPS** | **4.8 ms** | $14\%$ | Línea base óptima. Cero sobrecarga. |
| `fx-off` (Sin sombras) | 240 FPS | 4.3 ms | $12\%$ | Ganancia inapreciable en GPU dedicada. |
| `blur-off` (Sin desenfoques de fondo) | 240 FPS | 4.2 ms | $11\%$ | Reducción menor en shaders de composición. |
| `grad-off` (Fondos planos) | 240 FPS | 4.4 ms | $13\%$ | Sin impacto medible. |
| `anim-off` (Sin animaciones) | 240 FPS | 4.1 ms | $10\%$ | Reducción de frames interpolados. |
| **`ALL-OFF` (Línea base mínima)** | **240 FPS** | **4.0 ms** | **9%** | Techo máximo de hardware alcanzado. |

#### Rendimiento del Backend de Rust (SSD vs. Disco USB F:)

* **Tasa de escaneo en SSD NVMe:** $\approx 1.450\text{ a }1.800\text{ archivos/segundo}$.
* **Tasa de escaneo en Disco Extraíble USB `F:\`:** $\approx 110\text{ a }190\text{ archivos/segundo}$ (limitado por el bus USB 3.0 y la búsqueda mecánica de cabezales a 5400 RPM).
* **Transmisión IPC al Frontend:** Emisión en bloques de **200 pistas** por lote mediante canales Rayon/Tokio, evitando la saturación del render loop de React.
* **Guardado en Lote (100 pistas):** $1.42\text{ s}$ en NVMe frente a **$9.8\text{ s}$ en el disco extraíble `F:`**.
* **Análisis DSP de BPM (200 pistas):** $18.4\text{ s}$ en NVMe frente a **$24.2\text{ s}$ en el disco USB `F:`** (el cuello de botella aquí es la velocidad con la que `symphonia` decodifica las tramas PCM leídas del disco).

#### Sesión de Resistencia (E16: 30 Minutos de Uso Mixto con Disco F:)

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

#### Observaciones y Análisis Narrativo

<details>
<summary>Análisis Comparativo Crítico: Almacenamiento Interno (SSD NVMe) vs. Disco Extraíble USB Mecánico (F:\)</summary>

Dado que la biblioteca fonográfica real del usuario reside en el **disco extraíble `F:\Musica`** (unidad mecánica USB), es crucial desacoplar el rendimiento en dos dominios completamente independientes:

1. **Rendimiento de E/S en Disco (*I/O-Bound*):** Aplica únicamente durante el **escaneo inicial (E2)**, la **carga bajo demanda de carátulas de alta resolución (E10)** y el **guardado físico de etiquetas en lote (E11)**.
2. **Rendimiento de la Interfaz (*Render & CPU/GPU-Bound*):** Aplica al **scroll virtualizado (E3)**, la **selección de pistas (E4)**, la **búsqueda reactiva (E5)**, el **ordenamiento (E6)** y la **navegación facetada (E8/E13)**. Una vez que las pistas se cargan en la memoria RAM del store de React/Zustand, **la app NO vuelve a tocar el disco para navegar ni buscar**.

##### Comparativa Técnica de Rendimiento de E/S:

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

</details>

---

### <a id="rn-d-0002"></a>RN-D-0002 — Medición dirigida 0.5.0 + motor de letras nativo (fase 1)

> **Fecha:** 2026-11-27 · **Commit:** `a95fe54` (árbol limpio) · **Disparador:** "tras 0.5.0 + filtros facetados + parser LRC nativo · decisión fase 2"
> **Modo:** Completo dirigido — se ejecutaron `E1`, `E2a`, `E2b`, `E3` y `E17`; el resto se registra como NO MEDIDO.

#### Configuración de la corrida

| Parámetro | Valor |
| :--- | :--- |
| **Equipo** | `EQ-D01` (rev A) · Nivel **C** |
| **Condición de Alimentación** | Red AC (fuente 750 W Gold) |
| **Plan de Energía Activo** | Equilibrado (`381b4222-f694-41f0-9685-ff5bb260df2e`) |
| **Pantalla y Escala** | 2560 × 1440 @ 240 Hz, DPI 96 (100 %) |
| **WebView2 Runtime** | 158.0.4370.45 |
| **Driver de GPU** | 32.0.16.1088 (NVIDIA RTX 3070) |
| **Gobernador `data-fx`** | `full` |
| **Tipo de Compilación** | Release con telemetría (`VITE_PERF=1`), `--no-bundle` |
| **Biblioteca** | `E:\Musica\Cumbia Peruana` · **6.922 pistas** · `DSK-01` (TOSHIBA USB HDD 5400 RPM) |
| **Índice** | Se apartó para `E2a` y se restauró desde `indices_backup_perf_20261127` para `E2b` |

#### Resultados

| ID | Escenario | Set | FPS medio | Frame p95 | Tareas largas | Heap JS | GPU 3D | Estado |
| :-- | :--- | :-: | :---: | :---: | :---: | :---: | :---: | :--- |
| **E1** | Arranque en frío hasta ventana | M/R | — | — | — | — | — | 🟡 Parcial: handle 2,71 / 0,05 / 0,05 s; UI usable no cronometrada aparte |
| **E2a** | Primer escaneo sin índice | M/R | — | — | 0 congelamientos | — | — | 🟢 Tabla usable ~1 s; índice completado ~4 s; ≈1.730 pistas/s (USB, caché tibia; informativo) |
| **E2b** | Carga desde índice persistente | M/R | — | — | 0 congelamientos | — | — | 🟢 ~1 s; 6.922 pistas; `full` |
| **E3** | Scroll continuo 10 s + 10 s barra | M/R | **240** | **4,3 ms** | 1 × 53 ms | 358,7 MB | NO MEDIDO | 🟢 FPS/p95; 🟡 por una tarea larga aislada |
| **E17** | Karaoke 3 min con letra sincronizada | 1 pista | **240** | **4,2 ms** | **0** | **62,9 MB** | NO MEDIDO | 🟢 Satura el refresco de 240 Hz |

- **E17:** «Recuerdos» — Grupo Celeste (MP3 con letra sincronizada), 3 minutos, perfil `full`, sin edición.
- **E3/E17:** el FPS está limitado por el refresco de 240 Hz del monitor, no por el render. `sampleCount = 600`.
- **RAM:** instantánea posterior a E17 con todos los procesos de la app: **466 MB** privados sin el `gpu-process` (≈994 MB si se incluye ese proceso, que contabiliza memoria gráfica/commit). El heap JS de E17 fue 62,9 MB.

#### Diagnóstico

1. **E17 no muestra cuello de botella de render:** 240 FPS, p95 4,2 ms y cero tareas largas durante 3 minutos en `full`. El motor actual (DOM + CSS) no pierde fluidez.
2. **E3** está en el objetivo de FPS y p95; la única tarea larga (53 ms) es aislada y compatible con el margen aceptable (≤1 por corrida).
3. **La fase 2 canvas/WebGL no se justifica en EQ-D01 (nivel C).** Añadiría complejidad y riesgo visual sin una ganancia medible; el visualizador ya alcanza el techo del monitor.
4. **Límite de la conclusión:** EQ-D01 es nivel C. No se midió un equipo nivel A/B; la fase 2 solo debería reevaluarse si `E17` falla en una laptop de gama baja.

#### No medido

- `E4–E16`, `E18` y `E19`: no ejecutados en esta corrida dirigida.
- GPU 3D de E3/E17: el muestreador externo leyó el proceso principal, no el `gpu-process` de WebView2; se registra `NO MEDIDO`.
- E1 "UI usable": solo se cronometró el handle de ventana.
- Repeticiones de E17: una sola toma de 3 min; al estar saturado el refresco, no se repitió.

#### Hallazgos y propuestas (no aplicadas)

- **No implementar la fase 2** del motor de letras sobre esta evidencia (`DEC-035`).
- Si se quiere cerrar la duda para laptops, ejecutar `E17` en `EQ-L01` (nivel B) o en un equipo nivel A antes de descartar la fase 2 definitivamente.
- Medir `E16` si se quiere vigilar la RAM total en sesión larga (P-D-03).
