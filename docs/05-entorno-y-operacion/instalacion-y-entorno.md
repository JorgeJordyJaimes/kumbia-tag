# Guía de Instalación, Toolchain y Entorno de Desarrollo

> **Propósito:** Especificar las dependencias del sistema, herramientas de compilación nativa en Windows y comandos para inicializar y ejecutar KumbiaTag.  
> **Responde a:** ¿Qué herramientas se necesitan para compilar la aplicación? ¿Cómo se instala C++, Rust y Node.js en Windows? ¿Cuáles son los comandos de ejecución y prueba?  
> **Fuente principal de:** Requisitos de toolchain nativa, comandos de terminal de desarrollo y solución de fallos de compilación.  
> **No contiene (ver):** Empaquetado y distribución de instaladores → [05-entorno-y-operacion/despliegue.md](./despliegue.md); Flujo de ramas y Git → [07-gestion/git.md](../07-gestion/git.md).  
> **Depende de:** Ninguno.  
> **Entregar a otra IA para:** Configurar el entorno de desarrollo desde cero, depurar fallos de compilación nativa o ejecutar pipelines locales.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.10.0

---

## 1. 💻 Requisitos Previos del Sistema (Windows 10 / 11 de 64 bits)

Para compilar y ejecutar KumbiaTag como aplicación de escritorio nativa con Tauri v2 y Rust, se requiere:

### 1.1. Herramientas de Compilación C++ (Microsoft MSVC)
Tauri v2 y las librerías nativas de audio requieren el compilador de C++ y el SDK de Windows:
* **Visual Studio Build Tools 2022** con la carga de trabajo:
  * 👉 **"Desarrollo para el escritorio con C++"** (*Desktop development with C++ / VCTools*).
  * Incluye el Windows 10/11 SDK (`kernel32.lib`, etc.).

Instalación rápida vía Windows Package Manager (`winget`) en terminal de Administrador:
```powershell
winget install --id Microsoft.VisualStudio.2022.BuildTools --override "--passive --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended" --accept-package-agreements --accept-source-agreements
```

### 1.2. Rust Toolchain (Cargo y Rustc)
* Canal estable de Rust configurado para el target `x86_64-pc-windows-msvc`.
```powershell
winget install --id Rustlang.Rustup -e --accept-package-agreements --accept-source-agreements
```
*Verificación:*
```powershell
rustc --version
cargo --version
```

### 1.3. Node.js y Gestor de Paquetes
* **Node.js:** v18 o superior (recomendado LTS v20 o v22).
* **npm:** v9 o superior (incluido con Node.js).
*Verificación:*
```powershell
node -v
npm -v
```

---

## 2. 🚀 Inicialización y Modos de Ejecución

### 2.1. Instalación de Dependencias Web
Desde la raíz del repositorio:
```powershell
npm install
```

### 2.2. Modo Desarrollo Completo (Tauri + Vite)
Compila el backend de Rust, arranca el servidor Vite y abre la ventana nativa de la aplicación con recarga en vivo (*hot-reload*):
```powershell
npm run tauri dev
```

### 2.3. Modo Solo Frontend (Navegador Web)
Útil para ajustar estilos visuales o maquetación rápida sin compilar Rust:
```powershell
npm run dev
# Acceder en: http://127.0.0.1:1420
```

> Se usa `127.0.0.1` en lugar de `localhost` (también en `devUrl` de Tauri) para aislar la cookie jar del servidor Vite: las cookies de `localhost` se comparten entre todos los puertos y proyectos y pueden superar el límite de cabeceras de Node (error 431 `HPE_HEADER_OVERFLOW`). Si aparece un 431, limpia las cookies de `localhost` del navegador que haya hecho la petición.

### 2.4. Verificación de Compilación y Pruebas
Comandos mandatorios antes de realizar cualquier commit:
```powershell
# 1. Verificación TypeScript y empaquetado Vite
npm run build

# 2. Pruebas unitarias del frontend (Vitest)
npm test

# 3. Verificación de crates en Rust
cargo check --manifest-path src-tauri/Cargo.toml

# 4. Pruebas unitarias del dominio Rust
cargo test --manifest-path src-tauri/Cargo.toml
```

---

## 3. 🛠️ Solución de Problemas Comunes

| Error en Terminal | Causa Raíz | Solución Inmediata |
| :--- | :--- | :--- |
| `link.exe not found` o `kernel32.lib missing` | Falta la carga de trabajo C++ en Visual Studio. | Instalar las Visual Studio Build Tools con la opción *VCTools* y reiniciar la terminal. |
| `cargo run could not determine which binary to run` | Múltiples binarios en `src-tauri` sin default. | Ya resuelto: se configuró `default-run = "kumbia-tag"` en [`src-tauri/Cargo.toml`](../../src-tauri/Cargo.toml). |
| `Failed to load asset: localhost / net::ERR_FILE_NOT_FOUND` | Ruta de unidad USB no autorizada en scope. | Ya resuelto: se configuró el scope de protocolo de assets en `src-tauri/tauri.conf.json` para todas las unidades (`C:\`, `D:\`, `F:\`, etc.). |

---

## 4. Actualizar cuando

- Se actualice la versión mínima de Node.js, Rust o Tauri.
- Se agregue una nueva dependencia de sistema nativa (ej. códec C/C++ externo).
- Cambien los comandos de inicio o scripts en `package.json`.
