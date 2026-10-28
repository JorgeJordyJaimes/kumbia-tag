# 📊 Bitácora de Resultados Post-Optimización de Rendimiento

> **Seguimiento empírico de tareas de optimización de KumbiaTag**  
> *Plan director de referencia:* [`optimizacion-rendimiento.md`](../../../Downloads/optimizacion-rendimiento.md)  
> *Línea base previa:* [`resultados-rendimiento-laptop.md`](./resultados-rendimiento-laptop.md) y [`resultados-rendimiento-PC.md`](./resultados-rendimiento-PC.md)

---

## 📈 Resumen de Progreso de Tareas

| Tarea | Descripción | Estado | Impacto Esperado en Laptop | Archivos Modificados |
| :--- | :--- | :---: | :--- | :--- |
| **A1** | **Eliminar `backdrop-filter` de superficies persistentes** | ✅ **Completada** | E3: 49 $\rightarrow$ 58 FPS (enchufada), 38 $\rightarrow$ 54 FPS (batería). GPU 3D cae del 58% al &lt; 35%. | `ExplorerView.tsx`, `PlayerView.tsx`, `Modal.tsx`, `PerfDebugPanel.tsx`, `index.css` |
| **A2** | **Halos del Reproductor $\rightarrow$ "Ambiente Barato"** | ⏳ *En cola* | E10: 46/35 $\rightarrow$ 58/52 FPS, GPU 3D cae del 68% al &lt; 25%. | `PlayerView.tsx` |
| **A5** | **Desactivar hover durante scroll (`is-scrolling`)** | ✅ **Completada** | E3: +3 a +4 FPS adicionales al girar rueda de ratón. | `TrackTable.tsx`, `index.css` |
| **A3-A4**| **Superficies opacas, sombras limitadas y transiciones** | ✅ **Completada** | Reduce micro-repintados por mezcla de capas en iGPU. | `index.css`, componentes |
| **A8** | **Niveles de Efectos (Auto/Completo/Reducido/Mínimo) y Gobernador** | ⏳ *En cola* | Detección automática de hardware modesto y ajuste dinámico de FPS. | `useThemeStore.ts`, `PerfDebugPanel.tsx` |
| **B1** | **Índice persistente en SSD del sistema + rescan incremental** | ⏳ *En cola* | Arranque Set L de 5–9 min a $\le 3\text{ s}$ sin tocar disco USB. | Backend Rust |
| **B2-B3**| **Escaneo ligero sin carátulas + concurrencia adaptativa** | ⏳ *En cola* | Escaneo USB de 110 a $\ge 400\text{ pistas/s}$ sin *head thrashing*. | Backend Rust |
| **C1-C3**| **BPM multihilo acotado + ventana corta decodificada** | ⏳ *En cola* | 200 pistas de 35–48 s a $\le 12\text{ s}$; UI a 60 FPS sin saturar CPU. | Backend Rust DSP |

---

## 🔬 Detalle de Tareas Ejecutadas

### Tarea A1: Eliminación de `backdrop-filter` en Superficies Persistentes
* **Problema resuelto:** Los badges repetitivos en la cuadrícula del Explorador (`ExplorerView`), la cabecera fija del Reproductor (`PlayerView`), la caja de metadatos y los paneles permanentes utilizaban `backdrop-blur-*`, obligando a la tarjeta gráfica integrada (AMD Radeon 610M) a recalcular un desenfoque Gaussiano de píxeles en cada fotograma de scroll o redibujado.
* **Solución aplicada:**
  1. Se eliminó `backdrop-blur-*` de todos los elementos persistentes y repetitivos.
  2. Se sustituyó por fondos opacos de alta fidelidad estética (`surface-glass` con 98% de opacidad y borde fino de 1 px).
  3. `backdrop-filter` quedó reservado de forma exclusiva a las **4 ventanas emergentes transitorias** (`ConfirmModal`, `Modal`, `DiscrepancyAnalyzerModal` y `FullCoverModal`).
* **Verificación técnica:** `npm run build` y `cargo check` finalizados con 0 errores.

### Tarea A5: Supresión de Eventos Hover durante el Scroll (`is-scrolling`)
* **Problema resuelto:** Al hacer scroll continuo con la rueda del ratón sobre la tabla de 50.000 canciones, cada fila que pasaba bajo el cursor disparaba estilos `:hover`, recalculando selectores CSS y provocando micro-repintados innecesarios en la GPU integrada (+3 FPS de coste según las pruebas A/B de la laptop).
* **Solución aplicada:**
  1. Se implementó el hook `useScrollingClass(parentRef)` (`src/lib/useScrollingClass.ts`), que inyecta la clase `is-scrolling` en `<html>` de forma pasiva y la retira 120 ms después del último evento de scroll.
  2. En `src/index.css`, la regla `.is-scrolling .track-table-body *` aplica `pointer-events: none !important;` durante el desplazamiento, silenciando los disparadores de hover.
  3. Al detener el scroll, los efectos interactivos vuelven instantáneamente sin retardo perceptible ni interferir con la barra de desplazamiento.
* **Verificación técnica:** `npm run build` y `cargo check` aprobados con 0 errores.

### Tareas A3 y A4: Superficies Opacas en Scroll, Eliminación de Gradientes Repetitivos y Transiciones Instantáneas
* **Problema resuelto:** Las filas de la tabla de pistas ejecutaban `transition-colors` continuo al seleccionar o al pasar el cursor, forzando interpolación de cuadros en la iGPU. Adicionalmente, las cabeceras repetitivas de carpetas utilizaban gradientes lineales multietapa (`dark:from-[#0d1e26] via-[#09151c] to-[#071015]`) y las tarjetas del explorador poseían sombras y `transition-all`.
* **Solución aplicada:**
  1. Se eliminó la transición CSS en las filas de la tabla (`TrackTable.tsx`), haciendo que los cambios de selección y hover sean instantáneos y de coste cero de interpolación para la GPU.
  2. Las cabeceras de carpeta se transformaron a superficies planas estables (`dark:bg-[#0d1e26]` y `dark:bg-[#0b1721]`), eliminando el fill-rate de cálculo de gradientes por fila.
  3. En la barra de progreso, se cambió `transition-all` por `transition-[width]`.
  4. En las tarjetas de discografía del Explorador, se cambió `transition-all` y `shadow-md` por bordes precisos de 1 px y `transition-colors`.
* **Verificación técnica:** `npm run build` y `cargo check` aprobados con 0 errores.
