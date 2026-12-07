# Registro de Problemas Conocidos, Deuda Técnica y Riesgos

> **Propósito:** Documentar la deuda técnica acumulada, los problemas identificados, los riesgos operativos y los pendientes abiertos en KumbiaTag.  
> **Responde a:** ¿Qué limitaciones conocidas tiene el sistema hoy? ¿Qué compromisos de deuda técnica existen? ¿Qué riesgos técnicos se han identificado?  
> **Fuente principal de:** Deuda técnica (`TD-NNN`), riesgos (`RIE-NNN`) y pendientes abiertos con el propietario (`PEND-NNN`).  
> **No contiene (ver):** Hitos y roadmap → [07-gestion/roadmap.md](./roadmap.md); Decisiones arquitectónicas tomadas → [03-arquitectura/decisiones.md](../03-arquitectura/decisiones.md).  
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md), [03-arquitectura/decisiones.md](../03-arquitectura/decisiones.md).  
> **Entregar a otra IA para:** Evaluar el impacto antes de realizar cambios en áreas con deuda técnica o resolver problemas conocidos sin repetir errores pasados.  
> **Estado:** VIGENTE · **Última revisión:** 2026-12-06 · **Describe la versión:** v0.8.0 + ventana independiente (sin publicar)

---

## 1. 🛠️ Deuda Técnica Registrada (`TD-NNN`)

| ID | Título y Descripción | Impacto / Estado | Decisión Relacionada |
| :--- | :--- | :--- | :--- |
| **`TD-001`** | **Reimplementación de Visor de Letras (Karaoke) Nativo Ultraliviano**<br>Motor de letras sincronizadas con scroll reactivo GPU `translate3d`, búsqueda binaria $O(\log N)$ sobre eventos de audio nativos y modo estudio Tap-to-Sync con barra espaciadora. | **RESUELTO** (Implementado en v0.3.0 sin sobrecarga de CPU ni bucles intensivos). | [`DEC-003`](../03-arquitectura/decisiones.md) |
| **`TD-002`** | **Normalización de Rutas sin Letra de Volumen en Windows**<br>Actualmente el remapeo de rutas asume letras de unidad (`C:`, `D:`, `F:`). Las rutas UNC de red (`\\servidor\musica`) no están probadas formalmente para escaneo recursivo. | **Bajo** (El software está destinado a discos locales y unidades USB). | [`INV-001`](../01-proyecto/dominio.md) |
| **`TD-003`** | **OGG y Opus sin Adaptador de Escritura**<br>El escáner y la allowlist aceptaban `.ogg` y `.opus` sin adaptador real de tags. | **RESUELTO** (v0.4.0: ambos formatos se retiraron del escaneo y de la allowlist). | [`DEC-014`](../03-arquitectura/decisiones.md) |
| **`TD-004`** | **Adaptador WMA/ASF Parcial**<br>La escritura usa un bloque ID3 embebido y cubre solo campos básicos; ignora campos fonográficos, discos y letras estructuradas. | **ACEPTADO** (v0.4.0: soporte básico oficial; `.asf` añadido a la allowlist). | [`DEC-015`](../03-arquitectura/decisiones.md) |
| **`TD-005`** | **Módulos de Red sin Uso**<br>`infrastructure/network/{musicbrainz,acoustid}.rs` y `reqwest` no se usaban desde ningún comando. | **RESUELTO** (v0.4.0: módulos y dependencia retirados). | [`DEC-016`](../03-arquitectura/decisiones.md) |
| **`TD-006`** | **Ausencia de Pruebas Automatizadas**<br>No existían pruebas de lógica ni de dominio. | **RESUELTO** (v0.4.0: Vitest + `cargo test`, 37 pruebas iniciales). | [`DEC-018`](../03-arquitectura/decisiones.md) |
| **`TD-007`** | **Sesión de la ventana de calibración solo en memoria**<br>El borrador transferido a la ventana independiente vive en un `Mutex` en Rust y no se persiste en disco. Si se cierra la aplicación con cambios sin guardar, el borrador se pierde; el cierre de la ventana pide confirmación. | **ACEPTADO · CONFIRMADO (2026-12-06)** (decisión del propietario: se mantiene solo en memoria; cerrar sin guardar pierde el borrador). | [`DEC-051`](../03-arquitectura/decisiones.md) |

---

## 2. ⚠️ Riesgos Técnicos Identificados (`RIE-NNN`)

| ID | Riesgo Identificado | Probabilidad / Impacto | Estrategia de Mitigación Implementada |
| :--- | :--- | :---: | :--- |
| **`RIE-001`** | **Cuello de Botella Físico en Discos USB Mecánicos de 5400 RPM**<br>Al leer o guardar carátulas de alta resolución en un disco mecánico externo conectado por USB, el cabezal físico sufre contención si múltiples hilos solicitan acceso simultáneo (*head thrashing*). | **Alta probabilidad / Medio impacto** | Lectura bajo demanda de carátulas solo para las filas visibles y optimización de escritura en lotes secuenciales. |
| **`RIE-002`** | **Actualizaciones del WebView2 Runtime de Windows**<br>Cambios automáticos en el motor WebView2 del sistema operativo podrían modificar políticas de códecs o permisos del protocolo de assets. | **Baja probabilidad / Alto impacto** | Implementada estrategia de carga en dos fases con fallback binario mediante `@tauri-apps/plugin-fs`. |
| **`RIE-003`** | **Deriva entre Documentación y Código**<br>La documentación puede declarar comandos, versiones o capacidades que el código ya no ofrece (ocurrió con el contrato IPC, React 19 vs 18 y la matriz de formatos). | **Media probabilidad / Medio impacto** | Verificación textual de comandos, versiones y adaptadores antes de cada entrega; `interfaces.md` y `formatos-soportados.md` como fuentes únicas. |
| **`RIE-004`** | **Calibración de Estrofas sin Corpus Externo**<br>No existen `.lrc` de referencia para esta música poco conocida; las letras y timestamps los crea el propietario en la app y se guardan en los metadatos. La heurística de pausas puede cortar de más o de menos en letras manuales. | **Media probabilidad / Bajo impacto visual** | Respetar `isStanzaStart` y permitir separar estrofas con una línea en blanco en el editor; validar `groupStanzas` con las primeras letras sincronizadas del propietario. |

---

## 3. ⏳ Pendientes Abiertos con el Propietario (`PEND-NNN`)

| ID | Pendiente que Requiere Definición | Estado |
| :--- | :--- | :--- |
| **`PEND-001`** | **Instalador NSIS sin firma, asistente en español con detección de hardware**<br>Decisión tomada: NSIS, sin firma de código, para uso personal y un círculo reducido de amigos. Se implementará **solo cuando el propietario considere la aplicación “terminada”**. | **DECIDIDO · DIFERIDO** ([`DEC-019`](../03-arquitectura/decisiones.md)) |
| **`PEND-002`** | **Alcance de OGG y Opus**<br>Decisión tomada: retirarlos del escaneo y de la allowlist. | **RESUELTO** ([`DEC-014`](../03-arquitectura/decisiones.md)) |
| **`PEND-003`** | **Alcance de WMA/ASF**<br>Decisión tomada: declarar soporte básico oficial y aceptar `.asf` en la allowlist. | **RESUELTO** ([`DEC-015`](../03-arquitectura/decisiones.md)) |
| **`PEND-004`** | **Módulos de red MusicBrainz/AcoustID**<br>Decisión tomada: retirarlos junto con `reqwest`; se reevaluarán cuando exista una función real de enriquecimiento. | **RESUELTO** ([`DEC-016`](../03-arquitectura/decisiones.md)) |
| **`PEND-005`** | **Primera tanda de letras sincronizadas para calibrar `groupStanzas`**<br>Calibrado con 8 letras reales: umbral `max(2.5 × mediana, 5 s)`, tope de 6 líneas y cortes largos equilibrados. | **RESUELTO** ([`DEC-038`](../03-arquitectura/decisiones.md)) |

> No quedan pendientes abiertos no bloqueantes; el instalador sigue diferido por decisión expresa del propietario.

### 3.1. Pendientes de la Auditoría de Perfil cerrados en v0.5.0

La auditoría de [`_sistema/03-perfil-app-escritorio.md`](../_sistema/03-perfil-app-escritorio.md) usa una numeración propia. Estos cuatro hallazgos se resolvieron y no deben confundirse con el `PEND-005` de calibración de estrofas de la tabla anterior:

| ID de auditoría | Hallazgo | Resolución |
| :--- | :--- | :--- |
| **PEND-005** (perfil) | Decisiones visuales dispersas entre secciones | [`DEC-030`](../03-arquitectura/decisiones.md): contrato visual transversal en `pantallas.md` §2.4. |
| **PEND-013** (perfil) | WAV/OGG/OPUS "aceptados sin adaptador" | [`DEC-029`](../03-arquitectura/decisiones.md): WAV/AIFF usan ID3 y OGG/OPUS están retirados; no quedan extensiones huérfanas. |
| **PEND-014** (perfil) | Política de respaldo/atomicidad no documentada | [`DEC-028`](../03-arquitectura/decisiones.md): escritura in-place sin `.bak`, aislamiento y reporte por archivo. |
| **PEND-016** (perfil) | Archivos citados ausentes o rutas obsoletas | [`DEC-031`](../03-arquitectura/decisiones.md): enlaces verificados y cita histórica corregida. |

---

## 4. Actualizar cuando

- Se resuelva una deuda técnica registrada (eliminar o marcar como resuelta).
- Se detecte un nuevo riesgo de arquitectura o problema conocido.
- El propietario defina o cierre un pendiente abierto (`PEND-NNN`).
