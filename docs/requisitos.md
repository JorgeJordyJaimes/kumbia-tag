# 📋 Guía de Requisitos e Instalación del Proyecto

> **Atención al Agente de IA o Desarrollador:**  
> Lee este documento antes de intentar compilar o ejecutar el proyecto. Contiene las dependencias del sistema, herramientas requeridas y el orden exacto de inicialización para evitar fallos de compilación nativa en Windows.

---

## 1. 💻 Requisitos Previos del Sistema

Para compilar y ejecutar **Kumbia Tag (Modern Audio Tagger & DJ Analyzer)** como aplicación nativa de escritorio con Tauri v2 y Rust, se requiere:

### A. Herramientas de Compilación C++ (CRÍTICO en Windows)
Tauri v2 y las librerías nativas de audio requieren el compilador y enlazador oficial de Microsoft (`link.exe`) y el SDK de Windows:
* **Visual Studio Build Tools (2022 o posterior)** con la carga de trabajo:
  * 👉 **"Desarrollo para el escritorio con C++"** (*Desktop development with C++ / VCTools*).
  * Incluye el SDK de Windows 10/11 (`kernel32.lib`, etc.).

> **Instalación rápida vía winget (ejecutar como Administrador):**
> ```powershell
> winget install --id Microsoft.VisualStudio.2022.BuildTools --override "--passive --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended" --accept-package-agreements --accept-source-agreements
> ```
> *O alternativamente, abre **Visual Studio Installer** -> Modificar -> marca "Desarrollo para el escritorio con C++" -> Instalar.*

### B. Rust Toolchain (Cargo & Rustc)
* Rust en su canal estable (`x86_64-pc-windows-msvc` en Windows).
* **Instalación rápida vía winget:**
  ```powershell
  winget install --id Rustlang.Rustup -e --accept-package-agreements --accept-source-agreements
  ```
* Reiniciar la terminal tras instalar para recargar el `PATH` (`$env:USERPROFILE\.cargo\bin`).
* **Verificación:**
  ```powershell
  rustc --version
  cargo --version
  ```

### C. Node.js & Gestor de Paquetes
* **Node.js**: v18+ (recomendado LTS v20 o v24).
* **npm**: v9+ (incluido con Node.js).
* **Verificación:**
  ```powershell
  node --version
  npm --version
  ```

### D. Microsoft Edge WebView2 Runtime
* Viene preinstalado en Windows 10 y 11.
* Si el sistema no lo tiene, instalar el **Evergreen Bootstrapper** desde el sitio oficial de Microsoft.

---

## 2. 🚀 Paso a Paso: Clonado e Instalación

### Paso 1: Clonar el Repositorio
```powershell
git clone https://github.com/JorgeJordyJaimes/kumbia-tag.git
cd kumbia-tag
```

### Paso 2: Instalar Dependencias del Frontend
```powershell
npm install
```

### Paso 3: Validar que el Frontend Compila Limpiamente
```powershell
npm run build
```
*(Debe generar el bundle en `dist/` en ~2 segundos sin errores de TypeScript).*

### Paso 4: Validar que el Backend en Rust Compila
```powershell
cargo check --manifest-path src-tauri/Cargo.toml
```
*(Descargará los crates de audio `symphonia`, `id3`, `metaflac`, `mp4ameta`, `rustfft`, etc. y compilará la librería nativa).*

---

## 3. 🎯 Ejecución del Proyecto

### Modo 1: Aplicación de Escritorio Nativa (Tauri v2 + Rust)
Compila el binario `.exe` nativo de Windows con el motor DSP y abre la ventana de escritorio:
```powershell
npm run tauri dev
```

### Modo 2: Previsualización Web Rápida (Vite Dev Server)
Para desarrollo rápido de la interfaz en navegador (`http://localhost:1420`):
```powershell
npm run dev
```

### Modo 3: Generar Binario / Instalador Final (.exe / .msi)
Genera el paquete ejecutable optimizado de producción en `src-tauri/target/release/`:
```powershell
npm run tauri build
```

---

## 4. ⚠️ Resolución de Problemas Frecuentes (Troubleshooting)

| Error Observado | Causa Principal | Solución |
| :--- | :--- | :--- |
| `error: linker 'link.exe' not found` o `could not open 'kernel32.lib'` | Falta el compilador C++ / SDK de Windows en el sistema. | Abrir Visual Studio Installer, pulsar "Modificar" y marcar **"Desarrollo para el escritorio con C++"**. |
| `process didn't exit successfully: (exit code: 0xe0000008)` | Error de inicialización de WebView2 o configuración de ventana. | Asegurarse de que `src-tauri/tauri.conf.json` incluya `"label": "main"` y `"url": "index.html"`. |
| `icons/icon.ico not found` | Faltan los recursos visuales del ejecutable. | Ejecutar `npx tauri icon app-icon.svg` para regenerar los iconos en `src-tauri/icons/`. |
| `rustc no se reconoce como comando` | Las variables de entorno de Rust no se han cargado en la sesión. | Abrir una nueva terminal o ejecutar `$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"`. |

---

## 5. 🤖 Instrucciones Mandatorias para Agentes de IA

Si un agente de IA está trabajando en este proyecto:
1. **Reglas del Proyecto y Documentación Viva:** Lee y cumple estrictamente [docs/lineamientos.md](./lineamientos.md). Cada tarea finalizada debe mantener la documentación actualizada y sincronizada en la carpeta `docs/`.
2. **Reglas Git:** Cumple rigurosamente el protocolo de [docs/git-rules.md](./git-rules.md). Cada tarea individual debe verificarse (`npm run build` y `cargo check`), confirmarse con commit convencional en español y subirse de inmediato con `git push origin main`.
3. **Arquitectura:** Respeta la Clean Architecture documentada en [docs/arquitectura-tecnica.md](./arquitectura-tecnica.md). Mantén el desacoplamiento entre dominio, adaptadores de infraestructura (`src-tauri/src/infrastructure/`), casos de uso (`src-tauri/src/app/`) y componentes modulares de UI.
