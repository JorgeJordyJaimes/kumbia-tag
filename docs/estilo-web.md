# 🎨 KumbiaTag // Estilo de Interfaz y Diseño Visual (Alias Canónico)

> Este documento es la referencia canónica de diseño UI/UX para **KumbiaTag**.  
> Para la especificación completa y detallada del sistema de diseño, tokens CSS, componentes y paleta cromática, consulta el documento principal:
>
> ➡️ **[Manual de Identidad Visual & Sistema de Diseño UI/UX (`docs/estilo-uiux.md`)](./estilo-uiux.md)**

---

## 📌 Resumen Ejecutivo de la Guía de Estilo

* **Concepto:** *Hardware Maquinado & Obsidian Glass (Consola de Audio de Precisión de Silicon Valley)*.
* **Lienzo Base:** `#050505` (Negro OLED absoluto profundo).
* **Superficie de Tarjetas:** `#0B0F12` con `backdrop-blur-2xl` y micro-transparencia.
* **Arquitectura de Biseles:** Doble bisel (*Double-Bezel*) con bisel exterior de 1px `border-white/[0.08]` y bisel interior specular `inset 0 1px 0 rgba(255, 255, 255, 0.12)`.
* **Acentos Principales:** Verde Esmeralda Joya (`#34D399`) para reproducción y estados activos, Cyan Glacial (`#38BDF8`) para vocalistas y selecciones, Ámbar Dorado (`#F59E0B`) para calificación y BPM.
* **Sistema Cromático Universal de Formatos:**
  * **FLAC:** Oro (`bg-amber-500/20 text-amber-300 border-amber-500/40`)
  * **WAV:** Púrpura (`bg-purple-500/20 text-purple-300 border-purple-500/40`)
  * **MP3:** Azul (`bg-blue-500/20 text-blue-300 border-blue-500/40`)
  * **M4A/AAC:** Verde Esmeralda (`bg-emerald-500/20 text-emerald-300 border-emerald-500/40`)
  * **OGG:** Naranja (`bg-orange-500/20 text-orange-300 border-orange-500/40`)
  * **AIFF:** Cyan (`bg-cyan-500/20 text-cyan-300 border-cyan-500/40`)
  * **WMA:** Rojo (`bg-rose-500/20 text-rose-300 border-rose-500/40`)
  * **OPUS:** Turquesa (`bg-teal-500/20 text-teal-300 border-teal-500/40`)
* **Temas y Contraste:** Modo Oscuro por defecto (*Obsidian Glass*) y Modo Claro (*Light Mode*) con modales claros armonizados.
* **Barra Seleccionadora:** Fila activa resaltada en color amarillo fluorescente de alta visibilidad.
* **Camelot Wheel:** Colores oficiales de la Rueda de Camelot estilo Virtual DJ.
* **Columnas Diferenciadas:** Colores específicos y contrastados para las columnas de Sello y Álbum.
* **Cadena de Metadatos en Reproductor:** Un único flujo horizontal ordenado como `Tema • Grupo • Album • Cantante • Genero • BPM` separado por barras fluorescentes neón, con número de pista grande en la esquina superior derecha.
