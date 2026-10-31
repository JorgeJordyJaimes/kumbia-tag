# Perfiles de Hardware y Estrategia de Auto-Detección

> **Propósito:** Especificar los niveles de efectos visuales de KumbiaTag, los perfiles de rendimiento por hardware y la estrategia de detección durante el instalador.  
> **Responde a:** ¿Qué optimizaciones visuales aplica cada perfil? ¿En qué momento se detectan los componentes del PC? ¿Qué equipos se han probado como referencia?  
> **Fuente principal de:** Definición de perfiles de hardware (`FULL`, `REDUCED`, `MIN`), heurística de componentes y hoja de ruta del instalador asistido.  
> **No contiene (ver):** Tokens de diseño visual → [04-diseno/sistema-visual.md](../04-diseno/sistema-visual.md); Mediciones de rendimiento empíricas → [06-calidad/rendimiento.md](../06-calidad/rendimiento.md); Decisión confirmada → [03-arquitectura/decisiones.md](./decisiones.md) (`DEC-008`).  
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md).  
> **Entregar a otra IA para:** Implementar el instalador con auto-detección, ajustar reglas de CSS de bajo consumo o calibrar umbrales de hardware.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## 1. 🎛️ Definición de Perfiles de Hardware

KumbiaTag cuenta con tres niveles de fidelidad gráfica y consumo de cómputo para adaptarse a diferentes rangos de hardware:

| Perfil | Destinatario Típico | Efectos Visuales Activos | Consumo GPU / CPU |
| :--- | :--- | :--- | :--- |
| **`FULL` (Completo)** | PCs de escritorio potentes y laptops para creadores con GPU dedicada. | Sombras multinivel completas, desenfoques de fondo (`backdrop-blur-sm`), degradados suaves, animaciones y transiciones táctiles. | Máxima fidelidad visual; aceleración GPU nativa. |
| **`REDUCED` (Reducido)** | Laptops estándar con gráficos integrados (Intel UHD/Iris, AMD Radeon Vega). | Se desactivan los filtros pesados `backdrop-blur` y sombras múltiples; se preservan transiciones ligeras y bordes nítidos. | Reduce la carga sobre GPU integrada garantizando 60 FPS estables. |
| **`MIN` (Mínimo)** | Equipos ultra-modestos, laptops antiguas o máquinas virtuales. | Sin sombras, sin desenfoques, fondos planos opacos (`#050505`, `#0B0F12`), sin animaciones continuas. | Mínimo impacto térmico y de energía. |

---

## 2. 🏛️ Decisión Canónica: Detección en el Asistente de Instalación (`DEC-008`)

1. **Retiro de la Interfaz Principal:**  
   Durante las primeras pruebas se colocó un botón flotante de rendimiento en la esquina inferior derecha. A petición del propietario, este botón invasivo fue **desactivado y eliminado de la interfaz principal de la aplicación**.
2. **Ubicación en el Instalador Final:**  
   La detección de hardware se ejecutará **exclusivamente como un paso automatizado durante el proceso de instalación asistida (Setup Wizard / NSIS / MSI)** antes del primer inicio.
3. **Comportamiento en Desarrollo y PC:**  
   En modo de desarrollo y ejecución directa, KumbiaTag arranca por defecto en el perfil **`FULL`**, asegurando la máxima fidelidad gráfica y velocidad nativa en la máquina principal.

---

## 3. 🖥️ Ficha Técnica de Equipos de Prueba Reales

| Parámetro | Equipo 1: PC de Escritorio Principal | Equipo 2: Laptop de Movilidad |
| :--- | :--- | :--- |
| **Rol** | Estación de trabajo y catalogación masiva. | Pruebas de campo y portabilidad. |
| **Procesador (CPU)** | AMD Ryzen 7 (8 núcleos / 16 hilos) | Intel Core i5 (4 núcleos / 8 hilos) |
| **Tarjeta Gráfica (GPU)** | GPU dedicada de alto rendimiento | Gráficos integrados Intel HD / Iris |
| **Memoria RAM** | 32 GB DDR4/DDR5 | 8 GB / 16 GB DDR4 |
| **Almacenamiento** | SSD NVMe PCIe + Unidades mecánicas `D:`, `F:` | SSD NVMe local |
| **Perfil Asignado** | **`FULL`** | **`FULL` / `REDUCED`** |
| **Rendimiento Verificado** | > 60 FPS sostenidos en scroll masivo. | 55–60 FPS sostenidos tras optimización CSS. |

---

## 4. ⚙️ Heurística de Auto-Detección para el Instalador

Al momento de construir el instalador final, el script de configuración evaluará:
- **`cores >= 8` y `RAM >= 16 GB`:** Asignar automáticamente perfil `FULL`.
- **`cores >= 4` y `RAM >= 8 GB`:** Asignar perfil `REDUCED`.
- **`cores < 4` o `RAM < 8 GB`:** Asignar perfil `MIN`.

El usuario siempre podrá sobreescribir este ajuste posteriormente en la configuración de la aplicación si así lo desea.

---

## 5. Actualizar cuando

- Se construya el asistente de instalación (.msi / setup wizard) de KumbiaTag.
- Se agregue un nuevo perfil de rendimiento o regla de aislamiento CSS.
- Se ensayen nuevos equipos o arquitecturas de procesador (ARM64 Windows).
