# Presentación del Proyecto: KumbiaTag (MATA)

> **Propósito:** Ofrecer la visión general, misión, justificación musicológica y resumen ejecutivo de capacidades de KumbiaTag.  
> **Responde a:** ¿Qué es KumbiaTag? ¿Por qué se creó? ¿A quién está dirigido y qué problemas resuelve frente a otras alternativas?  
> **Fuente principal de:** Propuesta de valor, justificación histórica, alcance global del producto y resumen de capacidades.  
> **No contiene (ver):** Vocabulario y definiciones → [01-proyecto/glosario.md](./glosario.md); Invariantes y reglas históricas → [01-proyecto/dominio.md](./dominio.md); Requisitos técnicos verificables → [02-requisitos/requisitos.md](../02-requisitos/requisitos.md).  
> **Depende de:** [01-proyecto/glosario.md](./glosario.md).  
> **Entregar a otra IA para:** Poner en contexto a cualquier modelo sobre qué es la herramienta, sus usuarios objetivo y sus principios de diseño antes de iniciar tareas de arquitectura o interfaz.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## 1. 🎯 Misión y Visión del Proyecto

**KumbiaTag** (*Modern Audio Tagger & DJ Analyzer - MATA*) es una suite de escritorio nativa de ultra-alto rendimiento diseñada para la **gestión masiva, catalogación fonográfica rigurosa, análisis armónico para DJs, corrección ortográfica y reproducción de alta fidelidad** de colecciones musicales complejas, con especialización en la cumbia peruana, chicha, música tropical y discografías en soporte físico (1968–2005 y contemporáneo).

Su misión fundamental es **rescatar y proteger el patrimonio sonoro del disco físico**, permitiendo a investigadores, coleccionistas y DJs auditar colecciones de 10.000 a más de 50.000 pistas con fluidez absoluta a 60 FPS sin sufrir congelamientos de sistema.

---

## 2. ⚡ El Problema que Resuelve

Durante décadas, los administradores de música tropical se vieron obligados a convivir con herramientas inadecuadas:

1. **Software clásico desfasado (Mp3tag, Tag&Rename, Foobar2000):**  
   Fueron construidos pensando en la era del rock o pop anglosajón en CD/digital. Ignoran la lógica de los vinilos de 45 RPM (Lado A y Lado B), no ofrecen análisis de tempo armónico ni soportan adecuadamente metadatos musicológicos personalizados.
2. **Colapsos y congelamientos ante bibliotecas masivas (MusicBee, iTunes):**  
   Al intentar cargar entre 20.000 y 50.000 archivos FLAC o MP3 distribuidos en discos duros locales o unidades externas (`D:`, `F:`), los reproductores tradicionales bloquean el hilo principal de la interfaz (*hangs*), saturan la memoria RAM o degradan el Explorador de Windows al manipular carátulas pesadas.
3. **Pérdida de la memoria histórica material:**  
   En la cumbia peruana, un mismo vocalista estrella (ej. *Carlos Ramírez Centeno*) grababa la misma semana con orquestas distintas (*Los Mirlos*, *Grupo Celeste*, *Los Destellos*). Los reproductores comerciales fusionan indebidamente las discografías de artistas homónimos si no existe un software capaz de separar con rigor el **Grupo Orquestal** (`artist`) de la **Voz Líder** (`album_artist`).

---

## 3. 💎 Propuesta de Valor y Capacidades Principales

KumbiaTag une la **velocidad extrema y seguridad de memoria de Rust** con una **interfaz gráfica moderna, táctil y virtualizada en React**:

- **Motor Híbrido Asíncrono Tokio + Rayon:** Desacopla la lectura/escritura de archivos de audio del análisis matemático multihilo (DSP).
- **Tabla Virtualizada a 60 FPS:** Manejo plano de memoria mediante `@tanstack/react-virtual`, permitiendo desplazamiento instantáneo a través de 50.000 canciones.
- **Ecualizador Gráfico de 20 Bandas estilo AIMP:** Procesamiento Web Audio API con filtros biquad de fase mínima IIR a 64 bits, curva spline interactiva y respuesta en tiempo real.
- **Importador de Metadatos VirtualDJ:** Sincronización ultrarrápida de BPM y Clave armónica Camelot desde el archivo `database.xml`.
- **Exportación Estricta Kumbia Sound (CSV RFC 4180):** Generador de archivo unificado de 32 columnas para ingesta musicológica directa sin doble trabajo manual.
- **Analizador de Discrepancias Ortográficas:** Auditor fonográfico para detectar variaciones tipográficas, erratas y tildes perdidas con pila de Deshacer (*Undo*).
- **Optimizador de Carátulas:** Redimensión y compresión inteligente en segundo plano que protege al Explorador de Windows contra bloqueos de memoria.

---

## 4. 🛠️ Stack Tecnológico Fundamental

| Capa | Tecnologías | Propósito |
| :--- | :--- | :--- |
| **Backend Nativo** | Tauri v2, Rust 1.80+, Tokio, Rayon, Symphonia | E/S no bloqueante, análisis DSP rítmico, adaptadores de tags ID3/FLAC/MP4/WMA. |
| **Frontend UI** | React 19, TypeScript 5.7, Tailwind CSS 3.4 | Interfaz gráfica Obsidian Glass, componentes modulares y tipado estricto (0 `any`). |
| **Estado Global** | Zustand 5.0 | Gestión de estado desacoplada, reactiva y atómica por dominios. |
| **Virtualización** | `@tanstack/react-virtual` 3.13 | Renderizado en DOM exclusivo para nodos visibles en viewport. |
| **Audio Web** | Web Audio API | Motor de ecualización de 20 bandas y analizador FFT de espectro en tiempo real. |

---

## 5. 👑 Principios Directores

1. **Cero congelamientos de interfaz:** Ninguna operación de lectura, análisis o guardado puede congelar la ventana del usuario.
2. **Fidelidad al soporte físico:** El software respeta la historia del disco (45 RPM, LP, Casete, CD) y sus créditos reales.
3. **Verificabilidad empírica:** El rendimiento se mide con telemetría en equipos reales (PC y laptop), no con suposiciones.
4. **Docs-as-Code:** Toda modificación de código debe quedar reflejada de inmediato en la documentación.

---

## 6. Actualizar cuando

- Se actualicen versiones de los frameworks clave (Tauri, React, Rust).
- Cambie la misión, alcance o catálogo de capacidades nucleares del producto.
- Se incorpore un nuevo perfil de usuario o plataforma objetivo.
