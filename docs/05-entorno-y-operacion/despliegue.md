# Estrategia de Despliegue, Empaquetado e Instalador Asistido

> **Propósito:** Especificar el proceso de empaquetado de KumbiaTag, la estrategia del instalador asistido (Wizard) y la gestión de portabilidad entre equipos.  
> **Responde a:** ¿Cómo se compilará el instalador final? ¿En qué paso del instalador se ejecuta la auto-detección de componentes? ¿Cómo se maneja la portabilidad de datos entre diferentes máquinas?  
> **Fuente principal de:** Especificación del empaquetado (.msi / NSIS), hoja de ruta del instalador asistido y portabilidad entre discos locales.  
> **No contiene (ver):** Toolchain de desarrollo → [05-entorno-y-operacion/instalacion-y-entorno.md](./instalacion-y-entorno.md); Perfiles de hardware y heurística → [03-arquitectura/perfiles-de-hardware.md](../03-arquitectura/perfiles-de-hardware.md).  
> **Depende de:** [03-arquitectura/perfiles-de-hardware.md](../03-arquitectura/perfiles-de-hardware.md).  
> **Entregar a otra IA para:** Configurar el pipeline de Tauri Bundler, crear el instalador NSIS/Wix o empaquetar ejecutables para distribución.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## 1. 📦 Estado Actual del Despliegue

- **Fase de Desarrollo Activa:** La aplicación se ejecuta y prueba actualmente mediante `npm run tauri dev`.
- **Decisión de Producto:** El empaquetado del instalador ejecutable final (`.exe` standalone o `.msi` con wizard) se postergó conscientemente hasta que el software cuente con la totalidad de herramientas y capacidades deseadas por el propietario.

---

## 2. 🧙‍♂️ Especificación del Instalador Asistido (Setup Wizard)

A diferencia de un ejecutable pesado portable, el objetivo es proporcionar un **asistente de instalación nativo ligero** con los siguientes pasos:

```mermaid
flowchart LR
    P1["1. Bienvenida\ny Licencia"] --> P2["2. Ruta de\nInstalación"]
    P2 --> P3["3. Auto-Detección\nde Hardware"]
    P3 --> P4["4. Asignación de\nPerfil (Full/Red/Min)"]
    P4 --> P5["5. Copia de Archivos\ny Accesos Directos"]
```

1. **Paso de Auto-Detección Silencioso:** Durante la instalación, el instalador inspeccionará los núcleos lógicos de la CPU y la memoria física disponible, guardando la clave inicial en la configuración de usuario (`localStorage` o registro):
   - Equipos potentes ($\ge 8$ núcleos, $\ge 16\text{ GB}$ RAM) $\rightarrow$ Perfil **`FULL`**.
   - Laptops estándar con iGPU $\rightarrow$ Perfil **`REDUCED`**.
   - Equipos ultra-modestos $\rightarrow$ Perfil **`MIN`**.
2. **Resultado:** El usuario abre la aplicación y esta arranca calibrada a la perfección para su equipo sin mostrar botones de diagnóstico invasivos.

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
