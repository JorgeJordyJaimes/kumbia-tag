# Índice Maestro y Mapa de Consulta de la Documentación: KumbiaTag

> **Propósito:** Ofrecer el mapa de consulta centralizado, el índice de navegación y la tabla de fuentes principales de verdad de toda la documentación de KumbiaTag.  
> **Responde a:** ¿Dónde encuentro la información sobre cualquier aspecto del proyecto? ¿Cuál es el documento fuente principal de cada dato? ¿Cómo está estructurado el repositorio documental?  
> **Fuente principal de:** Mapa de consulta ("si buscas X, abre Y"), índice canónico y tabla de fuente principal de datos.  
> **No contiene (ver):** Los detalles específicos que viven en cada documento referenciado.  
> **Depende de:** Todos los documentos de `docs/`.  
> **Entregar a otra IA para:** Orientarse inmediatamente en el proyecto y localizar en segundos el documento adecuado para cualquier tarea.  
> **Estado:** VIGENTE · **Última revisión:** 2026-12-06 · **Describe la versión:** v0.9.0

---

## 1. 🗺️ Mapa de Consulta Rápida ("Si buscas X, abre Y")

| Si buscas información sobre… | Abre este documento |
| :--- | :--- |
| **Visión, misión, qué es KumbiaTag y a quién está dirigido** | [`01-proyecto/presentacion.md`](./01-proyecto/presentacion.md) |
| **Definición de un término fonográfico, musical o técnico** | [`01-proyecto/glosario.md`](./01-proyecto/glosario.md) |
| **Invariantes del dominio y las 5 vertientes de la cumbia peruana** | [`01-proyecto/dominio.md`](./01-proyecto/dominio.md) |
| **Estructura canónica de carpetas y protocolo de catalogación para IA** | [`01-proyecto/catalogacion-y-metodologia.md`](./01-proyecto/catalogacion-y-metodologia.md) |
| **Requisitos funcionales (`RF`) y no funcionales (`RNF`) verificables** | [`02-requisitos/requisitos.md`](./02-requisitos/requisitos.md) |
| **Atajos de teclado, casos de uso y flujos de trabajo paso a paso** | [`02-requisitos/flujos-de-usuario.md`](./02-requisitos/flujos-de-usuario.md) |
| **Arquitectura de software, modelo Tokio/Rayon y motor Web Audio** | [`03-arquitectura/arquitectura.md`](./03-arquitectura/arquitectura.md) |
| **Mapeo técnico de campos a tags físicos (ID3, Vorbis, MP4, WMA)** | [`03-arquitectura/modelo-de-datos.md`](./03-arquitectura/modelo-de-datos.md) |
| **Comandos (`invoke`) y eventos en streaming (`emit`) de Tauri v2** | [`03-arquitectura/interfaces.md`](./03-arquitectura/interfaces.md) |
| **Formatos de audio soportados, códecs y adaptadores nativos** | [`03-arquitectura/formatos-soportados.md`](./03-arquitectura/formatos-soportados.md) |
| **Perfiles de hardware (`FULL`, `REDUCED`, `MIN`) y auto-detección** | [`03-arquitectura/perfiles-de-hardware.md`](./03-arquitectura/perfiles-de-hardware.md) |
| **Registro de decisiones técnicas y de producto (`DEC-001` a `DEC-020`)** | [`03-arquitectura/decisiones.md`](./03-arquitectura/decisiones.md) |
| **Paleta de colores, tokens de diseño y lenguaje Obsidian Glass** | [`04-diseno/sistema-visual.md`](./04-diseno/sistema-visual.md) |
| **Composición de pantallas, consola MusicBee y modales interactivos** | [`04-diseno/pantallas.md`](./04-diseno/pantallas.md) |
| **Instalación de C++, Rust, Node.js y comandos de ejecución local** | [`05-entorno-y-operacion/instalacion-y-entorno.md`](./05-entorno-y-operacion/instalacion-y-entorno.md) |
| **Estrategia del instalador asistido (Wizard) y portabilidad** | [`05-entorno-y-operacion/despliegue.md`](./05-entorno-y-operacion/despliegue.md) |
| **Estrategia de pruebas automatizadas y recetas de verificación** | [`06-calidad/pruebas.md`](./06-calidad/pruebas.md) |
| **Protocolo de medición de FPS, escenarios de test y telemetría** | [`06-calidad/rendimiento.md`](./06-calidad/rendimiento.md) |
| **Evidencias inmutables de benchmarking en PC de escritorio y laptop** | [`06-calidad/registro-mediciones/`](./06-calidad/registro-mediciones/) |
| **Política de escritura en disco, protección de archivos y privacidad** | [`06-calidad/seguridad-y-datos.md`](./06-calidad/seguridad-y-datos.md) |
| **Reglas de Git, ciclo atómico y Conventional Commits en español** | [`07-gestion/git.md`](./07-gestion/git.md) |
| **Hoja de ruta, hitos completados y capacidades planificadas** | [`07-gestion/roadmap.md`](./07-gestion/roadmap.md) |
| **Backlog de recomendaciones de producto y su estado** | [`07-gestion/backlog-producto.md`](./07-gestion/backlog-producto.md) |
| **Historial cronológico de cambios de la aplicación y documentación** | [`07-gestion/changelog.md`](./07-gestion/changelog.md) |
| **Compañero externo de letras (borradores `.lrc` con Whisper/Demucs)** | [`../tools/lyrics-companion/README.md`](../tools/lyrics-companion/README.md) · diseño en [`superpowers/specs/2026-12-19-companion-transcripcion-letras-diseno.md`](./superpowers/specs/2026-12-19-companion-transcripcion-letras-diseno.md) |
| **Deuda técnica (`TD`), riesgos (`RIE`) y pendientes (`PEND`)** | [`07-gestion/problemas-conocidos.md`](./07-gestion/problemas-conocidos.md) |
| **Skills de OpenCode para agentes que trabajan en el proyecto** | [`07-gestion/catalogo-skills.md`](./07-gestion/catalogo-skills.md) |
| **Reglas vinculantes de interacción del asistente de IA** | [`../AGENTS.md`](../AGENTS.md) |

---

## 2. 🗂️ Árbol Canónico de la Documentación

```text
docs/
├── README.md                                # Índice maestro y mapa de consulta
├── _sistema/                                # Sistema documental v1.0 (solo lectura)
├── 01-proyecto/
│   ├── presentacion.md                     # Visión general, misión y público objetivo
│   ├── glosario.md                         # Términos del dominio fonográfico y técnico
│   ├── dominio.md                          # Invariantes INV y 5 vertientes de cumbia
│   └── catalogacion-y-metodologia.md       # Metodología de soporte físico e ingesta
├── 02-requisitos/
│   ├── requisitos.md                       # Requisitos funcionales y no funcionales
│   └── flujos-de-usuario.md                # Casos de uso y matriz de atajos de teclado
├── 03-arquitectura/
│   ├── arquitectura.md                     # Capas, concurrencia Tokio/Rayon, árbol de código
│   ├── modelo-de-datos.md                  # AudioMetadata y mapeo de tags
│   ├── interfaces.md                       # Contrato IPC de comandos y eventos Tauri
│   ├── formatos-soportados.md              # Matriz real de formatos, códecs y adaptadores
│   ├── perfiles-de-hardware.md             # Perfiles Full/Reduced/Min y auto-detección
│   └── decisiones.md                       # Registro canónico DEC-001 a DEC-012
├── 04-diseno/
│   ├── sistema-visual.md                   # Tokens, Obsidian Glass y paleta cromática
│   └── pantallas.md                        # Vistas de trabajo, consola MusicBee y modales
├── 05-entorno-y-operacion/
│   ├── instalacion-y-entorno.md            # Toolchain Windows (C++, Rust, Node)
│   └── despliegue.md                       # Estrategia de instalador asistido
├── 06-calidad/
│   ├── pruebas.md                          # Plan de testing y recetas de verificación
│   ├── rendimiento.md                      # Protocolo de FPS, memoria y benchmarks
│   ├── seguridad-y-datos.md                # Escritura física atómica y privacidad
│   └── registro-mediciones/                # Evidencias inmutables de hardware
│       ├── bitacora-laptops.md
│       ├── bitacora-pc-escritorio.md
│       └── datos-crudos/
└── 07-gestion/
    ├── git.md                              # Ciclo atómico y Conventional Commits
    ├── roadmap.md                          # Hitos de desarrollo y plan futuro
    ├── backlog-producto.md                 # Recomendaciones de producto y estado
    ├── changelog.md                        # Historial cronológico de versiones
    ├── problemas-conocidos.md              # Deuda técnica, riesgos y pendientes
    └── catalogo-skills.md                  # Catálogo de skills de OpenCode del proyecto
```

---

## 3. 🎯 Matriz de Fuente Principal de Verdad (Anti-Duplicados)

Para cumplir la **Regla R2 (Una fuente principal por dato)**, cada dato técnico vive exclusivamente en su documento propietario:

| Tipo de Dato | Fuente Principal Exclusiva | Regla para los demás documentos |
| :--- | :--- | :--- |
| **Definición de conceptos del dominio** | [`01-proyecto/glosario.md`](./01-proyecto/glosario.md) | Enlazar; no redefinir. |
| **Leyes e invariantes fonográficas** | [`01-proyecto/dominio.md`](./01-proyecto/dominio.md) | Citar por ID (`INV-NNN`). |
| **Requisitos y criterios de aceptación** | [`02-requisitos/requisitos.md`](./02-requisitos/requisitos.md) | Citar por ID (`RF-NNN`, `RNF-NNN`). |
| **Atajos de teclado del software** | [`02-requisitos/flujos-de-usuario.md`](./02-requisitos/flujos-de-usuario.md) | Consultar la matriz única. |
| **Arquitectura de concurrencia y flujo** | [`03-arquitectura/arquitectura.md`](./03-arquitectura/arquitectura.md) | Diagrama canónico y árbol de código. |
| **Mapeo de tags por contenedor** | [`03-arquitectura/modelo-de-datos.md`](./03-arquitectura/modelo-de-datos.md) | Tabla comparativa oficial. |
| **Comandos y eventos Tauri v2** | [`03-arquitectura/interfaces.md`](./03-arquitectura/interfaces.md) | Contrato único de IPC. |
| **Formatos y códecs aceptados** | [`03-arquitectura/formatos-soportados.md`](./03-arquitectura/formatos-soportados.md) | Matriz oficial de soporte real. |
| **Decisiones técnicas y justificación** | [`03-arquitectura/decisiones.md`](./03-arquitectura/decisiones.md) | Citar por ID (`DEC-NNN`). |
| **Tokens de color y diseño visual** | [`04-diseno/sistema-visual.md`](./04-diseno/sistema-visual.md) | Paleta hexadecimal oficial. |
| **Instalación y comandos de terminal** | [`05-entorno-y-operacion/instalacion-y-entorno.md`](./05-entorno-y-operacion/instalacion-y-entorno.md) | Comandos ejecutables verificados. |
| **Escenarios y umbrales de FPS** | [`06-calidad/rendimiento.md`](./06-calidad/rendimiento.md) | Protocolo cuantitativo medible. |
| **Flujo de commits y reglas Git** | [`07-gestion/git.md`](./07-gestion/git.md) | Flujo operativo obligatorio. |
| **Deuda técnica y problemas conocidos** | [`07-gestion/problemas-conocidos.md`](./07-gestion/problemas-conocidos.md) | Citar por ID (`TD-NNN`, `RIE-NNN`). |
| **Skills de OpenCode y su activación** | [`07-gestion/catalogo-skills.md`](./07-gestion/catalogo-skills.md) | Catálogo único de skills del proyecto. |
| **Directivas del agente de IA** | [`../AGENTS.md`](../AGENTS.md) | Reglas vinculantes directas. |

---

## 4. Actualizar cuando

- Se agregue, renombre o elimine cualquier documento dentro de `docs/`.
- Cambie la estructura de carpetas de la documentación.
- Se identifique una nueva pregunta recurrente para el mapa de consulta.
