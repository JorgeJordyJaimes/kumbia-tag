# Estrategia de Despliegue, Empaquetado e Instalador Asistido

> **Propósito:** Especificar el proceso de empaquetado de KumbiaTag, la estrategia del instalador asistido (Wizard) y la gestión de portabilidad entre equipos.  
> **Responde a:** ¿Cómo se compilará el instalador final? ¿En qué paso del instalador se ejecuta la auto-detección de componentes? ¿Cómo se maneja la portabilidad de datos entre diferentes máquinas?  
> **Fuente principal de:** Especificación del empaquetado NSIS, hoja de ruta del instalador asistido y portabilidad entre discos locales.  
> **No contiene (ver):** Toolchain de desarrollo → [05-entorno-y-operacion/instalacion-y-entorno.md](./instalacion-y-entorno.md); Perfiles de hardware y heurística → [03-arquitectura/perfiles-de-hardware.md](../03-arquitectura/perfiles-de-hardware.md).  
> **Depende de:** [03-arquitectura/perfiles-de-hardware.md](../03-arquitectura/perfiles-de-hardware.md).  
> **Entregar a otra IA para:** Configurar Tauri Bundler con NSIS, crear el asistente en español o empaquetar ejecutables para distribución.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.9.0

---

## 1. 📦 Estado Actual y Decisión de Empaquetado

- **Estado:** Instalador **NSIS generado para v0.9.0**.
- **Formato:** **NSIS** (`.exe` con asistente gráfico), no MSI. Ver [`DEC-019`](../03-arquitectura/decisiones.md).
- **Configuración:** `bundle.active: true`, `targets: ["nsis"]`, `productName: "KumbiaTag"`, `mainBinaryName: "kumbia-tag"`, `installMode: currentUser`, `languages: ["Spanish"]`, `startMenuFolder: "KumbiaTag"`.
- **Build:** `npm run tauri build`.
- **Salida:** `src-tauri/target/release/bundle/nsis/KumbiaTag_0.9.0_x64-setup.exe` (3.84 MiB).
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

## 4. Actualizar cuando

- Se active la generación del instalador final (`tauri.conf.json` bundle active: true).
- Se incorpore firma digital de código (*code signing*).
- Se defina un mecanismo de actualizaciones automáticas (*Tauri Updater*).
