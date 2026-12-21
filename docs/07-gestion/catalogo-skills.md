# Catálogo de Skills de OpenCode: KumbiaTag

> **Propósito:** Documentar las skills instaladas para agentes de IA que trabajan en KumbiaTag, su ubicación, cuándo se activan y cómo mantenerlas.  
> **Responde a:** ¿Qué skills existen para este proyecto? ¿Dónde viven? ¿Cómo se cargan? ¿Qué reglas implementan?  
> **Fuente principal de:** Catálogo de skills de OpenCode, IDs, rutas y criterios de mantenimiento.  
> **No contiene (ver):** Reglas de interacción generales → [`../../AGENTS.md`](../../AGENTS.md); flujo Git canónico → [`git.md`](./git.md); protocolo de rendimiento → [`../06-calidad/rendimiento.md`](../06-calidad/rendimiento.md).  
> **Depende de:** [`../../AGENTS.md`](../../AGENTS.md), [`git.md`](./git.md).  
> **Entregar a otra IA para:** Descubrir y cargar las skills correctas antes de documentar, catalogar, refactorizar o medir rendimiento.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.10.0

---

## 1. 🧠 Qué es una skill

Una skill es una instrucción reutilizable que OpenCode muestra al agente por su `description` y carga únicamente cuando la tarea la necesita. Vive en un archivo `SKILL.md` con frontmatter:

```markdown
---
name: Nombre visible
description: Cuándo debe usarse esta skill.
---

Instrucciones y flujo de trabajo.
```

En este proyecto las skills son **locales al repositorio** y se versionan con el código.

---

## 2. 📍 Ubicación y descubrimiento

```text
.opencode/skills/
├── kumbia-arquitectura/SKILL.md
├── kumbia-catalogacion/SKILL.md
├── kumbia-docs/SKILL.md
├── kumbia-git/SKILL.md
└── kumbia-performance-test/SKILL.md
```

OpenCode descubre automáticamente `.opencode/skills/` (y, por compatibilidad, `.claude/skills/` y `.agents/skills/`). El **ID** de la skill es el nombre del directorio, en kebab-case y case-sensitive.

Para una skill global del usuario, la ubicación sería `~/.config/opencode/skills/<id>/SKILL.md`. Las skills del proyecto tienen prioridad sobre las globales cuando comparten ID.

---

## 3. 📚 Catálogo de Skills del Proyecto

| ID | Nombre | Cuándo se activa | Fuente principal que aplica |
| :--- | :--- | :--- | :--- |
| **`kumbia-docs`** | KumbiaTag Docs | Auditoría, sincronización o redacción de documentación; detección de deriva docs↔código. | `docs/_sistema/00-INSTRUCCION-MAESTRA.md`, `docs/README.md` |
| **`kumbia-git`** | KumbiaTag Git | Preparar commits, registrar cambios en `[Unreleased]`, verificar build y publicar en `main`; subir versión solo a petición expresa y entonces publicar la GitHub Release. | `docs/07-gestion/git.md`, `docs/05-entorno-y-operacion/despliegue.md` |
| **`kumbia-catalogacion`** | KumbiaTag Catalogación | Catalogar, corregir o auditar metadatos fonográficos de cumbia peruana. | `docs/01-proyecto/dominio.md`, `docs/01-proyecto/catalogacion-y-metodologia.md` |
| **`kumbia-arquitectura`** | KumbiaTag Arquitectura | Refactorizar estructura, mover módulos o tocar el puente IPC. | `docs/03-arquitectura/arquitectura.md`, `docs/03-arquitectura/interfaces.md` |
| **`kumbia-performance-test`** | KumbiaTag Test de Rendimiento | Solo cuando el propietario ordena explícitamente medir rendimiento. | `docs/06-calidad/rendimiento.md` |

### 3.1. 🌍 Suite Global del Usuario

Además de las skills locales, el propietario instaló una **suite global** en `~/.config/opencode/skills/`. No forma parte del repositorio ni se versiona aquí; OpenCode la descubre automáticamente para todos los proyectos. Las skills locales de KumbiaTag tienen prioridad si comparten ID.

| Origen | Skills | Uso previsto |
| :--- | ---: | :--- |
| **Vercel Labs** (`vercel-labs/agent-skills`) | 9 | React, composición, view transitions, despliegue y guidelines web. |
| **Superpowers** (`obra/superpowers`) | 15 | Brainstorming, debugging sistemático, planes, TDD, revisión y verificación. |
| **Taste Skill** (`Leonxlnx/taste-skill`) | 1 | `design-taste-frontend` v2.5: diseño frontend anti-genérico. |
| **Taste Skill Classics** (`Leonxlnx/taste-skill-classics`) | 7 | Estilos clásicos: brutalista, minimalista, high-end, GPT, Stitch y v1/v2. |
| **Imagegen Skills** (`Leonxlnx/imagegen-skills`) | 4 | Brandkit, image-to-code e imágenes para frontend web/móvil. |
| **Unlazy** (`Leonxlnx/unlazy`) | 1 | Disciplina de completitud; reemplazo de `full-output-enforcement`. |
| **HyperFrames** (`heygen-com/hyperframes`) | 28 | Video programático, motion graphics, audio, captions, slideshow y Figma. |
| **Impeccable** (`pbakaus/impeccable`) | 1 | Auditoría y dirección de diseño frontend. |

**Total instalado:** 66 skills globales.

Notas de uso:

- Las skills de **Taste Skill Classics** tienen `disable-model-invocation: true`: no se anuncian automáticamente. Se cargan de forma explícita con `@industrial-brutalist-ui`, `@minimalist-ui`, `@high-end-visual-design`, etc.
- **`full-output-enforcement`** fue retirada por su autor; se instaló **`unlazy`** como reemplazo.
- **`redesign-existing-projects`** fue retirada; su flujo de rediseño vive dentro de **`design-taste-frontend`**.
- **`vercel-react-best-practices`** está orientada a Next.js y React 19. KumbiaTag usa Vite y React 18, así que debe aplicarse de forma selectiva.
- La suite global **no se documenta como parte del código**; si el propietario la cambia, este catálogo solo refleja el estado en la fecha indicada.

---

## 4. 🚀 Cómo cargar una skill

- **Automático:** el agente la carga cuando la tarea coincide con su `description`.
- **Explícito en el prompt:** menciona `@kumbia-docs`, `@kumbia-git`, etc.
- **Explícito por herramienta:** el agente llama `skill` con el ID exacto (por ejemplo `kumbia-arquitectura`).

Si una skill no aparece:

1. Verifica que el archivo se llame exactamente `SKILL.md`.
2. Verifica que el ID coincida con el directorio (minúsculas y guiones).
3. Asegúrate de que tenga `description` en el frontmatter.
4. Revisa permisos de skills en la configuración de OpenCode.

---

## 5. ➕ Cómo añadir una skill nueva

1. Crear `.opencode/skills/<id>/SKILL.md` con ID en kebab-case.
2. Escribir una `description` que explique **cuándo** usarla, no solo qué hace.
3. Enlazar la fuente principal del proyecto; no duplicar reglas completas.
4. Añadir la fila a la tabla de la sección 3.
5. Si la skill introduce una norma nueva, registrarla en `AGENTS.md` o en el documento canónico correspondiente.
6. Verificar que OpenCode la descubre (aparece en la lista de skills disponibles).

### Criterios de calidad

- **Una responsabilidad por skill.** Si mezcla documentación, Git y rendimiento, divídela.
- **Referencias relativas al repositorio**, nunca rutas absolutas.
- **Sin secretos** ni datos personales.
- **Sin duplicar** el contenido de `AGENTS.md`; enlázalo.
- **Actualizada** cuando cambie la regla que implementa.

---

## 6. 🔄 Mantenimiento

| Si cambia… | Actualiza |
| :--- | :--- |
| El flujo de commits | `kumbia-git/SKILL.md` + `git.md` |
| El sistema documental | `kumbia-docs/SKILL.md` |
| Un invariante del dominio | `kumbia-catalogacion/SKILL.md` + `dominio.md` |
| El contrato IPC o los límites de capas | `kumbia-arquitectura/SKILL.md` + `arquitectura.md` |
| El protocolo de rendimiento | `kumbia-performance-test/SKILL.md` + `rendimiento.md` |
| Se añade o retira una skill | Esta tabla y el changelog |

---

## 7. Actualizar cuando

- Se instale, renombre o retire una skill.
- Cambie la versión de OpenCode o el formato de frontmatter.
- Se modifique la regla de negocio que una skill implementa.
