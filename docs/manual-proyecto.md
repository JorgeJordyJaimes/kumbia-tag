# 🎵 Manual Maestro del Proyecto KumbiaTag (MATA)
> **Modern Audio Tagger & DJ Analyzer (MATA) // Suite de Escritorio de Alto Rendimiento**  
> *Guía Maestra de Arquitectura, Flujo de Trabajo y Decisiones Consolidadas para Ingenieros y Agentes de IA*

---

## 1. 🎯 Visión General y Propósito del Proyecto

**KumbiaTag** es una suite de escritorio de alto rendimiento construida con **Tauri v2 + Rust** en el backend y **React 19 + TypeScript + Tailwind CSS** en el frontend. Está especialmente concebida para la **gestión masiva, catalogación fonográfica, análisis armónico para DJs (BPM y Rueda Camelot), etiquetado simultáneo y reproducción de audio de alta fidelidad** de colecciones musicales complejas, con especialización en los géneros de la cumbia peruana, chicha, tropical y discografías en soporte físico (1968–2005 y contemporáneo).

A diferencia de herramientas clásicas como *Mp3tag*, *Tag&Rename* o *Foobar2000*, KumbiaTag resuelve la lentitud y el congelamiento de la interfaz (*UI freezes*) cuando se operan bibliotecas con más de 10.000 a 50.000 pistas en discos locales o unidades externas (`D:`, `F:`, etc.), combinando la velocidad multihilo sin recolección de basura de Rust con la fluidez virtualizada de React a 60 FPS.

---

## 2. ⚡ Resumen de Decisiones de Arquitectura Consolidadas

Cualquier ingeniero o agente de IA que trabaje en este repositorio debe respetar las siguientes decisiones arquitectónicas consolidadas:

```mermaid
flowchart TD
    subgraph CoreDecisions["Decisiones Consolidadas de KumbiaTag"]
        D1["1. IPC Streaming Asíncrono\n(Tokio + Rust Channels hacia React)"]
        D2["2. Desacoplamiento CPU vs I/O\n(Rayon ThreadPool para DSP de BPM/Camelot)"]
        D3["3. Soporte Físico Estricto\n(Orden canónico: LP → Single → EP → Cassette → CD)"]
        D4["4. Desambiguación Grupo vs Cantante\n(Independencia de álbumes homónimos)"]
        D5["5. Sistema Cromático de Formatos\n(Colores universales para FLAC, WAV, MP3, etc.)"]
        D6["6. Audio Nativo sin Taint\n(HTML5 Audio directo con fallback a Blob binario)"]
        D7["7. Consola MusicBee Horizontal\n(Tema • Grupo • Album • Cantante • Genero • BPM)"]
        D8["8. Flujo Git de Ramas UI/UX\n(prueba-uiux, prueba-uiux2, prueba-uiux3, prueba-uiux4)"]
    end
```

### Detalle de las Decisiones:

1. **Escaneo en Streaming No Bloqueante (Tauri IPC):**
   El backend no envía un único array JSON monolítico gigante. Emite eventos continuos en streaming (`load_library_stream`) mientras procesa en paralelo, permitiendo al frontend pintar pistas inmediatamente en la tabla virtualizada.
2. **Desacoplamiento de Cómputo (I/O Tokio vs. DSP Rayon):**
   Las tareas de lectura/escritura de metadatos corren sobre el runtime asíncrono de Tokio. Las tareas de cómputo intensivo (decodificación PCM con `symphonia`, FFT para BPM y correlación de Pearson para notas Camelot) se ejecutan en un threadpool de trabajo dedicado en `rayon`.
3. **Soporte Físico y Jerarquía de Formatos:**
   En el Explorador de discografías y en la tabla de pistas, las producciones se ordenan bajo la realidad material del prensaje:
   $$\text{LP} \longrightarrow \text{Single (45 RPM)} \longrightarrow \text{EP} \longrightarrow \text{Cassette} \longrightarrow \text{CD}$$
   Se preserva el orden cronológico estricto por año y soporte físico (Lado A y Lado B).
4. **Desambiguación Fonográfica (Grupo vs. Cantante):**
   Un vocalista histórico (ej. Carlos Ramírez Centeno, Chacalón, Claudio Morán) pudo haber grabado para distintas agrupaciones con álbumes homónimos o títulos idénticos. KumbiaTag indexa y desglosa cada producción separándola por la clave del grupo o agrupación ejecutante, evitando fusiones accidentales de discografías.
5. **Sistema Cromático Universal de Formatos (`FormatBadge`):**
   Toda la aplicación unifica la identificación visual del formato de audio con colores canónicos inquebrantables (FLAC dorado, WAV púrpura, MP3 azul, M4A/AAC verde esmeralda, OGG naranja, AIFF cyan, WMA rojo, OPUS turquesa).
6. **Reproducción de Audio Directa y Nativa:**
   El motor de audio se alimenta del protocolo de recursos de Tauri (`asset.localhost`) con mecanismo de respaldo binario (`loadViaBlob`). Se descartan los grafos Web Audio destructivos para evitar que el navegador silencie pistas por políticas de origen cruzado (CORS).
7. **Consola Inferior MusicBee con Cadena Horizontal:**
   El reproductor permanente se estructura en un único renglón ergonómico de 16 unidades de alto: controles de transporte $\rightarrow$ volumen $\rightarrow$ barra fluorescente $\rightarrow$ tiempo transcurrido/restante $\rightarrow$ formato $\rightarrow$ segunda barra fluorescente $\rightarrow$ flujo horizontal (`Tema • Grupo • Album • Cantante • Genero • BPM`) $\rightarrow$ 5 estrellas con marco dorado $\rightarrow$ botón volver al editor.
8. **Regla de Ramas de Experimentación UI/UX:**
   Para pruebas de diseño visual e interfaces, cada alternativa se preserva en su propia rama de Git: `prueba-uiux` (Opción 1), `prueba-uiux2` (Opción 2), `prueba-uiux3` (Opción 3) y `prueba-uiux4` (Opción 4).

---

## 3. 📖 Secuencia Mandatoria de Lectura Documental

Cualquier nuevo agente o desarrollador que se incorpore al proyecto debe leer los documentos en el siguiente orden secuencial:

```mermaid
flowchart TD
    D1["1. docs/manual-proyecto.md\n(Este documento: mapa maestro y arquitectura general)"] --> D2["2. docs/manifiesto-arquitectura.md\n(El porqué del proyecto, soporte físico y contexto sociocultural)"]
    D2 --> D3["3. docs/arquitectura-tecnica.md\n(Puente IPC, Tokio, Rayon, Lofty, DSP y Tauri v2)"]
    D3 --> D4["4. docs/lineamientos-desarrollo.md\n(Estándares TypeScript, Rust, stores de Zustand y flujo Git)"]
    D4 --> D5["5. docs/manual-catalogacion-e-ingesta.md\n(Metodología de metadatos, tags Camelot/BPM y batch rename)"]
    D5 --> D6["6. docs/estilo-uiux.md\n(Sistema de diseño: Hardware Maquinado & Obsidian Glass)"]
```

---

## 4. 📂 Estructura Canónica de Directorios del Repositorio

El proyecto mantiene una estructura limpia bajo estándares POSIX:

```text
editor-etiquetas/
├── docs/                                # Documentación canónica (Docs-as-Code)
│   ├── manual-proyecto.md               # Este manual maestro para humanos y agentes
│   ├── arquitectura-tecnica.md          # Especificación profunda del motor Rust y Tauri IPC
│   ├── manifiesto-arquitectura.md       # Manifiesto histórico, patrimonial y musical
│   ├── lineamientos-desarrollo.md       # Estándares de TypeScript, Rust, pruebas y Git
│   ├── manual-catalogacion-e-ingesta.md # Manual de etiquetado, normalización y metadatos
│   └── estilo-uiux.md                   # Sistema de diseño: Hardware Maquinado & Obsidian Glass
├── src/                                 # Frontend de la aplicación (React 19 + TypeScript)
│   ├── components/                      # Componentes UI reutilizables
│   │   ├── FormatBadge.tsx              # Badge cromático universal de formato de audio
│   │   ├── HoverMarqueeText.tsx         # Marquesina suave al hacer hover sobre textos largos
│   │   ├── MusicBeeBottomPlayer.tsx     # Consola inferior permanente de reproducción
│   │   ├── SpectrumVisualizer.tsx       # Componente visualizador reactivo de frecuencias
│   │   └── ui/                          # Primitivas de formulario y modales
│   ├── features/                        # Módulos de dominio desacoplados (Feature-Driven)
│   │   ├── batch-renamer/               # Modal y lógica de renombrado transaccional en lote
│   │   ├── dsp-analyzer/                # Modal de análisis masivo de BPM y Key Camelot
│   │   ├── explorer/                    # Vista Explorador (discografía, cantantes, grupos)
│   │   │   └── ExplorerView.tsx         # Catálogo facetado y discografía tipo showcase
│   │   ├── inspector/                   # Panel lateral de edición de etiquetas ID3/FLAC
│   │   │   └── MetadataEditor.tsx       # Formulario y gestor de carátula Dropzone
│   │   ├── player/                      # Vista Reproductor inmersivo a pantalla completa
│   │   │   └── PlayerView.tsx           # Portada completa y letras sincronizadas karaoke
│   │   └── track-table/                 # Tabla virtualizada de alto rendimiento
│   │       ├── TrackTable.tsx           # Contenedor virtualizado @tanstack/react-virtual
│   │       └── TableColumns.tsx         # Definición de columnas y ordenamiento
│   ├── hooks/                           # Custom React Hooks (useFileSystem, useKeyboardShortcuts)
│   ├── services/                        # Servicios de integración externa (lyricsService / LRCLIB)
│   ├── stores/                          # Stores globales Zustand
│   │   ├── useLibraryStore.ts           # Estado de la biblioteca, pistas, selecciones y filtros
│   │   ├── useNavigationStore.ts        # Pestaña activa ('editor' | 'explorer' | 'player')
│   │   ├── usePlayerStore.ts            # Motor y cola de reproducción de audio
│   │   ├── useStatsStore.ts             # Estadísticas de reproducción (top más reproducidas)
│   │   └── useTaskQueueStore.ts         # Cola de tareas en segundo plano (DSP / Renombrado)
│   ├── types/                           # Contratos TypeScript sincronizados con Rust
│   │   └── bindings.ts                  # AudioMetadata, TrackSummary, MetadataUpdate
│   ├── App.tsx                          # Shell principal de la aplicación y layouts
│   └── main.tsx                         # Punto de entrada de React en el DOM
├── src-tauri/                           # Backend de alto rendimiento en Rust (Tauri v2)
│   ├── src/
│   │   ├── app/                         # Casos de uso de aplicación (LibraryScanner, DspJobRunner)
│   │   ├── commands/                    # Controladores IPC invocables desde el frontend
│   │   │   ├── library.rs               # Escaneo y lectura de carpetas en streaming
│   │   │   ├── tags.rs                  # Lectura y guardado de etiquetas físicas en archivos
│   │   │   ├── dsp.rs                   # Procesamiento de BPM y Tonalidad armónica
│   │   │   └── renamer.rs               # Previsualización y ejecución de renombrado
│   │   ├── domain/                      # Entidades del dominio (Track, Metadata, Key, Bpm)
│   │   ├── infrastructure/              # Adaptadores de audio, ID3, Lofty y sistema de archivos
│   │   ├── lib.rs                       # Configuración y plugins de Tauri v2
│   │   └── main.rs                      # Entry point de la aplicación en Rust
│   ├── Cargo.toml                       # Dependencias de Rust (symphonia, lofty, id3, rayon, tokio)
│   └── tauri.conf.json                  # Configuración de ventanas, seguridad y permisos Tauri
├── package.json                         # Dependencias npm y scripts del frontend
└── vite.config.ts                       # Configuración de Vite y plugin de Tauri
```

---

## 5. 🚀 Entorno de Desarrollo y Scripts de Ejecución

### Requisitos Previos:
* **Node.js:** v18.0 o superior (recomendado v20 LTS).
* **Rust & Cargo:** Versión stable (1.75+).
* **OS:** Windows 10/11, macOS o Linux con dependencias de WebKit2 / WebView2 instaladas.

### Comandos de Ejecución y Validación:

| Comando | Acción |
| :--- | :--- |
| `npm install` | Instala todas las dependencias de React, Vite y Tailwind CSS. |
| `npm run tauri dev` | Inicia el entorno de desarrollo con Hot-Reload en frontend y compilación Rust. |
| `npm run build` | Ejecuta el linter/typecheck de TypeScript (`tsc`) y construye el bundle con Vite. |
| `cargo check --manifest-path src-tauri/Cargo.toml` | Valida la sintaxis, tipos y préstamos de memoria en Rust sin compilar binarios. |
| `cargo test --manifest-path src-tauri/Cargo.toml` | Ejecuta las pruebas unitarias del motor de audio y adaptadores de tags. |
| `npm run tauri build` | Empaqueta el instalador ejecutable de escritorio de KumbiaTag (.msi o .exe). |

---

## 6. 🛡️ Compromiso de Calidad y Git Rules

Todo commit que ingrese al repositorio debe:
1. **Verificar compilación limpia antes del commit:** `npm run build` y `cargo check` deben pasar con código de salida `0` y sin errores de TypeScript.
2. **Mensajes semánticos en español:** Convenciones de Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `perf:`).
3. **Puntualidad en la sincronización:** Todo cambio validado en local debe subirse de inmediato a `origin main`.
