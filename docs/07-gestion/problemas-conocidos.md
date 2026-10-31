# Registro de Problemas Conocidos, Deuda Técnica y Riesgos

> **Propósito:** Documentar la deuda técnica acumulada, los problemas identificados, los riesgos operativos y los pendientes abiertos en KumbiaTag.  
> **Responde a:** ¿Qué limitaciones conocidas tiene el sistema hoy? ¿Qué compromisos de deuda técnica existen? ¿Qué riesgos técnicos se han identificado?  
> **Fuente principal de:** Deuda técnica (`TD-NNN`), riesgos (`RIE-NNN`) y pendientes abiertos con el propietario (`PEND-NNN`).  
> **No contiene (ver):** Hitos y roadmap → [07-gestion/roadmap.md](./roadmap.md); Decisiones arquitectónicas tomadas → [03-arquitectura/decisiones.md](../03-arquitectura/decisiones.md).  
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md), [03-arquitectura/decisiones.md](../03-arquitectura/decisiones.md).  
> **Entregar a otra IA para:** Evaluar el impacto antes de realizar cambios en áreas con deuda técnica o resolver problemas conocidos sin repetir errores pasados.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## 1. 🛠️ Deuda Técnica Registrada (`TD-NNN`)

| ID | Título y Descripción | Impacto / Estado | Decisión Relacionada |
| :--- | :--- | :--- | :--- |
| **`TD-001`** | **Reimplementación de Visor de Letras (Karaoke) Nativo Ultraliviano**<br>La funcionalidad interactiva de letras sincronizadas con scroll reactivo fue retirada de la interfaz principal tras comprobar que saturaba la GPU y causaba congelamientos en el PC. La deuda consiste en diseñar un motor de letras en Rust/WebAssembly que renderice con coste cero para la CPU. | **Bajo** (Las letras se preservan y editan de forma estática en las etiquetas de los archivos; solo falta el visor animado). | [`DEC-003`](../03-arquitectura/decisiones.md) |
| **`TD-002`** | **Normalización de Rutas sin Letra de Volumen en Windows**<br>Actualmente el remapeo de rutas asume letras de unidad (`C:`, `D:`, `F:`). Las rutas UNC de red (`\\servidor\musica`) no están probadas formalmente para escaneo recursivo. | **Bajo** (El software está destinado a discos locales y unidades USB). | [`INV-001`](../01-proyecto/dominio.md) |

---

## 2. ⚠️ Riesgos Técnicos Identificados (`RIE-NNN`)

| ID | Riesgo Identificado | Probabilidad / Impacto | Estrategia de Mitigación Implementada |
| :--- | :--- | :---: | :--- |
| **`RIE-001`** | **Cuello de Botella Físico en Discos USB Mecánicos de 5400 RPM**<br>Al leer o guardar carátulas de alta resolución en un disco mecánico externo conectado por USB, el cabezal físico sufre contención si múltiples hilos solicitan acceso simultáneo (*head thrashing*). | **Alta probabilidad / Medio impacto** | Lectura bajo demanda de carátulas solo para las filas visibles y optimización de escritura en lotes secuenciales. |
| **`RIE-002`** | **Actualizaciones del WebView2 Runtime de Windows**<br>Cambios automáticos en el motor WebView2 del sistema operativo podrían modificar políticas de códecs o permisos del protocolo de assets. | **Baja probabilidad / Alto impacto** | Implementada estrategia de carga en dos fases con fallback binario mediante `@tauri-apps/plugin-fs`. |

---

## 3. ⏳ Pendientes Abiertos con el Propietario (`PEND-NNN`)

| ID | Pendiente que Requiere Definición | Impacto en el Proyecto |
| :--- | :--- | :--- |
| **`PEND-001`** | **Iconos Finales y Formato de Instalador**<br>Definir si para el Hito 3 se prefiere instalador estándar `.msi` (Windows Installer) o `.exe` asistido por NSIS con asistente gráfico personalizado. | Requerido únicamente cuando se cierre la fase de desarrollo de funcionalidades y se inicie la preparación de distribución. |

---

## 4. Actualizar cuando

- Se resuelva una deuda técnica registrada (eliminar o marcar como resuelta).
- Se detecte un nuevo riesgo de arquitectura o problema conocido.
- El propietario defina o cierre un pendiente abierto (`PEND-NNN`).
