# KumbiaTag — Protocolo de medición de rendimiento

> **Propósito:** recopilar datos reales (no suposiciones) para saber **qué** hace que la app se
> trabe en la laptop y **dónde** conviene optimizar. Este documento es independiente del plan de
> diseño (`recomendaciones-diseno-kumbiatag.md`): aquí **no se cambia nada del producto**, solo se
> añade instrumentación opcional y se miden escenarios.
> **Resultado esperado:** un informe por equipo (plantilla en la sección 11) que se pega de vuelta
> en el chat para recibir recomendaciones de optimización basadas en evidencia.

---

## 0. Reglas del experimento

1. **Medir antes de cambiar.** No aplicar optimizaciones mientras se toma la línea base.
2. **Build de release, no de desarrollo.** `npm run tauri dev` incluye React en modo desarrollo
   (más lento, doble render de StrictMode, sin minificar) y falsea todos los números.
   - Compilar con `npm run tauri build -- --debug` (release con símbolos y DevTools habilitados) o
     habilitar la feature `devtools` de Tauri en un build de release para poder abrir el inspector
     con clic derecho → *Inspeccionar* o `F12`.
3. **Mismo código, misma biblioteca, mismos pasos en ambos equipos.** Copiar el mismo conjunto de
   prueba a las dos máquinas (sección 2).
4. **Repetir cada escenario 3 veces** y reportar la mediana. Descartar la primera ejecución tras
   abrir la app (caché frío) y anotarla aparte.
5. **Cerrar** navegadores, Discord, antivirus en escaneo, OneDrive sincronizando y cualquier cosa
   que compita por CPU/disco.
6. Anotar siempre el **plan de energía** (sección 1). Es la variable que más suele confundir los
   resultados en laptops.

---

## 1. Ficha de cada equipo (completar una vez por máquina)

| Dato | Escritorio | Laptop |
| :--- | :--- | :--- |
| CPU | Ryzen 5 5600X | Ryzen 5 7520U |
| GPU | RTX 3070 | Radeon integrada (anotar nombre exacto en Administrador de tareas) |
| RAM | 32 GB DDR4 | 16 GB LPDDR5 |
| Memoria compartida con la iGPU (solo laptop) | — | anotar (Administrador de tareas → GPU → *Memoria de GPU compartida*) |
| Versión de Windows (`winver`) | | |
| Versión de WebView2 Runtime (Configuración → Aplicaciones, o `edge://version` en Edge) | | |
| Versión del driver de GPU | | |
| Pantalla: resolución y escala (%) | | |
| Frecuencia de refresco (Hz) | | |
| Plan de energía (Windows → Energía) | | |
| ¿Enchufada o a batería? | — | |
| ¿Modo ahorro de batería activo? | — | |
| Disco donde está la biblioteca (SSD NVMe / SATA / HDD / USB) y letra | | |
| Disco donde está instalada la app | | |
| Versión de KumbiaTag / commit | | |

> **Pruebas en laptop:** repetir los escenarios **dos veces**: (a) enchufada + *Mejor rendimiento*,
> (b) a batería + *Equilibrado*. La diferencia entre (a) y (b) separa "el diseño es pesado" de "el
> equipo está limitado por energía".

---

## 2. Conjuntos de prueba (biblioteca)

Crear o seleccionar **tres bibliotecas** y usarlas idénticas en ambos equipos (copiarlas o
sincronizarlas; deben estar en un disco local, no de red):

| Set | Pistas | Contenido sugerido |
| :--- | ---: | :--- |
| **S** | ~1.000 | Mezcla de MP3/FLAC, con carátulas incrustadas normales. |
| **M** | ~10.000 | Varias carpetas madre y subcarpetas (álbumes), formatos mezclados. |
| **L** | ~30.000–50.000 | Tu biblioteca real o lo más cercana posible. |

Anotar además, para cada set:
- Porcentaje de pistas con carátula incrustada y **tamaño medio de la carátula** (KB) y resolución
  típica (incluir al menos 20 pistas con carátulas de 2048×2048 / ≥2 MB).
- Porcentaje de pistas con letra incrustada.
- Número de carpetas madre y de subcarpetas.
- Distribución de formatos (MP3 / FLAC / M4A / WMA / otros).

---

## 3. Herramientas de medición

| Herramienta | Para qué | Cómo |
| :--- | :--- | :--- |
| **DevTools → Performance** | Fotogramas, tareas largas, desglose Scripting / Rendering / Painting / Compositing | Grabar 5–10 s por escenario. Activar *Screenshots* y *Web Vitals* si aparecen. |
| **DevTools → Performance monitor** | CPU, heap JS, nodos DOM, listeners, layouts/s, style recalcs/s en vivo | Ver durante los escenarios. |
| **DevTools → Rendering** | *Paint flashing*, *Layer borders*, *Frame Rendering Stats* (FPS + uso de GPU) | Activar *Frame Rendering Stats* durante scroll. |
| **DevTools → Memory** | Heap snapshot y comparación entre snapshots | Antes/después de 30 min de uso (sección 8). |
| **React Profiler** (React DevTools o `<Profiler>`) | Cuántas veces y cuánto tarda cada render | Grabar durante selección, búsqueda y reproducción. |
| **Administrador de tareas → Detalles** | CPU, RAM y GPU por proceso | Observar `kumbiatag.exe` y todos los `msedgewebview2.exe` (sumarlos). Mostrar columnas *Motor de GPU*, *Memoria de GPU dedicada/compartida*. |
| **Administrador de tareas → Rendimiento → GPU** | Uso de motores 3D / Copy / Video Decode | Ver el motor "3D" en laptop durante scroll. |
| **Monitor de recursos** (`resmon`) | Disco: lecturas/s, cola | Durante escaneo de biblioteca. |
| **Rust: `std::time::Instant` / `tracing`** | Tiempos del backend | Ver sección 4.2. |

---

## 4. Instrumentación a añadir (solo en builds de medición)

> Todo lo siguiente va **detrás de un flag** (`VITE_PERF=1` y/o feature de Cargo `perf`) para que
> no afecte al build normal. El agente debe implementarlo, no activarlo por defecto.

### 4.1. Frontend

1. **`src/lib/perf.ts`** con:
   - `perfMark(name)` / `perfMeasure(name, startMark)` envolviendo `performance.mark/measure` y
     guardando resultados en un array en memoria.
   - `PerformanceObserver` para `longtask` (>50 ms), `event` (Event Timing, latencia de input) y
     `layout-shift`; contar y guardar duración y momento.
   - **Medidor de FPS propio:** `requestAnimationFrame` que guarda el delta entre fotogramas en un
     anillo de 600 muestras y expone p50, p95, p99 y % de fotogramas >16.7 ms y >33.3 ms.
2. **Panel de depuración** (se abre con `Ctrl+Shift+P`, solo con `VITE_PERF=1`): muestra en vivo
   FPS, p95 de frame, tareas largas por minuto, heap JS, número de filas montadas, número de
   renders por segundo de `TrackRow`, y botones para **activar/desactivar los experimentos A/B** de
   la sección 6.
3. **Contadores de render:** un hook `useRenderCount(name)` en `TrackRow`, `FolderRow`,
   `MusicBeeBottomPlayer`, `MetadataEditor`, `ExplorerView` y `SpectrumVisualizer`. Reportar renders
   por segundo y por escenario.
4. **Marcas de interacción**, midiendo desde el evento hasta el siguiente fotograma
   (`requestAnimationFrame` doble):
   `perfMark('select:start')` al hacer clic en una fila → `select:painted`; igual para: Ctrl+A,
   cambio de pestaña, escribir en el buscador (por tecla), ordenar columna, colapsar carpeta,
   abrir un release en el Explorador, cambiar de tema.
5. **Exportación:** botón "Exportar informe" que genera
   `perf-<equipo>-<fecha>.json` con: ficha del equipo (`navigator.hardwareConcurrency`,
   `navigator.deviceMemory`, `devicePixelRatio`, `screen.width/height`), todas las mediciones
   agrupadas por escenario, y los experimentos A/B activos durante cada medición.

### 4.2. Backend (Rust)

1. Medir con `Instant` y registrar (con `tracing` o `log`) en cada comando relevante:
   - **Escaneo:** tiempo total, archivos/s, tiempo medio de lectura de etiquetas por archivo
     (p50/p95), tiempo de lectura de carátula, número de hilos usados, RAM del proceso al final.
   - **Tamaño y número de mensajes al frontend:** cuántos eventos/`invoke` se emiten durante el
     escaneo, **bytes serializados** por mensaje y total, y tiempo de serialización.
   - **Guardado de etiquetas:** tiempo por archivo y total (simple y lote de 100 pistas).
   - **Análisis BPM:** tiempo por pista, hilos usados y CPU total durante el análisis.
   - **Optimización de carátulas:** tiempo de decodificar/redimensionar/comprimir.
2. Exponer un comando `perf_export_backend()` que devuelva todo en JSON para unirlo al informe del
   frontend.
3. (Opcional) `cargo flamegraph` o `samply` en el escritorio para ver dónde se va la CPU del escaneo
   y del BPM.

---

## 5. Escenarios de prueba (ejecutar con cada set S / M / L)

Para cada uno, registrar las **métricas de la sección 7**.

| ID | Escenario | Pasos exactos |
| :--- | :--- | :--- |
| **E1** | Arranque | Cerrar la app, abrirla, medir hasta ver la interfaz usable (primer fotograma estable). Con biblioteca previa cargada y sin ella. |
| **E2** | Carga/escaneo de la biblioteca | Examinar la carpeta del set. Medir tiempo total, archivos/s, FPS y latencia de input **mientras escanea** (mover el ratón, hacer scroll). |
| **E3** | Scroll de la tabla | Scroll continuo de arriba a abajo con la rueda (10 s) y arrastrando la barra (10 s). Con carpetas expandidas y colapsadas. |
| **E4** | Selección | Clic en una fila; Ctrl+clic ×20; Shift+clic de rango de 500 filas; Ctrl+A; Esc. |
| **E5** | Búsqueda | Escribir `cumbia` (6 teclas, ritmo normal), luego borrar. Con un término que devuelve muchos resultados y otro que devuelve pocos. |
| **E6** | Ordenar y columnas | Ordenar por Título, por BPM; redimensionar una columna; reordenar una columna; mostrar/ocultar 3 columnas. |
| **E7** | Carpetas | Colapsar/expandir todas (botón maestro) y una carpeta madre individual. |
| **E8** | Cambio de pestaña | Editor → Explorador → Reproductor → Editor, 5 ciclos. |
| **E9** | Reproducción en el Editor | Reproducir una pista 60 s con la pestaña Editor visible, con y sin espectro en la consola. Medir FPS y CPU/GPU. |
| **E10** | Reproducción en el Reproductor | Igual que E9 pero en la pestaña Reproductor (carátula grande, halos, número de pista). |
| **E11** | Inspector | Seleccionar 1 pista y editar 3 campos; guardar. Seleccionar 100 pistas, editar 2 campos, guardar en lote. Cargar una carátula de 2048×2048 y guardar. |
| **E12** | Análisis BPM | Ejecutar sobre 200 pistas. Medir tiempo total, CPU por núcleo y **fluidez de la UI durante el análisis** (scroll y clics). |
| **E13** | Explorador | Agrupar por Grupos, abrir un artista con 10+ álbumes, abrir un release, cambiar de pestaña interna (Discografía/Similares/Estadísticas), navegar por la lista de artistas con scroll. |
| **E14** | Discrepancias | Abrir el analizador sobre la columna Álbum y sobre Sello del set L. Medir tiempo de análisis y fluidez del modal. |
| **E15** | Tema | Alternar claro/oscuro 5 veces con la tabla visible. |
| **E16** | Sesión larga | 30 min de uso mixto (ver sección 8). |

---

## 6. Experimentos A/B para aislar la causa (clave para laptop)

Implementar en el panel de depuración **interruptores independientes** que añaden clases a
`<html>`. Medir **E3 (scroll), E9 y E10 (reproducción) y E4 (selección)** en la laptop con cada uno
activado por separado y luego todos juntos:

| Flag | Clase en `<html>` | Efecto |
| :--- | :--- | :--- |
| `fx-off` | `perf-no-shadow` | `box-shadow: none !important; text-shadow: none !important;` |
| `filter-off` | `perf-no-filter` | `filter: none !important;` (elimina `drop-shadow`) |
| `blur-off` | `perf-no-blur` | `backdrop-filter: none !important;` y oculta los halos `blur-[100px]` |
| `grad-off` | `perf-no-gradient` | `background-image: none !important;` en filas de carpeta, cabecera de tabla y paneles (con color plano de reemplazo) |
| `anim-off` | `perf-no-anim` | `animation: none !important; transition: none !important;` |
| `pulse-off` | — | Desactiva solo `animate-pulse` y el giro del logo |
| `spectrum-off` | — | No monta `SpectrumVisualizer` |
| `cover-off` | — | No renderiza imágenes de carátula (usa un bloque de color) |
| `hover-off` | `perf-no-hover` | Desactiva `:hover` y transiciones en filas de tabla |
| `all-off` | todas las anteriores | Línea base "mínima" para saber el techo de rendimiento |

**Regla de lectura:** si `all-off` en la laptop no llega a 55–60 FPS en E3, el cuello de botella no
está en los efectos visuales (revisar sección 10: JS/IPC/DOM). Si un flag concreto recupera la
mayor parte del FPS, ese es el primer candidato a optimizar.

**Experimento de GPU del WebView2** (solo laptop): lanzar la app con la variable de entorno
`WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS` en tres configuraciones y medir E3 y E10:
1. Sin argumentos (referencia).
2. `--disable-gpu` (fuerza el renderizado por CPU).
3. `--enable-gpu-rasterization --enable-zero-copy` (prueba de aceleración alternativa).

Si (2) es más fluido que (1), el problema es la GPU/driver de la iGPU y compensa recortar efectos.
Si (2) es mucho peor, la aceleración por GPU está funcionando y el límite es la cantidad de
píxeles/efectos que se pintan.

---

## 7. Métricas por escenario (qué anotar en cada medición)

**Fluidez**
- FPS medio, **frame time p50 / p95 / p99** (ms) y % de fotogramas >16.7 ms y >33.3 ms.
- Número y duración de **tareas largas** (>50 ms) y la más larga.
- **Latencia de input** (clic/tecla → siguiente fotograma pintado), p50 y p95.

**Desglose de CPU en el hilo principal** (DevTools → Performance, en 5 s representativos)
- ms en *Scripting*, *Rendering* (style+layout), *Painting*, *Compositing* y *Idle*.
- Recálculos de estilo/s y layouts/s (Performance monitor).

**Recursos del sistema** (Administrador de tareas)
- CPU % total y por núcleo (¿un solo hilo saturado?).
- RAM de `kumbiatag.exe` y **suma** de todos los `msedgewebview2.exe`.
- GPU: % del motor 3D y memoria de GPU (dedicada/compartida) del proceso del WebView.
- Disco: lectura MB/s durante escaneo (Monitor de recursos).

**Memoria JS**
- Heap usado al inicio del escenario y al final; nodos DOM; listeners.

**Backend** (del informe Rust)
- Archivos/s, tiempos p50/p95 por archivo, mensajes y bytes enviados al frontend.

---

## 8. Prueba de sesión larga (E16, 30 min)

Con el set L cargado, repetir en bucle durante 30 min: reproducir pistas, cambiar de pestaña,
buscar, seleccionar rangos, abrir el Explorador. Registrar cada 5 min: RAM de `kumbiatag.exe`, suma
de RAM de `msedgewebview2.exe`, heap JS, nodos DOM y listeners, y FPS en E3. Tomar **dos heap
snapshots** (minuto 5 y minuto 30) y anotar las clases/objetos que más crecen.

**Alarma:** crecimiento sostenido de RAM >10% o de nodos DOM/listeners = posible fuga (carátulas sin
liberar, listeners sin quitar, stores que acumulan historial).

---

## 9. Metas orientativas (objetivos para la laptop)

| Indicador | Meta |
| :--- | :--- |
| Scroll de tabla (E3) | ≥ 55 FPS, p95 de frame ≤ 20 ms |
| Latencia de selección (E4) | ≤ 100 ms, ideal ≤ 50 ms |
| Latencia por tecla en búsqueda (E5), set L | ≤ 150 ms |
| Cambio de pestaña (E8) | ≤ 200 ms hasta contenido usable |
| Arranque (E1) | ≤ 2 s hasta interfaz usable |
| UI durante análisis BPM (E12) | Sin tareas largas >100 ms; scroll ≥ 45 FPS |
| Reproducción en Reproductor (E10) | CPU del WebView <15% y GPU 3D <30% en laptop |
| Tareas largas en uso estable | 0 por encima de 100 ms |
| RAM en sesión larga (E16) | Crecimiento ≤ 5% en 30 min |

Son metas de partida, no límites rígidos: se ajustan con los datos reales.

---

## 10. Guía de interpretación (cómo se leerán los resultados)

| Síntoma observado | Causa probable | Siguiente paso |
| :--- | :--- | :--- |
| *Painting* + *Compositing* dominan, `GPU 3D` alta en laptop, flags de efectos recuperan FPS | Coste de dibujo (sombras, filtros, degradados, blur, animaciones) | Aplicar T1.2, T3.4, T1.5, T0.3 del plan de diseño; priorizar el flag con mayor ganancia |
| *Scripting* dominante, muchos renders por segundo de `TrackRow` | Re-renders de React (estado compartido, props inestables) | Selectores finos por fila, `React.memo`, aislar `currentTime` del store de la tabla |
| Tareas largas al escribir en el buscador | Filtrado síncrono sobre muchas pistas | `useDeferredValue`/debounce, `searchBlob` precalculado, Web Worker |
| FPS cae durante E2 (escaneo) | Flujo excesivo de eventos IPC o actualizaciones de estado por pista | Emitir lotes de ~200 pistas, una actualización de estado por lote |
| Tiempo alto en deserializar al recibir pistas | Payload JSON enorme por IPC | Reducir campos enviados, paginar o enviar columnar/binario, carga diferida de campos pesados (letras, carátulas) |
| RAM del WebView alta o creciente con carátulas | Decodificación de imágenes grandes en la UI | Miniaturas WebP en caché generadas en Rust, lazy loading, liberar `ObjectURL` |
| Una sola CPU al 100% y las demás libres durante escaneo o BPM | Falta de paralelismo en el backend | `rayon`/pool de hilos con límite; en laptop limitar a N−1 hilos para no ahogar la UI |
| UI se traba en E12 pero BPM va rápido | El análisis compite con el hilo de UI o satura todos los núcleos | Bajar prioridad de hilos de análisis, limitar hilos, ceder entre lotes |
| `--disable-gpu` mejora la fluidez | Problema del driver/aceleración de la iGPU | Recortar capas compuestas, reducir overdraw; revisar actualización de driver |
| Escritorio fluido y laptop mala en *Mejor rendimiento* enchufada | Límite real de GPU/CPU del equipo | Perfil de "efectos reducidos" activable por defecto en equipos modestos |
| Laptop buena enchufada y mala a batería | Limitación por plan de energía | Documentar y ofrecer modo "Ahorro" con efectos mínimos |
| Disco con alta cola durante escaneo | Lectura de etiquetas/carátulas con demasiado paralelismo en HDD/USB | Limitar concurrencia por tipo de disco, leer solo cabeceras necesarias |
| RAM/heap/DOM crecen en E16 | Fuga de memoria o acumulación en stores | Revisar listeners, historial del deshacer, cachés sin límite |

---

## 11. Plantilla de informe (una por equipo)

Copiar, completar y pegar de vuelta en el chat junto con los JSON exportados
(`perf-<equipo>-<fecha>.json` y la salida de `perf_export_backend`).

```markdown
# Informe de rendimiento — <ESCRITORIO | LAPTOP-enchufada | LAPTOP-batería>
Fecha: ...  Commit/versión: ...  Build: release con DevTools
Ficha del equipo: (tabla de la sección 1 completada)
Set(s) probados: S / M / L  (detalles de la sección 2)

## Resumen de escenarios (mediana de 3 ejecuciones)
| ID | Set | FPS medio | Frame p95 (ms) | Tareas largas (n / máx ms) | Latencia input p95 (ms) | CPU % | RAM app (MB) | RAM WebView total (MB) | GPU 3D % | Notas |
| :-- | :-- | --: | --: | :-- | --: | --: | --: | --: | --: | :-- |
| E1 |  |  |  |  |  |  |  |  |  |  |
| E2 |  |  |  |  |  |  |  |  |  |  |
| E3 |  |  |  |  |  |  |  |  |  |  |
| ... |  |  |  |  |  |  |  |  |  |  |

## Desglose del hilo principal (E3 y E10, 5 s)
Scripting: ... ms | Rendering: ... ms | Painting: ... ms | Compositing: ... ms | Idle: ... ms

## Experimentos A/B (E3 en laptop, FPS medio / frame p95)
Referencia: ... | fx-off: ... | filter-off: ... | blur-off: ... | grad-off: ... | anim-off: ... |
pulse-off: ... | spectrum-off: ... | cover-off: ... | hover-off: ... | all-off: ...
WebView2: sin args: ... | --disable-gpu: ... | gpu-rasterization: ...

## Backend
Escaneo set L: ... archivos/s | etiquetas p50/p95: ... / ... ms | mensajes IPC: ... | bytes totales: ...
Guardado lote 100: ... s | BPM 200 pistas: ... s | CPU durante BPM: ...

## Sesión larga (E16)
| Min | RAM app | RAM WebView | Heap JS | Nodos DOM | Listeners | FPS en E3 |
| 0 | | | | | | |
| 5 | | | | | | |
| 15 | | | | | | |
| 30 | | | | | | |
Objetos que más crecen entre snapshots: ...

## Observaciones libres
(Qué se sintió lento, cuándo, patrones, capturas del Performance, etc.)
```

---

## 12. Entregables que debe producir el agente

1. Implementación de la instrumentación (sección 4) detrás de `VITE_PERF=1` y la feature `perf` de
   Cargo, **sin cambios de comportamiento** en el build normal.
2. Panel de depuración con los interruptores A/B (sección 6).
3. Un script o instrucciones breves (`PERF-RUN.md`) para generar el build de medición y ejecutar los
   escenarios.
4. Los informes JSON y la plantilla de la sección 11 completada para cada equipo, tal como los
   entrega Jordy, para analizarlos con la guía de la sección 10.
