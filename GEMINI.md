# Reglas y Lineamientos del Proyecto (Kumbia Tag)

## 1. Presentación Obligatoria de Cambios Significativos: Guía de Comprobación Visual Directa

Siempre que se realicen uno o varios cambios grandes, nuevas funcionalidades, rediseños de interfaz o refactorizaciones clave en el proyecto, el asistente **DEBE presentar obligatoriamente en su respuesta final de chat al usuario** un desglose estructurado bajo el formato de **"Guía de comprobación visual directa"**.

### Criterios y Estructura Mandatoria:
1. **Canal de comunicación**: Debe entregarse directamente en el mensaje de respuesta al usuario, no limitándose a notas técnicas o documentación interna en archivos secundarios.
2. **Agrupación por Módulos y Secciones**: El reporte debe estructurarse jerárquicamente por componentes de la aplicación con numeración clara e iconos emoji alusivos (ejemplo: `1. 🎛️ Consola Inferior Permanente de Reproducción`, `2. 🧭 Cabecera y Barra de Herramientas Superior`, `3. 🔍 Panel Inspector de Metadatos`, `4. 📊 Tabla de Pistas del Editor`, `5. 📻 Vista Reproductor Inmersivo`, etc.).
3. **Contraste "Antes" vs "Ahora"**: Cada elemento o interacción modificada dentro de cada sección debe contrastarse obligatoriamente de la siguiente manera:
   - **Nombre del elemento / funcionalidad**:
     - **Antes**: Cómo funcionaba, cómo se veía, qué limitación tenía o qué aspecto visual presentaba antes del cambio.
     - **Ahora**: Cómo funciona o cómo se ve ahora, especificando con exactitud detalles observables: tamaños aproximados o píxeles, colores, atajos de teclado, estados de interacción (*hover*, *click*, *focus*), comportamientos dinámicos y su ubicación exacta.
4. **Finalidad**: La guía debe estar redactada en lenguaje humano, claro y didáctico para que el usuario pueda abrir la aplicación y comprobar visual y funcionalmente en segundos cada elemento nuevo o modificado.
