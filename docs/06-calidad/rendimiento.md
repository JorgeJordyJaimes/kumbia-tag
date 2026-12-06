# Protocolo Maestro de Test de Rendimiento — KumbiaTag

> **Propósito:** Definir, en un solo documento, cómo se mide, se diagnostica y se registra el rendimiento de KumbiaTag en laptops de gama baja, laptops intermedias y PC de escritorio.
> **Responde a:** ¿Cuándo se ejecuta el test? ¿Qué se mide y con qué umbrales? ¿Qué equipos se consideran objetivo? ¿Cómo se registra cada corrida y cómo se detectan regresiones?
> **Fuente principal de:** Reglas de activación, piso de soporte, niveles de equipo, umbrales, catálogo de escenarios `E1–E19`, protocolo por fases, captura de hardware y plantillas de bitácora.
> **No contiene (ver):** Resultados medidos → [registro-mediciones/bitacora-laptops.md](./registro-mediciones/bitacora-laptops.md) y [registro-mediciones/bitacora-pc-escritorio.md](./registro-mediciones/bitacora-pc-escritorio.md); Definición de perfiles `FULL/REDUCED/MIN` → [03-arquitectura/perfiles-de-hardware.md](../03-arquitectura/perfiles-de-hardware.md); Pruebas funcionales → [pruebas.md](./pruebas.md).
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md), [05-entorno-y-operacion/instalacion-y-entorno.md](../05-entorno-y-operacion/instalacion-y-entorno.md).
> **Entregar a otra IA para:** Ejecutar una corrida de medición, replicarla en otro equipo, auditar regresiones o proponer optimizaciones.
> **Estado:** VIGENTE · **Última revisión:** 2026-11-27 · **Describe la versión:** v0.8.0

> **Nota de vigencia:** el protocolo no cambió en v0.3.1; solo se actualizó la versión de referencia. Las mediciones siguen siendo evidencia inmutable en `registro-mediciones/`.

---

## 0. Reglas de oro (obligatorias)

| # | Regla |
| :-: | :--- |
| **R1** | **El test solo se ejecuta cuando el usuario lo ordena de forma explícita** ("ejecuta el test de rendimiento", "corre el test", "mide el rendimiento"). Ningún cambio de código, build, commit o fin de tarea lo dispara. Si crees que convendría medir, sugiérelo en una línea al final de tu respuesta y no lo ejecutes. |
| **R2** | **Pregunta obligatoria.** Tras recibir la orden, tu primera y única acción es preguntar: **"¿Estás en una laptop o en un PC de escritorio?"** Antes de la respuesta solo puedes leer este documento: no compiles, no ejecutes scripts, no leas hardware. Si la respuesta no es clara (tablet, mini PC, "ambas"), repite la pregunta. "Ambas" significa una corrida por equipo, en sesiones separadas. |
| **R3** | La respuesta decide la bitácora: laptop → `bitacora-laptops.md`; PC de escritorio → `bitacora-pc-escritorio.md`. |
| **R4** | Contrasta la respuesta con la detección (presencia de batería). Si hay discrepancia, **sigue la respuesta del usuario** y deja la discrepancia anotada en la corrida. |
| **R5** | **Nunca inventes ni estimes un valor.** Lo no medido se registra como `NO MEDIDO (motivo)`. |
| **R6** | No modifiques código durante el test. Las optimizaciones se **proponen** (Fase 7) y solo se aplican con aprobación del usuario. |
| **R7** | **Nunca escribas etiquetas sobre la fonoteca real durante un test.** Los escenarios de escritura usan copias (E11). |
| **R8** | Al terminar, restaura todo lo que cambiaste (índice, plan de energía, límites de CPU, lastre de RAM). |
| **R9** | Las fechas se toman del sistema (`Get-Date -Format yyyy-MM-dd`), nunca de memoria. |

**Modo de la corrida.** Se deduce de la orden del usuario: "test rápido" → modo **Rápido**; cualquier otra → modo **Completo** (no hagas otra pregunta para decidirlo).

- **Rápido:** `E1, E2b, E3, E10, E12, E17` y una instantánea de RAM al final.
- **Completo:** `E1–E19`. `E16` dura 30 minutos; avisa al usuario del tiempo total aproximado antes de empezar (en laptop se repite el bloque por cada alimentación).

---

## 1. Principio de equilibrio rendimiento / estética

El objetivo no es reducir efectos, sino **conservar el mayor nivel visual que aún cumple los umbrales en cada nivel de equipo**.

1. Se exige que el nivel automático (`auto`) cumpla los umbrales en **todos** los niveles de equipo.
2. No se degrada ningún efecto en un nivel de equipo que ya cumple los umbrales.
3. Si algo falla, se prefiere **sustituir** el efecto por un equivalente barato (por ejemplo, `backdrop-filter: blur` → fondo opaco `rgba(10, 15, 20, 0.95)`; halos `blur-[100px]` → `radial-gradient` estático, como ya se hizo) antes que eliminarlo.
4. Se propone el **conjunto mínimo** de cambios que lleva el escenario al umbral, medido con la prueba A/B (sección 8).

---

## 2. Piso de soporte y niveles de equipo

### 2.1 Piso de soporte (propuesto; sin confirmación formal)

La app se optimiza para equipos **iguales o superiores** a este piso. Por debajo, el comportamiento se documenta pero no se persigue. El 2026-12-06 el propietario descartó la medición de un equipo Nivel A real; este piso queda como referencia de diseño, no como una validación pendiente.

| Componente | Piso propuesto |
| :--- | :--- |
| CPU | Clase Intel Core i3/i5 de 7.ª–8.ª gen (serie U) o Ryzen 3 3200U equivalente: 2–4 núcleos, 4–8 hilos |
| RAM | **8 GB** (se admite un solo canal) |
| Gráficos | Integrados (Intel HD/UHD 620, AMD Vega 3/6 o superior). Sin GPU dedicada |
| Almacenamiento de la app e índice | **SSD** (SATA o NVMe). HDD como disco del sistema: no soportado |
| Pantalla de diseño | 1920×1080 a 60 Hz con escala 100 %–125 % |
| Sistema | Windows 10 22H2 o Windows 11, 64 bits, WebView2 vigente |

### 2.2 Niveles de equipo (los asigna el agente al clasificar el hardware)

| Nivel | Definición | Qué se exige |
| :---: | :--- | :--- |
| **A — Piso** | Gráficos integrados **y** RAM ≤ 8 GB | `auto` cumple todos los umbrales. Es el nivel que manda en las decisiones de optimización. |
| **A- — Piso extendido** | **RAM ≤ 8 GB** con GPU dedicada antigua o de gama baja (memoria DDR3 o compartida, driver descontinuado) | Se rige por el **componente más débil** (RAM y antigüedad del driver), no por la etiqueta de la GPU. `auto` debe cumplir los umbrales; si falla, manda igual que un nivel A. |
| **B — Laptop intermedia** | Gráficos integrados **y** RAM > 8 GB | `auto` cumple todos los umbrales. |
| **C — Equipo con GPU dedicada** | GPU dedicada de gama media o superior **y** RAM holgada | `auto` elige `full` y cumple umbrales sin recortar estética. |

**Regla de clasificación:** manda el componente que más limita. Una máquina con **RAM ≤ 8 GB** se trata como piso (`A` o `A-`) **aunque tenga GPU dedicada**, porque el presupuesto de memoria y la antigüedad del driver pesan más que el tipo de tarjeta. La etiqueta `C` se reserva para equipos con RAM holgada y GPU dedicada realmente capaz.

Hoy existen `EQ-L01` (nivel **B**) y `EQ-D01` (nivel **C**). **No existe aún ningún equipo nivel A** medido; hay dos máquinas candidatas (una con 8 GB y GPU dedicada antigua, que se clasificaría como **A-**, y una APU A12 con 20 GB, que cae como **B** pero por debajo del piso de CPU). El propietario descartó el 2026-12-06 la medición formal de un equipo Nivel A y las validaciones de rendimiento pendientes; el modo de piso simulado (sección 10) se conserva como referencia, no como una prueba pendiente.

---

## 3. Umbrales de aceptación

Pantalla de referencia 60 Hz. En pantallas de mayor frecuencia el umbral sigue siendo 60; se registra además la frecuencia real.
Origen: `[doc]` = ya definido en documentación previa; `[prop]` = propuesto a partir de las mediciones existentes, a calibrar.

| Métrica | 🟢 Objetivo | 🟡 Aceptable | 🔴 Falla | Origen |
| :--- | :---: | :---: | :---: | :---: |
| FPS medio en scroll / animación | ≥ 58 | ≥ 50 | < 50 | [doc] |
| Frame p95 | ≤ 17.5 ms | ≤ 20 ms | > 20 ms | [prop] |
| Tareas largas (> 50 ms) en escenarios de UI | 0 | ≤ 1 por corrida de 10 s | más | [prop] |
| Latencia de búsqueda (E5), p95 | < 16 ms | < 30 ms | ≥ 30 ms | [doc] |
| GPU 3D en iGPU | ≤ 30 % | ≤ 50 % | > 50 % | [prop] |
| RAM total (Rust + WebView2), ≈ 7.000 pistas | ≤ 450 MB | ≤ 500 MB | > 500 MB | [doc] |
| RAM total, 30.000 pistas | < 450 MB | < 650 MB | ≥ 650 MB | [doc] |
| Carga desde índice (E2b) | ≤ 1.0 s | ≤ 2.0 s | > 2.0 s | [doc] |
| Escaneo en SSD (E2a) | > 2.500 pistas/s | > 1.000 pistas/s | ≤ 1.000 | [doc] |
| Congelamiento de ventana durante lectura masiva | 0 ms | 0 ms | > 0 ms | [doc] |
| Arranque en frío (E1) | ≤ 1.2 s | ≤ 2.0 s | > 2.0 s | [prop] |
| UI durante análisis DSP (E12) | ≥ 58 FPS, 0 tareas largas, CPU ≤ 80 % | ≥ 50 FPS | < 50 FPS | [doc] |
| Precisión de BPM (solo si cambió el DSP) | ≥ 95 % dentro de ±1 BPM | — | < 95 % | [doc] |
| Estabilidad E16 | Heap JS +≤ 10 % entre min 15 y 30; nodos DOM < 850 | — | crecimiento sostenido | [prop] |

**Informativo (sin umbral, por ser físico):** velocidad de escaneo y guardado sobre el disco USB mecánico (E2a/E11 en `DSK-01`). Se registran y se comparan entre corridas, pero no se califican.

---

## 4. Catálogo de escenarios

**Conjuntos de datos:** `S` ≈ 1.000 pistas · `M` ≈ 6.800 pistas (Cumbia Peruana) · `L` 30.000–50.000 pistas · `R` biblioteca real del usuario (≈ 6.850 pistas). Si un equipo no tiene el conjunto requerido, el escenario se registra como `NO MEDIDO (sin Set X)`.

**Dominios:** IO (disco), CPU, JS (lógica de React), RND (pintado / GPU), MEM (memoria).

| ID | Escenario | Set | Dominio | Procedimiento | Criterio principal |
| :-: | :--- | :-: | :---: | :--- | :--- |
| **E1** | Arranque en frío hasta UI usable | S | CPU/RND | Cerrar la app, abrirla y cronometrar hasta interfaz interactiva | Arranque ≤ 2.0 s |
| **E2a** | Primer escaneo sin índice | M | IO | Respaldar y retirar el índice (sección 7), escanear la carpeta, medir tiempo hasta `library-load-finished` y pistas/s | Escaneo SSD y 0 ms de congelamiento; en USB, informativo |
| **E2b** | Carga desde índice persistente | M/R | IO/CPU | Abrir con el índice existente; medir hasta tabla usable | ≤ 1.0 s |
| **E3** | Scroll continuo en tabla | L (o M) | RND | 10 s con rueda + 10 s arrastrando la barra; registrar FPS medio, 1 % low, p95, tareas largas, GPU | FPS y p95 |
| **E4** | Selección masiva | L | JS | `Ctrl+A`, `Esc`, invertir selección | Sin tareas largas, FPS ≥ 50 |
| **E5** | Búsqueda reactiva global | L | JS/RND | Teclear `Cumbia`, `Destellos`, `Infopesa` | Latencia p95 |
| **E6** | Ordenamiento de columnas | L | JS | BPM y Título, ascendente y descendente | Sin tareas largas |
| **E7** | Colapso/expansión de carpetas | M | RND | 10 ciclos en vista maestra | FPS y p95 |
| **E8** | Cambio de pestaña | M | RND | Editor ↔ Explorador ↔ Reproductor × 10 | FPS y p95 |
| **E9** | Reproducción en Editor con ecualizador de 20 bandas y espectro FFT | S | CPU/RND | 60 s de audio con ecualizador AIMP activo | CPU y FPS |
| **E10** | Reproductor inmersivo (carátula HD + halos) | S | RND (GPU) | 60 s con la carátula abierta | FPS, p95, GPU |
| **E11** | Guardado en lote (100 pistas; opcional 500) | **copia** de M | IO | **Sobre copias** en una unidad del mismo tipo que la biblioteca. Cambio reversible (p. ej. campo Comentario) | Informativo; sin congelar la UI |
| **E12** | Análisis DSP de BPM (200 pistas) | S | CPU | **Desmarcar** "Omitir pistas con BPM ya analizado"; ventana Estándar (60 s); medir tiempo total, CPU y FPS durante el análisis | UI fluida (sección 3) |
| **E13** | Explorador facetado | M | RND | Artista con 15+ LPs, navegar por facetas | FPS y p95 |
| **E14** | Auditoría de discrepancias | L | JS | Análisis por Álbum / Sello | Sin tareas largas > 1 |
| **E15** | Alternancia de tema | M | RND | Claro ↔ Oscuro × 5 | FPS y p95 |
| **E16** | Sesión larga de 30 min | L (o M) | MEM | Uso mixto; muestrear en min 0, 5, 15, 30: RAM Rust, RAM WebView2, heap JS, nodos DOM, listeners, FPS de E3. Una sola alimentación (la más exigente: batería en laptop) | Estabilidad (sección 3) |
| **E17** 🆕 | Karaoke: reproducción con letra sincronizada | S (pista con letra sincronizada) | RND/JS | 3 min de canción en el escenario de karaoke; FPS, p95, tareas largas, GPU y, si hay profiler de React, número de renders por segundo | FPS ≥ 58, p95 ≤ 20 ms, 0 tareas largas |
| **E18** 🆕 | Karaoke: modo edición | S | RND/JS | Entrar y salir de edición × 5 y desplazar estrofas con herramientas (altura ~100 px vs ~35 px) | Sin saltos de layout, sin letra fuera de cuadro, FPS ≥ 50 |
| **E19** 🆕 | Modal de texto expandido con letra larga | S | JS | Pegar y escribir una letra larga; abrir menú contextual | Latencia de entrada p95 < 30 ms |

**Regla de crecimiento.** Cada funcionalidad nueva con costo visual o de cómputo apreciable recibe un escenario nuevo con ID consecutivo (`E20`, `E21`…). Los IDs no se reutilizan ni se renumeran.

### Mapeo de escenarios antiguos (protocolo anterior `ESC-NN`)

| Antiguo | Equivale a | Nota |
| :--- | :--- | :--- |
| `ESC-01` Carga inicial y escaneo en frío (≥ 15.000 pistas, tras reiniciar el SO) | `E2a` | El reinicio del SO para vaciar la caché de disco solo se exige si el usuario lo pide; se anota en la corrida. |
| `ESC-02` Fast scroll (20 s, FPS mín/medio/1 % low) | `E3` | Mismo procedimiento (10 s + 10 s). |
| `ESC-03` Búsqueda global con filtrado dinámico | `E5` | |
| `ESC-04` Selección masiva e inversión (25.000 pistas) | `E4` | |
| `ESC-05` Reproducción con ecualizador de 20 bandas y FFT | `E9` | |
| `ESC-06` Escritura masiva de etiquetas (500 archivos) | `E11` | 100 pistas estándar; 500 como variante. |

---

## 5. Protocolo de ejecución por fases

### Fase 0 — Orden y pregunta obligatoria
Aplica R1 y R2. **Detente** hasta recibir la respuesta. Después registra el tipo de equipo, el modo (Rápido/Completo) y la fecha del sistema.

### Fase 1 — Captura de hardware y nivel
1. Ejecuta el script de la sección 6 (solo lectura).
2. Busca el equipo en el **registro de equipos** de la bitácora correspondiente.
   - **Existe y coincide:** reutiliza su ID.
   - **Existe pero cambió algún componente** (RAM, disco, GPU): crea una revisión (`EQ-L01-rB`) y anota qué cambió.
   - **No existe:** créalo con el siguiente ID (`EQ-L02`, `EQ-D02`…) con la ficha completa y su nivel (sección 2.2).
3. Si la unidad de biblioteca es un disco que ya está en el catálogo de `DSK-xx` (por serial de volumen), reutilízalo; si no, créalo.

### Fase 2 — Condiciones de medición
Pide al usuario que confirme: apps cerradas (navegador, mensajería, sincronizadores), sin actualizaciones ni escaneos del antivirus en curso, plan de energía activo anotado, brillo y escala de pantalla sin cambios durante la corrida. En laptop: batería > 50 % para el bloque "a batería" y laptop sin sobrecalentamiento (reposar unos minutos entre bloques). Verifica y anota el **nivel de efectos** (`data-fx`) y el **perfil de pantalla** (Modo Laptop / Modo Monitor) que eligió el gobernador en `auto`.

### Fase 3 — Código y disparador
1. Obtén `git rev-parse --short HEAD` y `git status --porcelain` (anota si el árbol está limpio o sucio).
2. Lee la bitácora y localiza el commit de la última corrida **del mismo equipo**. Revisa el `changelog.md` y `git log` desde ese commit para proponer el **disparador** ("tras insertar: …"). El usuario puede corregirlo; si no hay corrida previa, el disparador es "Primera corrida del equipo".
3. Construye en modo release con el profiler activado (`VITE_PERF=1`) usando **el comando documentado** en `instalacion-y-entorno.md` o `package.json`; no inventes uno.

### Fase 4 — Ejecución de escenarios
- Los escenarios se ejecutan **en orden de la sección 4**, agrupados por bloque. Cada escenario se repite **3 veces** y se registra la **mediana**. Si las 3 repeticiones difieren más de 5 %, repítelas y marca "medición ruidosa".
- Las métricas salen del panel de telemetría (`Ctrl+Shift+P`) y del Administrador de Tareas (CPU, GPU 3D, RAM). Si tu entorno puede automatizar la interfaz, hazlo; si no, **guía al usuario paso a paso** (qué hacer, cuánto tiempo, qué leer) y registra lo que te reporte o exporte (botón "Exportar Reporte JSON"; los archivos van a `registro-mediciones/datos-crudos/AAAA-MM-DD_<EQ-ID>/`).
- **Laptop:** repite el bloque completo en **dos alimentaciones**, *enchufada* y *a batería* (salvo E16, una sola).
- **Escenarios críticos de render (E3, E10, E17):** además de `auto`, mide en los tres niveles de efectos (`min`, `reduced`, `full`) para conocer el margen y comprobar que el gobernador elige el más rico que cumple (sección 1).
- **PC de escritorio:** una sola alimentación; mide `auto` y `full`.
- En cada escenario aplica el criterio de la sección 3 y asigna 🟢 / 🟡 / 🔴.

### Fase 5 — Diagnóstico y A/B (solo si algún escenario quedó en 🟡 o 🔴)
Sigue la sección 8.

### Fase 6 — Registro
1. Añade la entrada `RN-L-000N` o `RN-D-000N` al final de la bitácora (plantilla de la sección 9).
2. Actualiza la **tabla índice** y los **pendientes abiertos** de la bitácora.
3. No modifiques el `changelog.md`.

### Fase 7 — Cierre
1. Restaura lo cambiado (R8).
2. Responde en el chat con un resumen de máximo ~10 líneas: escenarios en 🔴/🟡, regresiones frente a la corrida anterior, y las propuestas de optimización (sección 12).
3. **No apliques nada.** Termina con **una** pregunta: si el usuario aprueba alguna propuesta.

---

## 6. Captura de hardware (solo lectura)

```powershell
# captura-hardware.ps1 — no modifica nada
$cs  = Get-CimInstance Win32_ComputerSystem
$cpu = Get-CimInstance Win32_Processor
$gpu = Get-CimInstance Win32_VideoController
$ram = Get-CimInstance Win32_PhysicalMemory
$os  = Get-CimInstance Win32_OperatingSystem
$bat = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue

"Fecha: " + (Get-Date -Format 'yyyy-MM-dd')
"Equipo: $($cs.Manufacturer) $($cs.Model)"
"Bateria presente: " + [bool]$bat

$cpu | Select-Object Name, NumberOfCores, NumberOfLogicalProcessors, MaxClockSpeed | Format-List
$gpu | Select-Object Name, DriverVersion, AdapterRAM, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate | Format-List
$ram | Select-Object Manufacturer, PartNumber, @{n='GB';e={$_.Capacity/1GB}}, Speed, ConfiguredClockSpeed | Format-Table
"RAM total (GB): {0:N1}" -f ($cs.TotalPhysicalMemory/1GB)
"RAM utilizable por el SO (GB): {0:N1}" -f ($os.TotalVisibleMemorySize/1MB)
$os | Select-Object Caption, Version, BuildNumber | Format-List
powercfg /getactivescheme

Get-PhysicalDisk | Select-Object FriendlyName, MediaType, BusType, @{n='GB';e={[math]::Round($_.Size/1GB)}} | Format-Table
Get-Volume | Where-Object DriveLetter | Select-Object DriveLetter, FileSystemLabel, DriveType, @{n='GB';e={[math]::Round($_.Size/1GB)}} | Format-Table

$wv = 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
if (Test-Path $wv) { "WebView2: " + (Get-ItemProperty $wv).pv }
"DPI aplicado (96=100%, 120=125%): " + (Get-ItemProperty 'HKCU:\Control Panel\Desktop\WindowMetrics' -ErrorAction SilentlyContinue).AppliedDPI
if ($bat) { $bat | Select-Object BatteryStatus, EstimatedChargeRemaining | Format-List }   # BatteryStatus 2 = con corriente

git rev-parse --short HEAD
git status --porcelain
```

**Notas:**
- `AdapterRAM` está limitado a 4 GB por el propio WMI y no es fiable en GPU modernas; para la VRAM de una iGPU usa lo que muestre el Administrador de Tareas (memoria dedicada / compartida).
- Si no se obtiene el DPI o la escala, pídelos al usuario (Configuración → Pantalla).
- Si el disco de biblioteca es extraíble, anota también su serial de volumen (el índice persistente lo usa para reconocerlo entre equipos).

---

## 7. Condiciones y reproducibilidad

- **Índice persistente:** antes de `E2a`, **mueve** (no borres) `%LOCALAPPDATA%\KumbiaTag\indices\` a una carpeta de respaldo y restáurala al terminar (R8).
- **Datos de escritura:** `E11` solo sobre copias. Documenta dónde estaba la copia (tipo de disco).
- **Caché:** declara si `E2a` se midió en frío (tras reinicio) o en caliente.
- **Una variable a la vez:** no cambies el nivel de efectos, la escala ni el plan de energía en mitad de un bloque.
- **Comparabilidad:** solo se comparan corridas del **mismo equipo, misma alimentación y mismo nivel `data-fx`**. Nunca se promedian equipos distintos.
- **Aislamiento de causa:** si un escenario falla mientras el disco está activo (E2a, E11), la causa es de IO; si falla con todo ya en RAM (E3, E8, E10, E17), la causa es de render o de JS.

---

## 8. Diagnóstico y prueba A/B

### 8.1 Árbol de decisión

1. **¿El escenario es de IO (E2a, E11)?** → causa: disco / bus USB / ahorro de energía del puerto. Compara enchufada vs. batería. Revisa el paralelismo de lectura sobre unidades extraíbles.
2. **¿Es de render o JS?** Mira el desglose del hilo principal (DevTools → Performance, 5 s representativos):
   - **Idle < 80 %** con *Scripting* alto → cuello de botella de JS / re-renders de React.
   - **Idle alto** con *Painting* + *Compositing* altos y GPU 3D alta → cuello de botella gráfico (iGPU, desenfoques, sombras, escala de pantalla).
3. **¿Es de CPU (E12)?** Comprueba hilos activos, CPU total y que quede al menos un núcleo libre para el renderizador.

### 8.2 Banderas de aislamiento
Confirma los nombres reales leyendo `PerfDebugPanel.tsx` y `useFxStore.ts`; esta es la equivalencia conocida:

| Nombre en bitácoras | Nombre en el protocolo anterior | Qué desactiva |
| :--- | :--- | :--- |
| `blur-off` | `perf-no-blur` | `backdrop-filter: blur` y halos difusos |
| `fx-off` | `perf-no-shadow` | `box-shadow` / `text-shadow` |
| `grad-off` | — | Gradientes (fondos planos) |
| `anim-off` | `perf-no-anim` | Transiciones y animaciones |
| `hover-off` | `perf-no-hover` | Efectos `:hover` en filas |
| `ALL-OFF` | — | Todo lo anterior (techo del hardware) |

### 8.3 Procedimiento
1. Mide el escenario fallido con **cada bandera por separado** y con `ALL-OFF` (una corrida de 3 repeticiones cada una).
2. Calcula ΔFPS, Δp95 y ΔGPU de cada bandera frente a la referencia.
3. Si `ALL-OFF` no alcanza el umbral, el problema **no es visual** (vuelve al árbol 8.1).
4. Propón el **conjunto mínimo** que alcanza el umbral y, para cada efecto, la alternativa barata (sección 1, punto 3). Estima el costo estético (bajo / medio / alto).

---

## 9. Plantillas de bitácora

### 9.1 Encabezado de cada bitácora

```markdown
# Bitácora de Rendimiento — <Laptops | PC de Escritorio>

> **Propósito:** Registrar, corrida por corrida, el rendimiento de KumbiaTag tras cada funcionalidad evaluada.
> **Responde a:** ¿Cómo rindió la app en cada equipo, cuándo y tras qué cambio? ¿Hay regresiones?
> **Fuente principal de:** Registro de equipos, historial de corridas y pendientes de optimización.
> **No contiene (ver):** Resultados medidos → [`registro-mediciones/`](./registro-mediciones/)
> **Estado:** VIGENTE · **Última revisión:** AAAA-MM-DD · **Describe la versión:** vX.Y.Z

## Registro de equipos
(una ficha por equipo/revisión; ver 9.2)

## Catálogo de unidades de biblioteca
(DSK-01: Toshiba External USB 1 TB, HDD 2,5" 5400 RPM, USB 3.0 · serial de volumen · letra por equipo)

## Índice de corridas
| ID | Fecha | Equipo | Commit | Disparador (funcionalidad evaluada) | Alim. | E3 FPS | E10 FPS | E17 FPS | RAM total | Estado global |
| :-- | :-- | :-- | :-- | :-- | :-- | :-: | :-: | :-: | :-: | :-: | :-: |

## Pendientes abiertos
| ID | Hallazgo | Equipo / nivel | Estado (abierto · aplicado · verificado) | Verificado en |
| :-- | :-- | :-- | :-- | :-- |

## Corridas
(de la más antigua a la más reciente; ver 9.3)
```

### 9.2 Ficha de equipo (registro de equipos)

```markdown
### EQ-L01 (rev A) — <Fabricante Modelo>
- **Nivel:** A | B | C
- **Tipo:** Laptop | Escritorio
- **CPU:** modelo, núcleos/hilos, frecuencias, TDP
- **GPU:** modelo, tipo (integrada/dedicada), memoria
- **RAM:** capacidad, tipo, velocidad, canales, módulos (soldada o no)
- **Almacenamiento:** disco del sistema y la app (modelo, tipo, bus), otras unidades
- **Pantalla:** resolución, frecuencia
- **Primera corrida:** RN-X-NNNN
```

Lo que **cambia entre corridas** (driver, SO, WebView2, plan de energía, alimentación, escala, perfil de pantalla, nivel `data-fx`, unidad y letra de la biblioteca) **no** va en la ficha, sino en la corrida.

### 9.3 Entrada de corrida

```markdown
## RN-L-0003 — AAAA-MM-DD
- **Equipo:** EQ-L01 (rev A) · **Nivel:** B
- **Disparador:** tras insertar <funcionalidad> (commits <a>..<b>; changelog vX.Y.Z)
- **Commit:** <hash> (árbol limpio | sucio) · **Build:** release, VITE_PERF=1
- **Modo:** Rápido | Completo · **Corrida anterior comparable:** RN-L-000N
- **Configuración de la corrida:** driver GPU · SO y compilación · WebView2 · plan de energía · alimentación (enchufada / batería y %) · escala y refresco · perfil de pantalla (Laptop/Monitor) · `data-fx` elegido por `auto` · biblioteca (Set, unidad, letra) · caché fría/caliente
- **Discrepancias:** (p. ej. el usuario respondió "PC" y se detectó batería)

### Resultados (una tabla por alimentación)
| ID | Escenario | Set | FPS medio | Frame p95 (ms) | Tareas largas | Latencia input p95 (ms) | CPU % | RAM app + WebView2 (MB) | GPU 3D % | Estado | Δ vs anterior |
| :-- | :-- | :-: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |

### Márgenes por nivel de efectos (E3, E10, E17)
| Escenario | min | reduced | full | Nivel elegido por `auto` | ¿Es el más rico que cumple? |
| :-- | :-: | :---: | :---: | :---: | :---: |

### Prueba A/B (solo si hubo 🟡/🔴)
| Modo | ΔFPS | Δp95 | ΔGPU | Costo estético |
| :-- | :-: | :---: | :---: | :---: |

### Desglose del hilo principal (si hubo A/B)
Scripting · Rendering · Painting · Compositing · Idle (ms y %)

### Diagnóstico
Por escenario fallido: dominio (IO / JS / RND / CPU) y evidencia.

### Hallazgos y propuestas (no aplicadas)
Cada propuesta: efecto esperado, costo estético, escenario(s) que debe re-medirse.

### No medido
Escenario · motivo.
```

---

## 10. Modo de piso simulado (opcional; aproxima, no sustituye)

Sirve para acercar un equipo intermedio (p. ej. `EQ-L01`) al comportamiento de un nivel A. **No reproduce** el ancho de banda de memoria, los gráficos más lentos ni el calentamiento de un equipo real; su resultado se etiqueta siempre como **"piso simulado"** y nunca se mezcla con corridas normales. Solo se ejecuta si el usuario lo pide en la orden ("test con piso simulado").

1. **Escala:** 125 % (la del uso real).
2. **Límite de CPU** (aproximación de un procesador más lento):

```powershell
powercfg /setacvalueindex SCHEME_CURRENT SUB_PROCESSOR PROCTHROTTLEMAX 60
powercfg /setdcvalueindex SCHEME_CURRENT SUB_PROCESSOR PROCTHROTTLEMAX 60
powercfg /setactive SCHEME_CURRENT
# Restaurar al terminar: repetir los tres comandos con 100
```

3. **Lastre de RAM** (para dejar libre aproximadamente lo que dejaría un equipo de 8 GB; calcula `GB = RAM utilizable actual − 6.5`):

```powershell
# lastre-ram.ps1 — mantener la ventana abierta durante el test
param([int]$GB = 6)
$bloques = foreach ($i in 1..$GB) {
  $b = New-Object byte[] 1GB
  for ($p = 0; $p -lt $b.Length; $p += 4096) { $b[$p] = 1 }
  $b
}
Write-Host "Lastre de $GB GB reservado. Pulsa Enter para liberarlo."
[void](Read-Host)
```

4. Mide `E1, E2b, E3, E8, E10, E12, E16, E17` y, además, el **margen de RAM libre** del sistema durante E16.
5. Al terminar: restaura el límite de CPU a 100 y libera el lastre (R8).

---

## 11. Detección de regresiones

Se compara con la última corrida comparable (mismo equipo, alimentación y `data-fx`). Se marca **🔻 regresión** si ocurre cualquiera de estas (umbrales propuestos, a calibrar con el ruido real de las mediciones):

| Métrica | Señal |
| :--- | :--- |
| FPS medio | baja ≥ 3 FPS |
| Frame p95 | sube ≥ 2 ms |
| Tareas largas | sube ≥ 1 |
| GPU 3D | sube ≥ 10 puntos |
| RAM total | sube ≥ 10 % o ≥ 30 MB |
| Tiempos de operación (E2b, E11, E12) | sube ≥ 15 % |

Una regresión se reporta con el disparador de esa corrida como primer sospechoso, junto con los commits intermedios.

---

## 12. Después del test: optimizar con control

1. El agente **propone**, ordenadas por impacto y por costo estético, las optimizaciones que lleven los escenarios 🟡/🔴 a 🟢, empezando por los del **nivel A** (o su simulación).
2. El usuario aprueba cuáles se aplican.
3. Tras aplicarlas se hace una **re-medición dirigida**: solo los escenarios afectados, en el mismo equipo y con el mismo procedimiento. Se registra como una corrida nueva cuyo disparador es la optimización aplicada.
4. Los pendientes de la bitácora pasan de *abierto* → *aplicado* → *verificado* (con el ID de la corrida que lo verificó).

---

## 13. Actualizar cuando

- Se añada una funcionalidad con costo visual o de cómputo (nuevo escenario `E20+`).
- El usuario confirme o cambie el piso de soporte (sección 2.1).
- Se incorpore un equipo nivel A real y se pueda calibrar el modo simulado.
- Se calibren los umbrales marcados `[prop]` o los de regresión.
- Cambien los nombres de las banderas del panel de telemetría.
