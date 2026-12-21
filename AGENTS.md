# Reglas y Lineamientos del Proyecto (Kumbia Tag)

> **Documento Vinculante para Agentes de Inteligencia Artificial (Antigravity u otros)**  
> **Ubicación Canónica de Documentación:** Toda la documentación del proyecto reside en [`docs/`](./docs/README.md).

---

## 1. 📢 Presentación Obligatoria de Cambios Significativos: Guía de Comprobación Visual Directa

Siempre que se realicen uno o varios cambios grandes, nuevas funcionalidades, rediseños de interfaz o refactorizaciones clave en el proyecto, el asistente **DEBE presentar obligatoriamente en su respuesta final de chat al usuario** un desglose estructurado bajo el formato de **"Guía de comprobación visual directa"**.

### Criterios y Estructura Mandatoria:
1. **Canal de comunicación:** Debe entregarse directamente en el mensaje de respuesta al usuario, no limitándose a notas técnicas o documentación interna en archivos secundarios.
2. **Agrupación por Módulos y Secciones:** El reporte debe estructurarse jerárquicamente por componentes de la aplicación con numeración clara e iconos emoji alusivos (ejemplo: `1. 🎛️ Consola Inferior Permanente de Reproducción`, `2. 🧭 Cabecera y Barra de Herramientas Superior`, `3. 🔍 Panel Inspector de Metadatos`, `4. 📊 Tabla de Pistas del Editor`, `5. 📻 Vista Reproductor Inmersivo`, etc.).
3. **Contraste "Antes" vs "Ahora":** Cada elemento o interacción modificada dentro de cada sección debe contrastarse obligatoriamente de la siguiente manera:
   - **Nombre del elemento / funcionalidad**:
     - **Antes:** Cómo funcionaba, cómo se veía, qué limitación tenía o qué aspecto visual presentaba antes del cambio.
     - **Ahora:** Cómo funciona o cómo se ve ahora, especificando con exactitud detalles observables: tamaños aproximados o píxeles, colores, atajos de teclado, estados de interacción (*hover*, *click*, *focus*), comportamientos dinámicos y su ubicación exacta.
4. **Finalidad:** La guía debe estar redactada en lenguaje humano, claro y didáctico para que el usuario pueda abrir la aplicación y comprobar visual y funcionalmente en segundos cada elemento nuevo o modificado.

---

## 2. 📚 Sistema Documental Maestro (Docs-as-Code)

1. **Gobernanza:** Toda la documentación del proyecto sigue estrictamente el sistema documental maestro v1.0 especificado en [`docs/_sistema/00-INSTRUCCION-MAESTRA.md`](./docs/_sistema/00-INSTRUCCION-MAESTRA.md).
2. **Actualización Inmediata:** Cada cambio de código, decisión de arquitectura o nueva pantalla exige la actualización sincronizada de su documento correspondiente en `docs/` en el mismo commit o en un commit `docs:` inmediato posterior (§ 8 de la Instrucción Maestra).
3. **Consulta de Fuentes:** Consulta el mapa de consulta maestro en [`docs/README.md`](./docs/README.md).

---

## 3. 🔄 Flujo de Trabajo Git Mandatorio ([`docs/07-gestion/git.md`](./docs/07-gestion/git.md))

1. **Atomicidad:** Un commit por cambio terminado; prohibido acumular múltiples requerimientos heterogéneos.
2. **Verificación Previa Obligatoria:** Ejecutar `npm run build` (0 errores TS/Vite), `npm test` (Vitest), `cargo check --manifest-path src-tauri/Cargo.toml` y `cargo test --manifest-path src-tauri/Cargo.toml` (0 errores) antes de cada commit.
3. **Conventional Commits en Español:** `<tipo>(<alcance>): <descripción>` en minúsculas y sin punto final.
4. **Publicación Inmediata:** Ejecutar `git push origin main` inmediatamente después de commitear.
5. **Protección:** Prohibido `--force` en `main` y prohibido commitear archivos de credenciales o secretos (`.env*`).
6. **📢 Reporte Mandatorio de Git en Cada Respuesta:** Al final de cada intervención donde se aplique un cambio, el asistente DEBE presentar obligatoriamente en su respuesta de chat el reporte visible del commit generado, detallando:
   - Identificador/Hash corto y mensaje del commit.
   - Rama destino (`main`).
   - Confirmación de publicación sincronizada en GitHub (`git push origin main`).

7. **🔄 “Actualiza el proyecto” = traer cambios de GitHub:** cuando el usuario use esa frase, ejecutar `git pull --ff-only origin main` sobre la rama actual. No implica actualizar dependencias, ni fusionar ramas, ni recompilar. Si hay cambios locales sin commitear o el pull no es fast-forward, detenerse y avisar antes de tocar nada.

8. **🔒 Subida de versión SOLO a petición explícita del usuario:** aunque se hagan uno, varios o muchos cambios en la app, aunque sean funcionalidades visibles o pasen varios commits, **NUNCA** se modifica la versión (`package.json`, `package-lock.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `src-tauri/tauri.conf.json`, `src/components/SettingsMenu.tsx` ni cabeceras de docs) ni se publica una Release si el usuario no pide expresamente subir/publicar la versión. Prohibido adelantarla por iniciativa propia.

9. **📝 Registro continuo de cada cambio pequeño:** todo cambio que se haga en la app (funcionalidad, corrección, ajuste visual, regla o cambio técnico) debe registrarse de inmediato en `docs/07-gestion/changelog.md` bajo `## [Unreleased]`, con su sección temática y viñetas concretas, en el mismo commit del cambio o en un `docs:` inmediato. El acumulado de `[Unreleased]` es la fuente para saber qué trae la próxima versión cuando el usuario pida subirla; nunca se deja un cambio sin registrar esperando al momento de versionar.

10. **🚀 Al pedir subir versión, publicar release obligatoriamente:** cuando el usuario ordene subir la versión, además de sincronizar la versión y el changelog, verificar, commitear y hacer push a `main`, es **obligatorio** compilar el instalador firmado, generar `latest.json`, publicar la **GitHub Release** con el instalador, su `.sig` y `latest.json` (`--latest`), y verificar que GitHub y `releases/latest/download/latest.json` sirven la nueva versión. El procedimiento exacto está en [`docs/05-entorno-y-operacion/despliegue.md`](./docs/05-entorno-y-operacion/despliegue.md) §4. No se considera terminada la subida hasta que la Release esté publicada y comprobada.

---

## 4. ⚡ Protocolo Mandatorio de Activación de Test de Rendimiento ([`docs/06-calidad/rendimiento.md`](./docs/06-calidad/rendimiento.md))

> **Regla de Activación:** El test de rendimiento **SOLO se ejecuta cuando el usuario lo ordena de forma explícita**.
> - **Prohibición:** NUNCA ejecutarlo por iniciativa propia, tras un cambio ordinario ni al terminar una tarea.
> - **Fase 0 (Bifurcación Obligatoria):** Al recibir la orden explícita del usuario, el asistente debe leer [`docs/06-calidad/rendimiento.md`](./docs/06-calidad/rendimiento.md) y detenerse de inmediato para formular **una sola pregunta**:
>   > *"¿Estás en una laptop o en un PC de escritorio?"*
> - **Bloqueo:** Prohibido empezar las mediciones o inferir el entorno antes de recibir la respuesta expresa del usuario.

---

## 5. 🧠 Skills de OpenCode del Proyecto

1. **Ubicación:** las skills locales viven en [`.opencode/skills/`](./.opencode/skills/) con un `SKILL.md` por directorio.
2. **Catálogo canónico:** consulta [`docs/07-gestion/catalogo-skills.md`](./docs/07-gestion/catalogo-skills.md) para saber qué skill usar en cada tarea.
3. **Skills disponibles:** `kumbia-docs`, `kumbia-git`, `kumbia-catalogacion`, `kumbia-arquitectura`, `kumbia-performance-test`.
4. **Suite global del usuario:** además de las skills locales, existe una suite global en `~/.config/opencode/skills/` (Vercel, Superpowers, Taste Skill, HyperFrames, Impeccable). Consulta el catálogo §3.1; las skills locales tienen prioridad.
5. **Carga explícita:** menciona `@kumbia-docs`, `@kumbia-git`, etc., o usa la herramienta `skill` con el ID exacto.
6. **Mantenimiento:** si cambia una norma del proyecto, actualiza la skill que la implementa y el catálogo en el mismo commit.

