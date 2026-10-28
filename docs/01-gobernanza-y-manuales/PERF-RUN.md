# 🚀 Manual Operativo de Medición de Rendimiento (`PERF-RUN`)

> **Guía práctica para ejecutar el protocolo de telemetría y aislamiento de cuellos de botella en KumbiaTag (Escritorio vs. Laptop).**  
> Basado en el protocolo canónico: [`protocolo-medicion-rendimiento.md`](../02-arquitectura-tecnica/protocolo-medicion-rendimiento.md).

---

## 1. ⚙️ Preparación del Entorno

Para evitar falsear las métricas de rendimiento con el modo desarrollo de React (doble render de StrictMode y código sin minificar), **las mediciones deben ejecutarse en build de release con herramientas de diagnóstico activadas**:

### Opción A: Build de Release con DevTools y Profiler (Recomendado)
Genera el binario ejecutable optimizado con acceso completo al inspector web (`F12` / clic derecho) y al panel de rendimiento:

```powershell
$env:VITE_PERF="1"
npm run tauri build -- --debug
```
El ejecutable resultante se ubicará en:
`src-tauri/target/debug/kumbia-tag.exe` (o `release` según la configuración de Cargo).

### Opción B: Modo Desarrollo con Telemetría (Pruebas Rápidas)
Si deseas validar la instrumentación o probar escenarios inmediatos:
```powershell
$env:VITE_PERF="1"
npm run tauri dev
```

---

## 2. 🎛️ Control del Panel de Depuración (`Ctrl+Shift+P`)

El panel de telemetría integrado (**KUMBIA-PERF // PROFILER**) se encuentra disponible de forma flotante o mediante el atajo de teclado:

* **Atajo Global:** Presiona `Ctrl + Shift + P` en cualquier pantalla para abrir o cerrar el panel.
* **Badge Flotante:** En la esquina inferior derecha aparece una píldora con los FPS en tiempo real que también abre el panel al hacer clic.

### Métricas en Vivo mostradas en el Panel:
1. **FPS y Percentiles de Frame Time:** Medición a través de un anillo circular de 600 fotogramas (`requestAnimationFrame`), reportando la fluidez actual, $p50$, $p95$, $p99$ y el porcentaje de fotogramas que caen por debajo de 60 FPS ($>16.7\text{ ms}$) o 30 FPS ($>33.3\text{ ms}$).
2. **Tareas Largas (*Long Tasks*):** Detectadas mediante `PerformanceObserver` para cualquier bloqueo del hilo principal superior a $50\text{ ms}$.
3. **Memoria Heap de JavaScript:** Consumo real en megabytes de la memoria JS del motor WebView2.

---

## 3. 🧪 Experimentos A/B para Aislar Cuellos de Botella (Especial Laptop)

En equipos con gráficos integrados (iGPU) o energía limitada, utiliza los botones del panel para desactivar efectos visuales y determinar de inmediato qué capa consume recursos:

| Interruptor | Efecto Técnico en el DOM | Diagnóstico si recupera FPS |
| :--- | :--- | :--- |
| **`fx-off`** | Desactiva `box-shadow` y `text-shadow`. | El coste de pintado de sombras en tarjetas y modales satura la GPU. |
| **`filter-off`** | Desactiva `filter: drop-shadow(...)`. | Los filtros SVG/CSS en iconos y textos consumen fill-rate. |
| **`blur-off`** | Desactiva `backdrop-filter: blur(...)` y halos difusos. | El remuestreo de desenfoque en tiempo real es el cuello de botella más común en iGPUs. |
| **`grad-off`** | Reemplaza gradientes lineales por fondos planos. | El rasterizado de múltiples paradas de color ralentiza el scroll. |
| **`anim-off`** | Desactiva transiciones y animaciones CSS. | Las transiciones continuas provocan recálculos de composición innecesarios. |
| **`hover-off`** | Desactiva efectos `:hover` en las filas de la tabla. | El movimiento del cursor dispara repintados continuos al navegar. |
| **`ALL-OFF`** | **Línea base mínima:** Desactiva todos los efectos visuales a la vez. | Si con `ALL-OFF` no alcanza $\ge 55\text{ FPS}$, la causa está en JavaScript/DOM/IPC y no en el diseño. |

---

## 4. 📋 Protocolo de Ejecución de Escenarios (E1 a E16)

> **⚠️ Consideración Clave sobre Almacenamiento (Disco Extraíble USB F:\):**  
> Si tu biblioteca se encuentra en un **disco extraíble USB mecánico** (como `F:\Musica` en el disco TOSHIBA 5400 RPM):  
> - **Fase I/O-Bound (Lectura y Escritura):** Durante el escaneo inicial (**E2**) y el guardado de etiquetas (**E11**), los tiempos dependerán de la velocidad física de la aguja del disco y del bus USB (unas 110-190 canciones/segundo vs 1.600 en NVMe).  
> - **Fase Render/GPU-Bound (Navegación e Interfaz):** Durante el scroll (**E3**), búsqueda (**E5**), ordenamiento (**E6**) y reproducción (**E10**), las canciones ya están en la memoria RAM. Si la app se traba aquí en la laptop, **la causa es la pantalla/GPU o re-renders de React, no el disco USB**.  
> Por tanto, en la laptop realiza la prueba con el disco `F:\` conectado tanto **enchufada** como **a batería** para comprobar si el plan de energía estrangula el puerto USB o la iGPU.

Ejecuta cada escenario 3 veces sobre el set de prueba (**Set S**: ~1.000 pistas, **Set M**: ~10.000 pistas, **Set L**: biblioteca real):

1. **E1 (Arranque):** Abrir la app y medir tiempo hasta ver la tabla lista.
2. **E2 (Escaneo de Biblioteca):** Cargar la carpeta y verificar fluidez mientras ingresan los lotes de 200 canciones.
3. **E3 (Scroll Continuo):** Scroll continuo con rueda de ratón (10 s) y arrastre de scrollbar (10 s). Registrar FPS y Frame $p95$.
4. **E4 (Selección Masiva):** Clic individual, Ctrl+clic ×20, Shift+clic de 500 filas, y `Ctrl+A`.
5. **E5 (Búsqueda Reactiva):** Escribir `"cumbia"` a velocidad normal y medir latencia por tecla.
6. **E6 (Ordenamiento):** Clic en cabeceras de Título, Artista y BPM.
7. **E7 (Colapso de Carpetas):** Expandir y colapsar todas las carpetas con el botón maestro superior.
8. **E8 (Ciclos de Pestaña):** Alternar entre *Editor* $\rightarrow$ *Explorador* $\rightarrow$ *Reproductor* $\rightarrow$ *Editor*.
9. **E9 / E10 (Reproducción de Audio):** Reproducir audio durante 60 segundos con el espectro activo en Editor y en Reproductor.
10. **E11 (Edición en Inspector):** Guardar etiquetas individuales y en lote de 100 pistas.
11. **E12 (Análisis DSP de BPM):** Ejecutar análisis sobre 200 pistas mientras se hace scroll en la tabla.
12. **E13 (Navegación en Explorador):** Abrir artista con más de 10 discos y navegar por su discografía.
13. **E14 (Discrepancias):** Analizar ortografía de columnas Álbum y Sello.
14. **E15 (Cambio de Tema):** Alternar modo claro y modo oscuro 5 veces consecutivas.
15. **E16 (Sesión Larga de 30 min):** Uso continuado observando si existe fuga de memoria en el Administrador de Tareas.

---

## 5. 💾 Exportación de Resultados

1. En el panel de telemetría (`Ctrl+Shift+P`), haz clic en el botón verde **"Exportar"** para descargar el archivo `perf-<equipo>-<fecha>.json`.
2. También puedes usar **"Copiar JSON"** para pegarlo directamente en los informes de documentación.
3. En el backend de Rust, la función `perf_export_backend` registra los tiempos de escaneo, escritura de etiquetas y cálculo de BPM.
4. Vuelca los resultados finales en el archivo correspondiente:
   * **PC de Escritorio:** [`docs/02-arquitectura-tecnica/resultados-rendimiento-PC.md`](../02-arquitectura-tecnica/resultados-rendimiento-PC.md).
   * **Laptop:** [`docs/02-arquitectura-tecnica/resultados-rendimiento-laptop.md`](../02-arquitectura-tecnica/resultados-rendimiento-laptop.md).
