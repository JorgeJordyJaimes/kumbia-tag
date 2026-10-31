# Protocolo de Medición y Optimización de Rendimiento

> **Propósito:** Definir los escenarios de benchmarking, la metodología de telemetría y los umbrales de rendimiento de E/S y renderizado de KumbiaTag.  
> **Responde a:** ¿Cómo se mide el rendimiento? ¿Cuáles son los escenarios estandarizados de prueba? ¿Qué umbrales de FPS y memoria son obligatorios?  
> **Fuente principal de:** Escenarios de medición (`ESC-01` a `ESC-06`), metodología de aislamiento de cuellos de botella y umbrales de aceptación.  
> **No contiene (ver):** Evidencias inmutables de medición → [06-calidad/registro-mediciones/](./registro-mediciones/); Perfiles de hardware y heurística → [03-arquitectura/perfiles-de-hardware.md](../03-arquitectura/perfiles-de-hardware.md).  
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md), [03-arquitectura/perfiles-de-hardware.md](../03-arquitectura/perfiles-de-hardware.md).  
> **Entregar a otra IA para:** Replicar mediciones de rendimiento, auditar posibles regresiones o diagnosticar cuellos de botella en CPU/GPU.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## 1. 🎯 Objetivos y Umbrales Cuantitativos

KumbiaTag divide su rendimiento en dos dominios de evaluación independientes:

| Dominio | Métrica Evaluada | Umbral Aceptable | Objetivo Óptimo |
| :--- | :--- | :---: | :---: |
| **Render / GPU** | Tasa de refresco en scroll vertical rápido (50.000 pistas) | $\ge 50\text{ FPS}$ | $\ge 60\text{ FPS}$ constantes |
| **Render / GPU** | Latencia de respuesta en tecleo de búsqueda global | $< 30\text{ ms}$ | $< 16\text{ ms}$ (un frame) |
| **Memoria** | Consumo de memoria RAM en biblioteca de 30.000 pistas | $< 650\text{ MB}$ | $< 450\text{ MB}$ |
| **E/S (I/O)** | Velocidad de escaneo de cabeceras en SSD local | $> 1.000\text{ pistas/s}$ | $> 2.500\text{ pistas/s}$ |
| **E/S (I/O)** | Congelamiento de ventana durante lectura masiva | $0\text{ ms}$ (cero) | $0\text{ ms}$ (cero) |

---

## 2. 🧪 Escenarios Estandarizados de Medición (`ESC-NN`)

| ID | Escenario de Prueba | Procedimiento Operativo |
| :--- | :--- | :--- |
| **`ESC-01`** | **Carga Inicial y Escaneo en Frío** | Selección de una carpeta con $\ge 15.000$ canciones tras reiniciar el sistema operativo para vaciar la caché de disco. Se mide el tiempo hasta la emisión del evento `library-load-finished`. |
| **`ESC-02`** | **Desplazamiento Vertical Rápido (Fast Scroll)** | Desplazamiento continuo del scrollbar de arriba a abajo en la tabla virtualizada durante 20 segundos registrando los FPS mínimos, medios y percentil 1% (*1% low*). |
| **`ESC-03`** | **Búsqueda Global con Filtrado Dinámico** | Tecleo rápido de términos comunes (ej. `"Cumbia"`, `"Destellos"`, `"Infopesa"`) evaluando la latencia de re-renderizado de la tabla virtualizada. |
| **`ESC-04`** | **Selección Masiva e Inversión** | Ejecución de `Ctrl+A` para seleccionar 25.000 canciones simultáneas, seguido de deselección (`Esc`) e inversión de selección. |
| **`ESC-05`** | **Reproducción con Ecualizador de 20 Bandas y FFT** | Reproducción de audio en bucle con el ecualizador AIMP activo y el visualizador de espectro FFT animándose en tiempo real; se mide el impacto en el uso de CPU. |
| **`ESC-06`** | **Escritura Masiva de Etiquetas en Disco** | Modificación por lote de metadatos en 500 archivos en disco físico, midiendo el tiempo de finalización y el progreso visible. |

---

## 3. 🔬 Instrumentación y Panel Profiler A/B

En compilaciones de diagnóstico (`VITE_PERF=1` o modo DEV), KumbiaTag cuenta con el panel de telemetría interna accesible mediante el atajo **`Ctrl+Shift+P`**:
- **Monitor de FPS y Jitter:** Calcula la tasa de refresco instantánea cuadro a cuadro.
- **Banderas de Aislamiento de Efectos:** Permite alternar en tiempo real experimentos para aislar qué regla CSS consume GPU:
  - `perf-no-shadow`: Desactiva sombras complejas en la interfaz.
  - `perf-no-blur`: Desactiva filtros de desenfoque `backdrop-blur`.
  - `perf-no-anim`: Desactiva transiciones y animaciones.
  - `perf-no-hover`: Desactiva pseudo-clases hover.
- **Registro de Evidencias:** Los resultados obtenidos en cada máquina se almacenan de forma inmutable en [`docs/06-calidad/registro-mediciones/`](./registro-mediciones/).

---

## 4. Actualizar cuando

- Se agregue un nuevo escenario de benchmarking.
- Se modifiquen los umbrales de FPS o memoria de la aplicación.
- Se optimicen los algoritmos de filtrado o virtualización.
