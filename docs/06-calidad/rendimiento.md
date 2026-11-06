# Protocolo Maestro de Medición y Optimización de Rendimiento: KumbiaTag

> **Propósito:** Definir los escenarios de benchmarking, los umbrales de rendimiento cuantitativos por nivel de hardware, el protocolo de telemetría y el árbol de activación para KumbiaTag.  
> **Responde a:** ¿Cómo y cuándo se mide el rendimiento? ¿Cuáles son los escenarios estandarizados E1–E19? ¿Qué umbrales de FPS, latencia y memoria aplican a cada nivel de hardware?  
> **Fuente principal de:** Protocolo de rendimiento, escenarios estandarizados de medición (`E1` a `E19`), metodología de aislamiento de cuellos de botella y umbrales de aceptación por nivel de hardware.  
> **No contiene (ver):** Evidencias inmutables de medición → [`docs/06-calidad/registro-mediciones/`](./registro-mediciones/); Perfiles de hardware y heurística del instalador → [`docs/03-arquitectura/perfiles-de-hardware.md`](../03-arquitectura/perfiles-de-hardware.md).  
> **Depende de:** [`docs/02-requisitos/requisitos.md`](../02-requisitos/requisitos.md), [`docs/03-arquitectura/perfiles-de-hardware.md`](../03-arquitectura/perfiles-de-hardware.md).  
> **Entregar a otra IA para:** Replicar mediciones de rendimiento, auditar regresiones o diagnosticar cuellos de botella en CPU/GPU siguiendo el protocolo oficial.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-06 · **Describe la versión:** v0.3.0  

---

## 0. 🚦 Fase 0 — Activación y bifurcación obligatoria (Laptop vs. PC de escritorio)

**Regla de activación:** Este protocolo se ejecuta **solo cuando el usuario lo ordena de forma explícita**. No se ejecuta al terminar una tarea, tras un cambio, ni por iniciativa del agente. Si no hay orden explícita, el agente no lee el resto del documento.

Al recibir la orden, el agente debe:
1. Leer este documento completo.
2. Detenerse y preguntar una sola cosa: **"¿La medición se ejecutará en una laptop o en un PC de escritorio?"**
3. No empezar nada hasta recibir respuesta. No asumir por el hardware actual, no inferir por la sesión, no saltar la pregunta.
4. Según la respuesta, seguir la rama correspondiente:

| Respuesta | Bitácora destino | Protocolo de energía | Perfil data-fx esperado |
| :--- | :--- | :--- | :--- |
| **Laptop** | [`bitacora-laptops.md`](./registro-mediciones/bitacora-laptops.md) | Doble: enchufada y a batería (obligatorio) | `auto` → `reduced` (o `min` en Nivel A) |
| **PC de escritorio** | [`bitacora-pc-escritorio.md`](./registro-mediciones/bitacora-pc-escritorio.md) | Única: siempre enchufado | `full` |

5. Registrar en la corrida la respuesta del usuario y el equipo concreto (ID del registro de equipos de la bitácora).
6. Solo entonces iniciar la Fase 1 (ejecución).

*Por qué es obligatorio:* mezclar escenarios de energía, ignorar el `data-fx` vigente o aplicar umbrales de PC a una laptop invalida la comparabilidad de la bitácora. La pregunta es la única barrera que impide ese error.

---

## 1. 🎯 Objetivos y umbrales cuantitativos por nivel

KumbiaTag divide su rendimiento en dos dominios independientes (render/GPU y E/S) y lo evalúa por nivel de hardware. Los umbrales no son únicos: una laptop Nivel A no se juzga con la vara de un PC Nivel C.

| Dominio | Métrica | Nivel A (piso objetivo) | Nivel B (laptop estándar) | Nivel C (equipo holgado) |
| :--- | :--- | :---: | :---: | :---: |
| **Render / GPU** | FPS mínimos en scroll de 50.000 pistas (E3) | $\ge 30\text{ FPS}$ | $\ge 45\text{ FPS}$ | $\ge 58\text{ FPS}$ |
| **Render / GPU** | FPS objetivo en scroll de 50.000 pistas (E3) | $\ge 45\text{ FPS}$ | $\ge 58\text{ FPS}$ | $\ge 60\text{ FPS}$ |
| **Render / GPU** | Frame p95 aceptable en E3 | $\le 33\text{ ms}$ | $\le 22\text{ ms}$ | $\le 18\text{ ms}$ |
| **Render / GPU** | Frame p95 objetivo en E3 | $\le 22\text{ ms}$ | $\le 18\text{ ms}$ | $\le 17\text{ ms}$ |
| **Render / GPU** | FPS mínimos en karaoke (E17, E18) | $\ge 30\text{ FPS}$ | $\ge 50\text{ FPS}$ | $\ge 58\text{ FPS}$ |
| **Latencia** | Respuesta a tecleo en búsqueda global (E5) | $< 40\text{ ms}$ | $< 30\text{ ms}$ | $< 30\text{ ms}$ |
| **Latencia** | Respuesta a tecleo óptima (E5) | $< 30\text{ ms}$ | $< 16\text{ ms}$ | $< 16\text{ ms}$ |
| **Memoria** | RAM total (Rust + WebView2) en biblioteca de 30.000 pistas | $< 450\text{ MB}$ | $< 650\text{ MB}$ | $< 800\text{ MB}$ |
| **Memoria** | RAM total objetivo | $< 300\text{ MB}$ | $< 450\text{ MB}$ | $< 650\text{ MB}$ |
| **Memoria** | Fugas en sesión de 30 min (E16) | 0 leaks | 0 leaks | 0 leaks |
| **E/S** | Escaneo en SSD local | $> 800\text{ pistas/s}$ | $> 1.000\text{ pistas/s}$ | $> 1.000\text{ pistas/s}$ |
| **E/S** | Escaneo en SSD óptimo | $> 1.500\text{ pistas/s}$ | $> 2.500\text{ pistas/s}$ | $> 2.500\text{ pistas/s}$ |
| **E/S** | Escaneo en disco USB mecánico (5400 RPM) | $> 60\text{ pistas/s}$ | $> 90\text{ pistas/s}$ | $> 90\text{ pistas/s}$ |
| **E/S** | Congelamiento de UI durante lectura masiva | $0\text{ ms}$ | $0\text{ ms}$ | $0\text{ ms}$ |
| **Estabilidad** | Tareas largas (>50 ms) en escenarios de UI (E3, E4, E5, E10, E17) | $\le 2$ | $\le 1$ | 0 |

**Regla de evaluación:** un escenario falla si no alcanza el mínimo de su nivel. Un escenario aprueba con observación si alcanza el mínimo pero no el objetivo. Un escenario aprueba si alcanza el objetivo.

---

## 2. 🖥️ Niveles de hardware y equipos de referencia

Los niveles clasifican el hardware objetivo de optimización, no el hardware de desarrollo. Los equipos concretos medidos viven en el registro de equipos de cada bitácora (ver §7).

| Nivel | Definición | Hardware objetivo | Equipo medido actual |
| :---: | :--- | :--- | :--- |
| **A** | **Piso objetivo de la aplicación.** El mínimo soportado y aceptable. | RAM 8 GB, iGPU (Intel UHD 620 o superior / AMD Vega 8 o Radeon 610M o superior), CPU 4c/8t de 8.ª gen Intel o Ryzen 2000+ en adelante, Windows 11 compatible (TPM 2.0 + Secure Boot). No se soporta hardware anterior a esta generación. | Ninguno todavía. Se aproxima con el Modo Piso Simulado (§6). |
| **B** | **Laptop estándar moderna.** | RAM 16 GB, iGPU moderna (Radeon 610M, Intel Iris Xe, Vega 8+), CPU 4c/8t Zen 2+ o equivalente. | **EQ-L01** (Lenovo IdeaPad Slim 3 15AMN8, Ryzen 5 7520U, Radeon 610M, 16 GB LPDDR5). |
| **C** | **Equipo holgado (PC de escritorio o laptop para creadores).** | GPU dedicada (GTX/RTX o Radeon RX), RAM 32 GB o más, CPU 6c/12t+. | **EQ-D01** (Ryzen 5 5600X, RTX 3070, 32 GB DDR4). |

**Equipos de referencia de almacenamiento (transversal a todos los niveles):**

| ID | Etiqueta | Tipo | Notas |
| :--- | :--- | :--- | :--- |
| **DSK-01** | TOSHIBA EXTERNAL_USB | Disco extraíble USB 3.0, HDD 2.5" 5400 RPM, 1 TB | Serial de volumen `0x7069C6B1` (identificación Win32). Montado como `D:` en laptop y `F:` en PC. Es el mismo disco físico; se referencia por ID, no por letra. |

*Pendiente estructural:* no existe ningún equipo Nivel A físico. Toda corrida que se pretenda representativa del piso debe declararse como Modo Piso Simulado (§6) o registrar un equipo Nivel A cuando se consiga. Ver §10.

---

## 3. 🧪 Escenarios estandarizados de medición (E1–E19)

La nomenclatura `E-NN` reemplaza a la antigua `ESC-NN` (ver §8 para el mapeo). Los escenarios `E17–E19` son nuevos de v0.3.0 (funciones de karaoke).

| ID | Escenario | Set / Origen | Qué se mide | Aplica a |
| :--- | :--- | :--- | :--- | :---: |
| **E1** | Arranque en frío hasta UI usable | S | Tiempo total, FPS, tareas largas | A/B/C |
| **E2** | Carga/escaneo de biblioteca desde disco | M (USB D: / F:) | FPS, latencia, tasa de escaneo | A/B/C |
| **E3** | Scroll continuo en tabla (10 s rueda + barra) | L (50.000 pistas, en RAM) | FPS medio, p95, GPU%, tareas largas | A/B/C |
| **E4** | Selección masiva (Ctrl+A / Shift 500 filas) | L (en RAM) | FPS, latencia de input | A/B/C |
| **E5** | Búsqueda reactiva (filtrado global en vivo) | L (en RAM) | Latencia de tecleo p95, FPS | A/B/C |
| **E6** | Ordenamiento de columnas (BPM / Título) | L (en RAM) | FPS, latencia | A/B/C |
| **E7** | Colapso / expansión de carpetas (Maestro) | M (en RAM) | FPS | A/B/C |
| **E8** | Cambio de pestaña (Editor ↔ Player ↔ Explorer) | M (en RAM) | FPS, tareas largas | A/B/C |
| **E9** | Reproducción en Editor (consola con espectro) | S (desde USB) | FPS, CPU% | A/B/C |
| **E10** | Reproductor Inmersivo (carátula HD + halos) | S (desde USB) | FPS, GPU%, p95 | A/B/C |
| **E11** | Inspector: guardado en lote (100 pistas) | M (escritura USB) | Tiempo total, FPS, tareas largas | A/B/C |
| **E12** | Análisis DSP de BPM (200 pistas en background) | S (desde USB) | Tiempo, CPU%, FPS concurrente | A/B/C |
| **E13** | Explorador Facetado (Artista 15+ LPs) | M (en RAM) | FPS | A/B/C |
| **E14** | Auditoría de Discrepancias (Álbum / Sello) | L (en RAM) | FPS, tareas largas | A/B/C |
| **E15** | Alternancia de Tema (Claro ↔ Oscuro 5×) | M (en RAM) | FPS, latencia | A/B/C |
| **E16** | Sesión larga de 30 min (uso mixto) | L (mixto USB) | RAM, heap JS, nodos DOM, listeners, FPS, fugas | A/B/C |
| **E17** | Karaoke: reproducción de letras sincronizadas | S (con .lrc completo) | FPS, GPU%, p95, frames perdidos al cambiar de verso, latencia de seek por clic | A/B/C |
| **E18** | Karaoke: edición de timestamps en vivo (tap-to-sync, micro-ajustes ±50/±200 ms, fijar al compás) | S | FPS durante edición, latencia del botón Play/Pausa, latencia de seek, frames perdidos al marcar | A/B/C |
| **E19** | Karaoke: búsqueda y descarga LRCLIB | S | Tiempo de búsqueda, tiempo de parseo y aplicación, impacto en FPS | A/B/C |

**Condiciones comunes de corrida (obligatorias):**
- Build de release con `VITE_PERF=1` activo (panel de telemetría `Ctrl+Shift+P` disponible).
- Mediana de 3 repeticiones por escenario.
- La misma versión de WebView2 y driver de GPU en las 3 repeticiones.
- La misma escala de Windows y resolución que el uso real del equipo (no se normaliza a 100%).
- En laptops: cada escenario se mide dos veces (enchufada y a batería) salvo indicación contraria.

---

## 4. 🔬 Instrumentación y panel Profiler A/B

En builds con `VITE_PERF=1` (o modo DEV), el panel de telemetría se abre con **`Ctrl+Shift+P`**:
- Monitor de FPS y Jitter (frame a frame).
- Tarjeta Set R (biblioteca real: nº de pistas, carpetas activas, carátulas en caché, peso).
- Exportación de reporte JSON (métricas de hardware, memoria, FPS, estadísticas de biblioteca).

**Banderas de aislamiento de efectos:** Actúan en caliente sobre CSS y permiten identificar la causa de un tirón:

| Bandera (nombre canónico) | Alias en bitácoras | Qué apaga |
| :--- | :--- | :--- |
| `perf-no-blur` | `blur-off` | `backdrop-filter: blur(...)` y halos difusos pre-renderizados |
| `perf-no-shadow` | `fx-off` | `box-shadow` y `text-shadow` |
| `perf-no-grad` | `grad-off` | Degradados de fondo (los reemplaza por planos) |
| `perf-no-anim` | `anim-off` | Transiciones y animaciones CSS continuas |
| `perf-no-hover` | `hover-off` | Pseudo-clase `:hover` en filas y celdas |
| `ALL-OFF` | `ALL-OFF` | Todas las banderas anteriores a la vez (línea base mínima) |

**Regla de uso:** las banderas son para aislar la causa de un tirón, no para medir el rendimiento real. La corrida se juzga contra el estado real del `data-fx` configurado por el usuario, no contra `ALL-OFF`. Cuando se mida `ALL-OFF` para diagnóstico, se anota explícitamente en la corrida.

**Registro de evidencias:** cada corrida se vuelca al JSON exportado y se migra a [`docs/06-calidad/registro-mediciones/datos-crudos/`](./registro-mediciones/datos-crudos/) (carpeta con `.gitkeep`).

---

## 5. 📋 Protocolo de ejecución

### 5.1. Rama Laptop
1. Confirmar equipo concreto en el registro de equipos de [`bitacora-laptops.md`](./registro-mediciones/bitacora-laptops.md) (ID, nivel, hardware).
2. Ejecutar la matriz E1–E19 dos veces: enchufada (con cargador) y a batería (sin cargador, batería $\ge 70\%$ al inicio). Anotar plan de energía activo, driver, build del SO, WebView2, escala de Windows y `data-fx` vigente.
3. Anotar si el disco USB está conectado y qué letra tiene (`D:` para `DSK-01` en laptop).
4. Registrar el `data-fx` efectivo (no el forzado). Si se fuerza `min` para diagnóstico, anotarlo.
5. Volcar el JSON exportado a `datos-crudos/` con nombre `RN-XX-NNNN-laptop-YYYY-MM-DD.json`.

### 5.2. Rama PC de escritorio
1. Confirmar equipo concreto en el registro de equipos de [`bitacora-pc-escritorio.md`](./registro-mediciones/bitacora-pc-escritorio.md).
2. Ejecutar la matriz E1–E19 una sola vez (siempre enchufado). Anotar driver, SO, WebView2, resolución, escala y `data-fx` efectivo.
3. Anotar la letra del disco `DSK-01` en el PC (`F:`).
4. Volcar el JSON exportado a `datos-crudos/` con nombre `RN-XX-NNNN-pc-YYYY-MM-DD.json`.

### 5.3. Cierre de la corrida (ambas ramas)
1. Comparar los resultados contra los umbrales del nivel del equipo (§1).
2. Asignar veredicto:
   - ✅ **Aprobada:** todos los escenarios alcanzan el objetivo.
   - ⚠️ **Aprobada con observaciones:** todos alcanzan el mínimo, alguno no el objetivo.
   - ❌ **Rechazada:** algún escenario no alcanza el mínimo $\rightarrow$ requiere optimización.
3. Añadir la entrada a la bitácora usando la plantilla de §7.
4. Actualizar la tabla índice de corridas de la bitácora (ordenada de más antigua a más reciente).
5. Actualizar los pendientes abiertos de la bitácora (tareas de optimización derivadas o hallazgos abiertos).
6. Si la corrida es Nivel A (real o simulada), anotarlo explícitamente en el título y en la tabla índice.

---

## 6. 🌡️ Modo Piso Simulado (Nivel A)

Como no existe hardware Nivel A físico (8 GB / iGPU antigua), el piso se aproxima con una corrida simulada. Su veredicto no reemplaza al hardware real; sirve como cota inferior y como disparador de optimización.

**Procedimiento:**
1. Equipo base: preferentemente una laptop Nivel B (`EQ-L01`) o cualquier equipo que tenga WebView2 actualizable.
2. Forzar perfil de efectos mínimo: Configuración $\rightarrow$ Modo Laptop con `data-fx="min"` verificado en el panel de telemetría.
3. En DevTools (`F12`) $\rightarrow$ panel Performance $\rightarrow$ CPU throttling 4× (simula CPU 4c/8t de gama baja).
4. En DevTools $\rightarrow$ panel Network $\rightarrow$ sin throttling (la app es local; no aplica).
5. Forzar escala de Windows al 125% y resolución 1920×1080 aunque el equipo base sea de mayor resolución (peor caso de iGPU).
6. Ejecutar E1–E19 con la misma matriz de 3 repeticiones y el JSON exportado.
7. Etiquetar la corrida como `[PISO SIMULADO]` y añadir la nota: *«Modo Piso Simulado — no equivale a hardware real; cota inferior.»* en la bitácora de laptops.

**Criterio de aceptación del piso simulado:**
- E3 (scroll) $\ge 30\text{ FPS}$ con `data-fx="min"` + CPU throttle 4× $\rightarrow$ se estima viable en hardware real de 8 GB.
- E17 (karaoke) $\ge 30\text{ FPS}$ en las mismas condiciones $\rightarrow$ idem.
- RAM total $< 450\text{ MB}$ $\rightarrow$ idem.

Si no cumple, el escenario correspondiente se marca como pendiente de optimización y se abre una tarea en la bitácora.

*Limitación documentada:* el throttling 4× no simula una iGPU antigua con exactitud (la GPU no se throttlea con la misma granularidad). Los resultados del piso simulado son indicativos, no concluyentes. Cuando se consiga hardware Nivel A real, se reemplaza el piso simulado por una corrida física y se anota en pendientes abiertos.

---

## 7. 📊 Plantillas de bitácora

Las dos bitácoras viven en `docs/06-calidad/registro-mediciones/`. Comparten estructura; solo cambia el encabezado, el registro de equipos y el protocolo de energía.

### 7.1. Encabezado estándar (común, adaptar el corchete)

```markdown
# Bitácora de Mediciones de Rendimiento — [Laptops | PC de Escritorio]

> **Propósito:** Registrar cronológicamente cada corrida de medición ejecutada en [laptops | PCs de escritorio], con su hardware, configuración de corrida y resultados, sin perder ningún valor original.  
> **Responde a:** ¿Qué rendimiento tuvo la app en [laptops | PCs de escritorio] en una corrida específica? ¿Cómo evolucionó entre versiones?  
> **No contiene (ver):** Protocolo de medición → [rendimiento.md](../rendimiento.md); Perfiles de hardware → [03-arquitectura/perfiles-de-hardware.md](../../03-arquitectura/perfiles-de-hardware.md).  
> **Depende de:** [rendimiento.md](../rendimiento.md).  
> **Entregar a otra IA para:** Añadir una nueva corrida, auditar regresiones o comparar dos corridas.  
> **Estado:** VIGENTE · **Última revisión:** YYYY-MM-DD · **Describe la versión:** vX.Y.Z / commit <hash>  
```

### 7.2. Registro de equipos (tabla, una vez por equipo)

```markdown
## 🖥️ Registro de Equipos

> Fuente de verdad del hardware. Cada equipo se registra **una sola vez**; las corridas solo referencian su ID. Los periféricos/almacenamiento transversal (ej. `DSK-01`) se registran en la sección de equipos de la laptop o del PC, y se referencian por ID desde ambos.

| ID | Etiqueta | Nivel | Tipo | CPU | GPU | RAM | SO | Pantalla | Almacenamiento | Notas |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **EQ-L01** | Lenovo IdeaPad Slim 3 15AMN8 | **B** | Laptop | AMD Ryzen 5 7520U (4c/8t, Zen 2, 15 W) | AMD Radeon 610M (iGPU RDNA 2, 2 CU) | 16 GB LPDDR5-5500 | Windows 11 Pro 64-bit `26300` | 1920×1080 @ 60 Hz, 125% (120 DPI) | SSD NVMe SK Hynix `HFS512GEJ4X112N` 512 GB (`C:`) | Equipo principal de laptop. Driver GPU 32.0.11039.13000. WebView2 155.0.4283.62. |
| **DSK-01** | TOSHIBA EXTERNAL_USB | — | Disco extraíble | — | — | — | — | — | HDD 2.5" 5400 RPM USB 3.0, 1 TB | Serial de volumen `0x7069C6B1`. En laptop: `D:\Musica`. En PC: `F:\Musica`. **Mismo disco físico.** |
```

### 7.3. Tabla índice de corridas (ordenada de más antigua a más reciente)

```markdown
## 📇 Índice de Corridas

| ID | Fecha | Commit | Disparador | Equipo | Veredicto | Enlace |
| :--- | :---: | :---: | :--- | :---: | :---: | :--- |
| **RN-L-0001** | 2026-10 (día no registrado) | `bdc7c1a` | Línea base inicial (antes de optimizar) | EQ-L01 | Baseline | [Ir](#rn-l-0001) |
| **RN-L-0002** | 2026-10 (día no registrado) | `4ac34d4` | Fases A, B y C + Ronda 2 (Set R) | EQ-L01 | ✅ Aprobada | [Ir](#rn-l-0002) |
```

### 7.4. Pendientes abiertos

```markdown
## ⏳ Pendientes Abiertos

- [ ] **Equipo Nivel A (8 GB) físico:** aún no existe. Cubrir con Modo Piso Simulado (§6) o registrar equipo Nivel A cuando se adquiera.
- [ ] **Cobertura karaoke `E17–E19`:** primera corrida pendiente con la nueva matriz de escenarios.
- [ ] **Limitación de Rayon en escáner USB (`library_scanner.rs`):** la recomendación de acotar a 2 hilos de lectura no figura en la corrida post-optimización (`RN-L-0002`). Verificar código y registrar estado.
- [ ] Otros pendientes derivados de cada corrida.
```

### 7.5. Entrada de corrida (una por corrida)

```markdown
---

### RN-XX-NNNN — [Título corto]

> **Fecha:** YYYY-MM-DD · **Commit:** `abc1234` · **Disparador:** "…"  
> **Nota de migración (si aplica):** `Migrado desde <archivo original>; valores originales sin recalcular.`  
> **Modo:** [Real | Piso Simulado]  

#### Configuración de la corrida

| Parámetro | Valor |
| :--- | :--- |
| Equipo | EQ-L01 (Nivel B) |
| Alimentación | Enchufada / A batería |
| Plan de energía | Equilibrado (`381b4222-…`) |
| Escala Windows | 125% (120 DPI) |
| Resolución | 1920×1080 @ 60 Hz |
| WebView2 | 155.0.4283.62 |
| Driver GPU | 32.0.11039.13000 |
| Gobernador `data-fx` | `full` / `reduced` / `min` |
| Build | `VITE_PERF=1` |
| Set de datos | S / M / L |
| Almacenamiento biblioteca | `D:\Musica` (DSK-01) |

#### Resultados E1–E16
[Tabla completa con las columnas que traiga el original. No perder ninguna columna. Puedes reordenar al formato estándar si ninguna se pierde.]

#### Resultados E17–E19 (Karaoke)
[Tabla específica de karaoke]

#### Pruebas A/B (scroll y reproductor)
[Tabla A/B con banderas `perf-no-*`]

#### Hilo principal (DevTools Performance, 5 s)
[Tabla de Scripting / Rendering / Painting / Compositing / Idle]

#### Sesión E16 (30 min)
[Tabla min 0/5/15/30 con RAM, heap, nodos, listeners, FPS]

#### Observaciones
[Análisis, hallazgos, veredicto. Si hay narrativa larga, envolver en <details><summary>…</summary> … </details>]
```

---

## 8. 🗺️ Mapeo de escenarios antiguos (ESC-NN → E-NN)

La nomenclatura `ESC-01..06` del protocolo antiguo se unifica en `E1–E19`. No se pierde ningún escenario.

| Antiguo | Nuevo | Notas |
| :--- | :---: | :--- |
| **ESC-01** — Carga Inicial y Escaneo en Frío ($\ge 15.000$ pistas) | **E1 + E2** | E1 mide arranque hasta UI usable; E2 mide el escaneo de biblioteca propiamente dicho. |
| **ESC-02** — Desplazamiento Vertical Rápido (FPS mín/medios/1% low) | **E3** | Se conserva la medición de FPS mín, medio y p95 (el 1% low se reemplaza por p95, más estable con 3 repeticiones). |
| **ESC-03** — Búsqueda Global con Filtrado Dinámico | **E5** | Se añade umbral de latencia de tecleo por nivel. |
| **ESC-04** — Selección Masiva e Inversión | **E4** | Idéntico. |
| **ESC-05** — Reproducción con Ecualizador 20 bandas + FFT | **E9 + E10** | E9 cubre la reproducción en editor con espectro; E10 cubre el reproductor inmersivo. |
| **ESC-06** — Escritura Masiva de Etiquetas (500 archivos) | **E11** | E11 conserva el guardado en lote de 100 pistas del protocolo original (reducido a 100 por medibilidad). Si se quiere medir 500, se anota como variante E11b. |
| *(sin equivalente)* | **E6** | Ordenamiento de columnas (nuevo). |
| *(sin equivalente)* | **E7** | Colapso/expansión de carpetas (nuevo). |
| *(sin equivalente)* | **E8** | Cambio de pestaña (nuevo). |
| *(sin equivalente)* | **E12** | Análisis DSP de BPM (nuevo). |
| *(sin equivalente)* | **E13** | Explorador Facetado (nuevo). |
| *(sin equivalente)* | **E14** | Auditoría de Discrepancias (nuevo). |
| *(sin equivalente)* | **E15** | Alternancia de tema (nuevo). |
| *(sin equivalente)* | **E16** | Sesión larga de 30 min (nuevo). |
| *(sin equivalente)* | **E17–E19** | Karaoke (nuevo en v0.3.0). |

*Regla de compatibilidad:* las bitácoras migradas conservan las etiquetas `E1–E16` tal como las usaron los archivos originales. Las corridas nuevas usan `E1–E19`. La tabla índice de corridas no necesita reescribir las viejas; solo añade las nuevas.

---

## 9. ✅ Criterios de aceptación

Una corrida se considera **aprobada** si y solo si:
1. Todos los escenarios E1–E19 alcanzan el objetivo de su nivel (§1).
2. La RAM total en E16 se mantiene por debajo del umbral de memoria de su nivel, y no hay fugas.
3. Las tareas largas en escenarios de UI no superan el máximo de su nivel.
4. La corrida se registró completa en la bitácora (configuración + resultados + JSON exportado).
5. La tabla índice de corridas quedó actualizada.

- **Aprobada con observaciones:** todos los escenarios alcanzan el mínimo pero alguno no el objetivo. Se documenta la diferencia y se abre una tarea de optimización en pendientes abiertos de la bitácora.
- **Rechazada:** algún escenario no alcanza el mínimo de su nivel. Se abre una tarea de optimización prioritaria; la corrida se registra igual (no se oculta) y se marca con ❌ en el índice.

---

## 10. 📌 Pendientes abiertos conocidos (heredados de la reorganización)

Estos puntos no se resuelven en este documento; se listan para que el usuario decida y para que las bitácoras los reflejen:

- **H1 — Fichas de equipo contradictorias.** `perfiles-de-hardware.md` describe el PC como Ryzen 7 / 8c-16t y la laptop como Intel Core i5. Las mediciones reales registran Ryzen 5 5600X y Lenovo IdeaPad Slim 3 / Ryzen 5 7520U. Se toma la medición como fuente de verdad (ver §2 y registro de equipos). Si el Ryzen 7 / i5 corresponden a otros equipos, deben registrarse como equipos nuevos cuando se midan.
- **H2 — Heurística del instalador no coincide con el hardware real.** `cores >= 8 y RAM >= 16 GB → FULL` deja fuera al PC (6c/12t) y a la laptop (16 GB / 4c-8t). Además, la heurística no aclara si cores son físicos o lógicos. Reportar; no corregir aquí.
- **H3 — DEC-008 puede estar superada.** El changelog v0.3.0 introduce Configuración con perfiles Modo Laptop / Modo Monitor (con reinicio) y restaura el gobernador visual automático (`auto`), usado en las mediciones post-optimización. Reportar; el usuario decide si la decisión se actualiza.
- **H4 — Posible límite de detección en navegador.** Chromium limita `deviceMemory` a 8 (comportable en consola: `navigator.deviceMemory`), por lo que no distingue una laptop de 8 GB de una de 16 GB. Para el objetivo "mínimo 8 GB" conviene que la RAM real la reporte el backend de Rust. Reportar.
- **H6 — Recomendación sin estado.** La línea base de la laptop recomendó limitar Rayon a 2 hilos de lectura en unidades USB/removibles (`library_scanner.rs`). El post-optimización documenta B1 y C1/C2 pero no menciona esa limitación. Verificar en código y registrar el estado en pendientes abiertos de la bitácora de laptops.
- **H7 — Sin cobertura del piso ni de karaoke.** Ninguna medición existente es de 8 GB y no hay medición de karaoke de v0.3.0. Cubierto por E17–E19 y por el Modo Piso Simulado (§6).

---

## 11. 🔄 Actualizar cuando

- Se agregue un nuevo escenario de benchmarking (y se actualice §3 y §8).
- Se modifiquen los umbrales de FPS, memoria o E/S (§1).
- Se añada un nuevo nivel de hardware o se mida el primer equipo Nivel A real (§2, §6 y bitácora).
- Se modifique el protocolo de activación (§0) o el de energía.
- Se cambie la política de migración de datos de bitácora (§7).
- Se confirme o descarte alguno de los hallazgos H1–H7 (§10).
- Se optimicen los algoritmos de filtrado, virtualización, DSP o karaoke.

---

## Anexo — Resumen de la instalación

Este documento se instala como `docs/06-calidad/rendimiento.md`. Después de la instalación:
1. Las bitácoras viven en `docs/06-calidad/registro-mediciones/bitacora-laptops.md` y `bitacora-pc-escritorio.md`.
2. Los JSON exportados viven en `docs/06-calidad/registro-mediciones/datos-crudos/`.
3. La regla de activación del agente (Fase 0) se copia al archivo de reglas del proyecto (ver §0 y orden 01, paso 3.7).
4. El test no se ejecuta al terminar esta instalación. Solo cuando el usuario lo ordene.
