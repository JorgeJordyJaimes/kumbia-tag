# Estrategia de Despliegue, Empaquetado e Instalador Asistido

> **Propósito:** Especificar el proceso de empaquetado de KumbiaTag, la estrategia del instalador asistido (Wizard) y la gestión de portabilidad entre equipos.  
> **Responde a:** ¿Cómo se compilará el instalador final? ¿En qué paso del instalador se ejecuta la auto-detección de componentes? ¿Cómo se maneja la portabilidad de datos entre diferentes máquinas?  
> **Fuente principal de:** Especificación del empaquetado NSIS, hoja de ruta del instalador asistido y portabilidad entre discos locales.  
> **No contiene (ver):** Toolchain de desarrollo → [05-entorno-y-operacion/instalacion-y-entorno.md](./instalacion-y-entorno.md); Perfiles de hardware y heurística → [03-arquitectura/perfiles-de-hardware.md](../03-arquitectura/perfiles-de-hardware.md).  
> **Depende de:** [03-arquitectura/perfiles-de-hardware.md](../03-arquitectura/perfiles-de-hardware.md).  
> **Entregar a otra IA para:** Configurar Tauri Bundler con NSIS, crear el asistente en español o empaquetar ejecutables para distribución.  
> **Estado:** VIGENTE · **Última revisión:** 2026-11-21 · **Describe la versión:** v0.4.0  

---

## 1. 📦 Estado Actual y Decisión de Empaquetado

- **Fase de Desarrollo Activa:** La aplicación se ejecuta y prueba mediante `npm run tauri dev`.
- **Formato decidido:** **NSIS** (`.exe` con asistente gráfico), no MSI. Ver [`DEC-019`](../03-arquitectura/decisiones.md).
- **Firma de código:** **no se firmará**. Es un proyecto open source sin fines de lucro, distribuido a título personal y a un círculo reducido de amigos.
- **Consecuencia de no firmar:** Windows SmartScreen mostrará una advertencia de “editor desconocido” la primera vez. Se documentará en las instrucciones de instalación; no se promete una experiencia silenciosa.
- **Momento de implementación:** **diferido** hasta que el propietario considere que la aplicación está “terminada”. `bundle.active` permanece en `false` y no se genera instalador todavía.

---

## 2. 🧙‍♂️ Especificación del Instalador NSIS (Setup Wizard)

El objetivo es un **asistente de instalación nativo, ligero y en español** con los siguientes pasos:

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
