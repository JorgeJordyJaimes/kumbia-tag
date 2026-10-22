# 🚀 Guía Canónica de Reglas y Flujo de Trabajo Git (Transferible)

> **Documento universal de estándares Git para desarrollo de software y trabajo con agentes de IA (Antigravity, Claude, Cursor, Copilot, ChatGPT).**  
> Copia este archivo o su contenido en cualquier nuevo proyecto para asegurar consistencia, trazabilidad e integridad en los repositorios.

---

## 1. 🔄 El Flujo de Trabajo Continuo (Ciclo Mandatorio Paso a Paso)

En proyectos iterativos (y especialmente al trabajar en pair programming con asistentes de IA), **cada cambio individual y atómico debe cerrarse de inmediato con su respectivo commit y push antes de pasar al siguiente**:

```mermaid
flowchart LR
    A["1. Modificación / Verificación\n(Build & Tests del cambio)"] --> B["2. git status / git diff\n(Revisar archivos del cambio)"]
    B --> C["3. git add <archivos>\n(Staging selectivo)"]
    C --> D["4. git commit -m\n(Mensaje convencional del cambio)"]
    D --> E["5. git push\n(Publicación inmediata)"]
    E --> F["6. Siguiente cambio..."]
```

### Regla Fundamental de Atomicidad y Frecuencia:
- **Un commit por cada cambio terminado:** Cada vez que finalices una tarea, refactorización, fix o funcionalidad específica, debes realizar de inmediato el commit correspondiente. No acumules múltiples cambios heterogéneos en un solo commit.
- **Trazabilidad limpia:** Esto permite revertir, auditar o inspeccionar cualquier cambio puntual de manera ordenada e independiente sin poner en riesgo el avance general.

### Pasos Operativos:
1. **Verificación previa:** Asegurar que el proyecto compila y no hay errores de sintaxis o tests rotos (`npm run build`, `npm test`, `cargo check`, etc.).
2. **Auditoría de cambios:**
   ```bash
   git status
   git diff
   ```
3. **Staging selectivo:** Agregar únicamente los archivos modificados que corresponden al feature o fix (evitar `git add .` indiscriminado que pueda incluir archivos temporales o secretos):
   ```bash
   git add <archivo_1> <archivo_2>
   ```
4. **Commit con mensaje convencional:**
   ```bash
   git commit -m "<tipo>: <descripción clara en presente>"
   ```
5. **Push remoto inmediato:**
   ```bash
   git push origin <rama-actual>
   ```

---

## 2. 📝 Convención de Commits (Conventional Commits)

Todos los mensajes de commit deben seguir la especificación de **Conventional Commits**, redactados en **español**, en modo indicativo presente o infinitivo, y sin punto final en la primera línea.

### Estructura:
```text
<tipo>(<alcance_opcional>): <descripción concisa (máximo 72 caracteres)>

[cuerpo explicativo opcional: por qué se hizo el cambio y detalles relevantes]

[pie de commit opcional: referencias a issues, breaking changes, etc.]
```

### Tipos Permitidos:

| Prefijo | Cuándo Usarlo | Ejemplo Práctico |
| :--- | :--- | :--- |
| **`feat:`** | Nueva característica, módulo, vista o funcionalidad para el usuario. | `feat: agregar panel de administración para gestión de grupos` |
| **`fix:`** | Corrección de un error, bug funcional o fallo visual. | `fix: corregir cálculo de duración en reproductor de audio` |
| **`docs:`** | Cambios exclusivamente en documentación (README, manuales, guías). | `docs: documentar convención de nombres para discos de 45 RPM` |
| **`refactor:`** | Reestructuración de código que no altera funcionalidad ni arregla bugs. | `refactor: modularizar componentes del slider de carátulas` |
| **`perf:`** | Cambios que mejoran el rendimiento, tiempo de carga o consumo de memoria. | `perf: optimizar conversión de imágenes WebP en el cliente` |
| **`test:`** | Añadir o modificar pruebas unitarias, de integración o e2e. | `test: agregar pruebas unitarias para cálculo de BPM y Camelot` |
| **`style:`** | Cambios de formato, espaciado, comas o linting (sin cambios en la lógica). | `style: corregir indentación y orden de importaciones` |
| **`chore:`** | Tareas rutinarias, actualización de dependencias, scripts o `.gitignore`. | `chore: actualizar dependencias y configurar reglas de linter` |
| **`ci:`** | Modificaciones en pipelines de CI/CD (GitHub Actions, Vercel, etc.). | `ci: configurar workflow para validación automática de builds` |
| **`revert:`** | Reversión de un commit previo. | `revert: revertir commit feat: implementar reproductor flotante` |

---

## 3. 🤖 Reglas de Oro para Agentes de IA (Copiar en `AGENTS.md` o `.cursorrules`)

Si estás configurando un asistente de IA en un nuevo proyecto, incluye estas directivas de cumplimiento obligatorio:

```markdown
## Flujo de Trabajo Git Mandatorio

- Cada vez que se completen modificaciones en archivos del proyecto:
  1. Verificar que el código compile y pase verificaciones antes del commit.
  2. Realizar el `git add` de los archivos correspondientes (staging selectivo).
  3. Crear el commit correspondiente con un mensaje claro y descriptivo en **español** siguiendo Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, etc.).
  4. Realizar commits individuales y ordenados cambio a cambio (no acumular múltiples requerimientos en un solo commit).
  5. Ejecutar inmediatamente el `git push` a la rama remota correspondiente.
  6. PROHIBIDO hacer push con flags destructivos (`--force`, `-f`) a ramas protegidas (`main`, `master`, `production`).
  7. PROHIBIDO commitear archivos de credenciales, secretos o variables de entorno (`.env*`, `.pem`, tokens de acceso, llaves de API).
```

---

## 4. 🛡️ Protección de Secretos y `.gitignore` Esencial

Todo repositorio debe contar con un `.gitignore` robusto. Nunca se deben enviar al historial de Git:

```gitignore
# Dependencias
node_modules/
vendor/
.venv/

# Variables de entorno y secretos (CRÍTICO)
.env
.env.local
.env.*.local
*.pem
*.key
credentials.json
id_rsa*

# Builds y temporales
dist/
build/
.next/
out/
*.tsbuildinfo
*.log

# Archivos de sistema operativo y editores
.DS_Store
Thumbs.db
.vscode/*
!.vscode/extensions.json
!.vscode/settings.json
.idea/
```

### ¿Qué hacer si commiteaste un archivo no deseado por error?
Si un archivo ya fue añadido al staging pero aún no has commiteado:
```bash
git restore --staged <archivo>
```

Si el archivo ya fue commiteado pero deseas retirarlo de Git sin borrarlo de tu disco:
```bash
git rm --cached <archivo>
git commit -m "chore: desvincular archivo sensible del control de versiones"
git push origin <rama>
```

---

## 5. 🌿 Buenas Prácticas de Ramas (Branching)

- **`main` / `master`:** Rama principal siempre lista para producción o despliegue.
- **Ramas de trabajo (feature branches):** Nombres descriptivos con prefijo:
  - `feat/nombre-funcionalidad`
  - `fix/descripcion-bug`
  - `chore/actualizacion-librerias`
- **Sincronización frecuente:** Antes de iniciar una jornada o al integrar cambios, traer la última versión del remoto:
  ```bash
  git pull --rebase origin main
  ```
