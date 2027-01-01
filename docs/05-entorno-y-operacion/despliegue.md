# Estrategia de Despliegue, Empaquetado e Instalador Asistido

> **Propósito:** Especificar el proceso de empaquetado de KumbiaTag, la estrategia del instalador asistido (Wizard) y la gestión de portabilidad entre equipos.  
> **Responde a:** ¿Cómo se compilará el instalador final? ¿En qué paso del instalador se ejecuta la auto-detección de componentes? ¿Cómo se maneja la portabilidad de datos entre diferentes máquinas?  
> **Fuente principal de:** Especificación del empaquetado NSIS, hoja de ruta del instalador asistido y portabilidad entre discos locales.  
> **No contiene (ver):** Toolchain de desarrollo → [05-entorno-y-operacion/instalacion-y-entorno.md](./instalacion-y-entorno.md); Perfiles de hardware y heurística → [03-arquitectura/perfiles-de-hardware.md](../03-arquitectura/perfiles-de-hardware.md).  
> **Depende de:** [03-arquitectura/perfiles-de-hardware.md](../03-arquitectura/perfiles-de-hardware.md).  
> **Entregar a otra IA para:** Configurar Tauri Bundler con NSIS, crear el asistente en español o empaquetar ejecutables para distribución.  
> **Estado:** VIGENTE · **Última revisión:** 2026-12-21 · **Describe la versión:** v0.13.0

---

## 1. 📦 Estado Actual y Decisión de Empaquetado

- **Estado:** Instalador **NSIS generado para v0.9.0**; **v0.9.1** añade el actualizador automático (sección 4).
- **Formato:** **NSIS** (`.exe` con asistente gráfico), no MSI. Ver [`DEC-019`](../03-arquitectura/decisiones.md).
- **Configuración:** `bundle.active: true`, `targets: ["nsis"]`, `productName: "KumbiaTag"`, `mainBinaryName: "kumbia-tag"`, `installMode: currentUser`, `languages: ["Spanish"]`, `startMenuFolder: "KumbiaTag"`.
- **Dependencias (v0.9.3):** `bundle.windows.webviewInstallMode: downloadBootstrapper` **silencioso** (comprueba el runtime de WebView2 y lo instala si falta, con descarga en el momento) + hook NSIS `src-tauri/windows/hooks.nsh` que comprueba el **Visual C++ Redistributable 2015-2022 (x64)** en el registro y lo instala solo si falta, con limpieza del temporal. El redistribuible oficial (~25 MB, firmado por Microsoft) vive en `src-tauri/resources/vc_redist.x64.exe`, **ignorado por git**; se obtiene con `scripts/descargar-vcredist.ps1` antes de compilar. A cambio, el instalador crece de ~5,3 MiB a ~28,2 MiB.
- **Build:** `npm run tauri build`.
- **Salida:** `src-tauri/target/release/bundle/nsis/KumbiaTag_0.9.0_x64-setup.exe` (3.84 MiB); v0.9.2: 5.30 MiB; v0.9.3: `KumbiaTag_0.9.3_x64-setup.exe` (28.17 MiB, incluye el VC++ redist) + `.sig` + `latest.json`; v0.9.5: 28.41 MiB (segundo lote de logos).
- **Firma de código:** **no se firmará**. Es un proyecto personal sin fines de lucro.
- **Consecuencia de no firmar:** Windows SmartScreen mostrará una advertencia de “editor desconocido” la primera vez. Se documenta en las instrucciones de instalación; no se promete una experiencia silenciosa.
- **WebView2:** el instalador usa el bootstrapper por defecto; si el runtime falta, lo descarga.
- **Identificador:** `com.kumbiatag.app`. Tauri avisa que termina en `.app` (solo relevante para macOS); se mantiene para conservar los datos y la configuración de la app.

---

## 2. 🧙‍♂️ Especificación del Instalador NSIS (Setup Wizard)

El instalador actual usa el **asistente estándar de NSIS**: bienvenida, ruta de instalación, copia de archivos y accesos directos. La auto-detección de hardware/perfil descrita más abajo queda como **evolución futura**; hoy la app elige el perfil Laptop/Monitor en runtime y lo persiste.

**Futuro (no implementado en v0.9.0):**

```mermaid
flowchart LR
    P1["1. Bienvenida\ny Licencia"] --> P2["2. Ruta de\nInstalación"]
    P2 --> P3["3. Auto-Detección\nde Hardware"]
    P3 --> P4["4. Asignación de\nPerfil (Full/Red/Min)"]
    P4 --> P5["5. Copia de Archivos\ny Accesos Directos"]
```

1. **Instalación por usuario:** instalar en el perfil del usuario para evitar requerir privilegios de administrador.
2. **Dependencia WebView2:** detectar si está presente; si falta, ofrecer la instalación del runtime oficial.
3. **Auto-Detección Silencioso:** inspeccionar núcleos lógicos de CPU y memoria física, y guardar la clave inicial en la configuración de usuario:
   - Equipos potentes ($\ge 8$ núcleos, $\ge 16\text{ GB}$ RAM) $\rightarrow$ Perfil **`FULL`**.
   - Laptops estándar con iGPU $\rightarrow$ Perfil **`REDUCED`**.
   - Equipos ultra-modestos $\rightarrow$ Perfil **`MIN`**.
4. **Resultado:** el usuario abre la aplicación ya calibrada, sin botones de diagnóstico invasivos.
5. **Desinstalación:** conservar la fonoteca del usuario, los índices y la configuración salvo que el usuario marque explícitamente “borrar datos locales”.

---

## 3. 💾 Portabilidad de Bibliotecas entre Equipos

Muchos coleccionistas administran sus pistas en discos duros portátiles externos (ej. disco en `F:\` en el PC de escritorio y en `D:\` al conectarse a la laptop):
- **Remapeo Automático de Rutas:** KumbiaTag detecta el cambio de letra de volumen mediante el evento `library-path-remapped` y reasigna las pistas sin necesidad de volver a escanear desde cero.
- **Datos de Configuración:** Las preferencias de usuario (volumen, presets del ecualizador, filtros de formato) residen en el almacenamiento local seguro de Webview/Tauri.

---

## 4. 🔄 Actualizaciones automáticas (desde v0.9.1)

Mecanismo: **`tauri-plugin-updater` + `tauri-plugin-process`** (DEC-062). La app consulta `https://github.com/JorgeJordyJaimes/kumbia-tag/releases/latest/download/latest.json` (repo **público único**: código y descargas juntos); si hay una versión mayor, descarga el instalador firmado, verifica la firma minisign con la llave pública de `tauri.conf.json` (`plugins.updater.pubkey`) e instala en segundo plano (`windows.installMode: passive`). Comprobación silenciosa al abrir (solo en la versión instalada, nunca en desarrollo) y botón manual **Configuración → Actualizaciones**. Los datos del usuario (`%LOCALAPPDATA%\KumbiaTag\`) no se tocan. Las notas de `latest.json` pueden estar en markdown para GitHub Releases, pero el diálogo nativo las muestra convertidas a texto plano (`formatearNotasActualizacion` en `appUpdater.ts`): encabezados en mayúsculas, viñetas `•`, sin marcas markdown ni emojis.

**Custodia de la llave privada (crítica):** el par se generó con `npm run tauri signer generate`; la **privada vive fuera del repo** en `Documentos\KumbiaTag\updater.key` (sin contraseña) y **nunca se commitea ni se comparte**. Si se pierde, las copias instaladas no podrán verificar actualizaciones futuras y habrá que reinstalar a mano una versión con la nueva llave pública. Hacer una **copia de seguridad** de ese archivo (USB/gestor de contraseñas) y tratarlo como una contraseña.

> **Regla obligatoria:** este proceso **solo se ejecuta cuando el propietario pide expresamente subir/publicar la versión**. Los cambios ordinarios (sean uno o muchos) no tocan la versión y únicamente se registran en `docs/07-gestion/changelog.md` bajo `## [Unreleased]`. Cuando sí se pide subir versión, la publicación de la GitHub Release es **obligatoria**, no opcional.

**Para publicar una versión nueva:**

1. Sincronizar la versión en `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` (actualizar `Cargo.lock` con `cargo check`) y el respaldo de `src/components/SettingsMenu.tsx`. Renombrar `## [Unreleased]` del changelog a `## [X.Y.Z] — AAAA-MM-DD`, dejar un `[Unreleased]` nuevo con `_Sin cambios._` y actualizar las cabeceras «Describe la versión» de los documentos.
2. Verificar (`npm run build`, `npm test`, `cargo check`, `cargo test`), commitear `chore(release): subir version a X.Y.Z` y hacer `git push origin main`.
3. Asegurar el redistribuible de VC++ (solo la primera vez o en una máquina limpia: `pwsh scripts/descargar-vcredist.ps1`) y compilar con la llave en el entorno (PowerShell):

   ```powershell
   $env:TAURI_SIGNING_PRIVATE_KEY='C:\Users\CACTU\Documents\KumbiaTag\updater.key'
   $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD=''
   npm run tauri build
   node scripts/generar-latest.mjs --notas "texto de la versión"
   ```

4. Crear la GitHub Release con el tag de la versión **en este repo (`JorgeJordyJaimes/kumbia-tag`)**, subir **tres archivos** (`KumbiaTag_<versión>_x64-setup.exe`, su `.sig` y el `latest.json` generado) y marcarla como última versión:

   ```powershell
   gh release create "vX.Y.Z" `
     "src-tauri\target\release\bundle\nsis\KumbiaTag_X.Y.Z_x64-setup.exe" `
     "src-tauri\target\release\bundle\nsis\KumbiaTag_X.Y.Z_x64-setup.exe.sig" `
     "src-tauri\target\release\bundle\nsis\latest.json" `
     --title "KumbiaTag vX.Y.Z" --notes "texto de la versión" --latest
   ```

5. Comprobar que la Release sirve los tres assets y que `https://github.com/JorgeJordyJaimes/kumbia-tag/releases/latest/download/latest.json` devuelve la versión nueva. Las copias con updater la detectan al abrir; las de **v0.9.0 no** (no llevan el plugin): necesitan una instalación manual única de la primera versión con updater.

---

## 5. Actualizar cuando

- Se active la generación del instalador final (`tauri.conf.json` bundle active: true).
- Se incorpore firma digital de código (*code signing*).
- Cambie el mecanismo de actualizaciones automáticas (*Tauri Updater*) o la custodia de su llave.
