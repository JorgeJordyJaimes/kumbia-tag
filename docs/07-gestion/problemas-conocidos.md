# Registro de Problemas Conocidos, Deuda Técnica y Riesgos

> **Propósito:** Documentar la deuda técnica acumulada, los problemas identificados, los riesgos operativos y los pendientes abiertos en KumbiaTag.  
> **Responde a:** ¿Qué limitaciones conocidas tiene el sistema hoy? ¿Qué compromisos de deuda técnica existen? ¿Qué riesgos técnicos se han identificado?  
> **Fuente principal de:** Deuda técnica (`TD-NNN`), riesgos (`RIE-NNN`) y pendientes abiertos con el propietario (`PEND-NNN`).  
> **No contiene (ver):** Hitos y roadmap → [07-gestion/roadmap.md](./roadmap.md); Decisiones arquitectónicas tomadas → [03-arquitectura/decisiones.md](../03-arquitectura/decisiones.md).  
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md), [03-arquitectura/decisiones.md](../03-arquitectura/decisiones.md).  
> **Entregar a otra IA para:** Evaluar el impacto antes de realizar cambios en áreas con deuda técnica o resolver problemas conocidos sin repetir errores pasados.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.3.1  

---

## 1. 🛠️ Deuda Técnica Registrada (`TD-NNN`)

| ID | Título y Descripción | Impacto / Estado | Decisión Relacionada |
| :--- | :--- | :--- | :--- |
| **`TD-001`** | **Reimplementación de Visor de Letras (Karaoke) Nativo Ultraliviano**<br>Motor de letras sincronizadas con scroll reactivo GPU `translate3d`, búsqueda binaria $O(\log N)$ sobre eventos de audio nativos y modo estudio Tap-to-Sync con barra espaciadora. | **RESUELTO** (Implementado en v0.3.0 sin sobrecarga de CPU ni bucles intensivos). | [`DEC-003`](../03-arquitectura/decisiones.md) |
| **`TD-002`** | **Normalización de Rutas sin Letra de Volumen en Windows**<br>Actualmente el remapeo de rutas asume letras de unidad (`C:`, `D:`, `F:`). Las rutas UNC de red (`\\servidor\musica`) no están probadas formalmente para escaneo recursivo. | **Bajo** (El software está destinado a discos locales y unidades USB). | [`INV-001`](../01-proyecto/dominio.md) |
| **`TD-003`** | **OGG y Opus sin Adaptador de Escritura**<br>El escáner y la allowlist de seguridad aceptan `.ogg` y `.opus`, pero `TagRepositoryRegistry` solo registra adaptadores ID3, FLAC, MP4 y WMA. La lectura cae en el fallback sin etiquetas y `save_tracks_metadata` devuelve «No tag adapter found». | **Medio** (La UI puede prometer un formato que no puede guardar). | [`DEC-014`](../03-arquitectura/decisiones.md) |
| **`TD-004`** | **Adaptador WMA/ASF Parcial**<br>La escritura usa un bloque ID3 embebido y cubre solo campos básicos; ignora campos fonográficos, discos y letras estructuradas. Además `.asf` no está en la allowlist IPC aunque el adaptador lo reconozca. | **Bajo/Medio** (Formato heredado, no central para la fonoteca objetivo). | [`DEC-015`](../03-arquitectura/decisiones.md) |
| **`TD-005`** | **Módulos de Red sin Uso**<br>`infrastructure/network/{musicbrainz,acoustid}.rs` y la dependencia `reqwest` no se invocan desde ningún comando registrado; `cargo check` advierte «unused dependency reqwest». | **Bajo** (Peso de compilación y superficie de dependencias). | [`DEC-016`](../03-arquitectura/decisiones.md) |
| **`TD-006`** | **Ausencia de Pruebas Automatizadas**<br>No existen archivos `*.test.*`, `*.spec.*` ni bloques `#[cfg(test)]`. La verificación es manual mediante recetas y telemetría. | **Medio** (Riesgo de regresión en refactorizaciones). | [`pruebas.md`](../06-calidad/pruebas.md) |

---

## 2. ⚠️ Riesgos Técnicos Identificados (`RIE-NNN`)

| ID | Riesgo Identificado | Probabilidad / Impacto | Estrategia de Mitigación Implementada |
| :--- | :--- | :---: | :--- |
| **`RIE-001`** | **Cuello de Botella Físico en Discos USB Mecánicos de 5400 RPM**<br>Al leer o guardar carátulas de alta resolución en un disco mecánico externo conectado por USB, el cabezal físico sufre contención si múltiples hilos solicitan acceso simultáneo (*head thrashing*). | **Alta probabilidad / Medio impacto** | Lectura bajo demanda de carátulas solo para las filas visibles y optimización de escritura en lotes secuenciales. |
| **`RIE-002`** | **Actualizaciones del WebView2 Runtime de Windows**<br>Cambios automáticos en el motor WebView2 del sistema operativo podrían modificar políticas de códecs o permisos del protocolo de assets. | **Baja probabilidad / Alto impacto** | Implementada estrategia de carga en dos fases con fallback binario mediante `@tauri-apps/plugin-fs`. |
| **`RIE-003`** | **Deriva entre Documentación y Código**<br>La documentación puede declarar comandos, versiones o capacidades que el código ya no ofrece (ocurrió con el contrato IPC, React 19 vs 18 y la matriz de formatos). | **Media probabilidad / Medio impacto** | Verificación textual de comandos, versiones y adaptadores antes de cada entrega; `interfaces.md` y `formatos-soportados.md` como fuentes únicas. |

---

## 3. ⏳ Pendientes Abiertos con el Propietario (`PEND-NNN`)

| ID | Pendiente que Requiere Definición | Impacto en el Proyecto |
| :--- | :--- | :--- |
| **`PEND-001`** | **Iconos Finales y Formato de Instalador**<br>Definir si para el Hito 3 se prefiere instalador estándar `.msi` (Windows Installer) o `.exe` asistido por NSIS con asistente gráfico personalizado. | Requerido únicamente cuando se cierre la fase de desarrollo de funcionalidades y se inicie la preparación de distribución. |
| **`PEND-002`** | **Alcance Definitivo de OGG y Opus**<br>Decidir si se implementa un adaptador de escritura (por ejemplo con `lofty`) o si ambos formatos se retiran de la allowlist y se documentan como solo lectura. | Afecta a `TD-003`, a la matriz de formatos y a la promesa de la UI. |
| **`PEND-003`** | **Alcance Definitivo de WMA/ASF**<br>Decidir si se completa el adaptador ASF (campos fonográficos, discos, letras) o si se declara explícitamente como soporte básico de solo lectura/escritura limitada. | Afecta a `TD-004` y a la matriz de formatos. |
| **`PEND-004`** | **Módulos de Red MusicBrainz/AcoustID**<br>Decidir si se activan como funciones de enriquecimiento o se retiran junto con `reqwest` para reducir dependencias. | Afecta a `TD-005` y al tamaño del binario. |

---

## 4. Actualizar cuando

- Se resuelva una deuda técnica registrada (eliminar o marcar como resuelta).
- Se detecte un nuevo riesgo de arquitectura o problema conocido.
- El propietario defina o cierre un pendiente abierto (`PEND-NNN`).
