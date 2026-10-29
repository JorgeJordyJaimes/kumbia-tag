# Hoja de Ruta: Detección de Hardware en el Asistente de Instalación (Setup Wizard)

## Contexto y Requerimiento
Por instrucción directa del usuario, la detección heurística de especificaciones de hardware (concurrencia de núcleos de CPU, memoria RAM disponible y capacidades gráficas de aceleración) **NO debe ejecutarse en tiempo de ejecución continuo dentro de la aplicación**, sino como un paso de calibración automática **durante el proceso de instalación de la APP (Setup Wizard / NSIS / WiX Toolset / MSI)**.

## Especificación para el Instalador

### 1. Momento de Ejecución
- Durante el paso final del Asistente de Instalación en Windows (pre-ejecución o en la inicialización post-descompresión del paquete de instalación).
- El instalador inspecciona los componentes del equipo mediante llamadas a la API de Windows (`GetSystemInfo`, `GlobalMemoryStatusEx`):
  - **Núcleos Lógicos de CPU:** `SYSTEM_INFO.dwNumberOfProcessors`.
  - **Memoria RAM Física Total:** `MEMORYSTATUSEX.ullTotalPhys`.
  - **GPU / Adaptador de Pantalla:** Verificación básica de acelerador de hardware Direct3D / WebView2.

### 2. Criterios de Asignación de Perfil Inicial
| Hardware Detectado | Perfil Asignado | Efectos Visuales |
| :--- | :---: | :--- |
| **PC de Alto Rendimiento:** Cores > 4 y RAM > 8 GB | `full` | Aceleración gráfica completa, desenfoques Obsidian Glass al 100%, animaciones y sombras vivas. |
| **Laptop / Equipo Modesto:** Cores ≤ 4 o RAM ≤ 8 GB | `reduced` | Fondos oscuros optimizados, renderizado de tabla ultraligero a 60 FPS sin sobrecarga térmica. |
| **Ahorro Extremo / Batería Baja:** Motion reducido o RAM ≤ 4 GB | `min` | Renderizado plano, cero transiciones, máxima eficiencia energética. |

### 3. Almacenamiento de la Calibración
El instalador escribe la clave de configuración en el archivo de preferencias del usuario o en el registro de la aplicación (`kumbiatag_fx_level = "full" | "reduced"`), de modo que al abrirse por primera vez la aplicación ya cuente con su perfil óptimo sin mostrar pantallas ni botones de rendimiento invasivos.
