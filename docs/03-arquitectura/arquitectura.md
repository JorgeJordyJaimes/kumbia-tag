# Arquitectura Técnica y Motor de Procesamiento: KumbiaTag

> **Propósito:** Describir la arquitectura de software, el modelo de concurrencia multihilo, el flujo de datos y los subsistemas de KumbiaTag.  
> **Responde a:** ¿Cómo interactúan el frontend de React y el backend de Rust? ¿Cómo se desacoplan las tareas de E/S y cómputo matemático? ¿Cómo funciona el motor de audio y la cadena de ecualización?  
> **Fuente principal de:** Diagramas de arquitectura, modelo de concurrencia (Tokio vs. Rayon), estructura modular del código y flujo de reproducción.  
> **No contiene (ver):** Mapeo de campos y etiquetas → [03-arquitectura/modelo-de-datos.md](./modelo-de-datos.md); Contrato de comandos IPC → [03-arquitectura/interfaces.md](./interfaces.md); Decisiones técnicas → [03-arquitectura/decisiones.md](./decisiones.md).  
> **Depende de:** [02-requisitos/requisitos.md](../02-requisitos/requisitos.md).  
> **Entregar a otra IA para:** Modificar el backend de Rust, agregar nuevos comandos IPC, optimizar el rendimiento del motor o implementar nuevos procesadores de audio.  
> **Estado:** VIGENTE · **Última revisión:** 2026-10-31 · **Describe la versión:** v0.1.0 / commit 600bbca  

---

## 1. 🌐 Visión Global del Sistema

KumbiaTag se implementa bajo los principios de **Clean Architecture** y **Domain-Driven Design (DDD)**, delimitando estrictamente las responsabilidades entre el proceso nativo del sistema operativo (Rust) y el proceso de renderizado web (Tauri Webview / React 19):

```mermaid
flowchart TD
    subgraph Frontend["1. Capa de Presentación (React 19 + TypeScript)"]
        UI["Interfaz Gráfica Virtualizada\n(TrackTable @tanstack/react-virtual)"]
        Stores["Zustand Stores\n(Library, Player, Equalizer, TaskQueue)"]
        AudioPipeline["Motor Web Audio\n(Preamp Gain -> 20 BiquadFilters -> Analyser FFT)"]
    end

    subgraph IPCBridge["2. Puente Asíncrono Tauri v2 IPC"]
        Commands["Comandos IPC invocables (invoke)"]
        Events["Emisión de eventos en streaming (emit)"]
    end

    subgraph Backend["3. Núcleo Nativo en Rust (src-tauri)"]
        Tokio["Runtime Asíncrono Tokio\n(E/S, Escaneo recursivo de directorios, Lectura/Escritura)"]
        Rayon["ThreadPool Paralelo Rayon\n(DSP, Decodificación PCM Symphonia, Cálculo FFT)"]
        Adapters["Adaptadores de Etiquetas Físicas\n(id3, metaflac, mp4ameta, wma)"]
    end

    UI --> Stores
    Stores --> Commands
    Commands --> Tokio
    Tokio --> Rayon
    Tokio --> Adapters
    Tokio -.-> Events
    Events -.-> Stores
```

---

## 2. ⚡ Modelo de Concurrencia y Desacoplamiento de Hilos

Para garantizar que la interfaz gráfica permanezca inmune a bloqueos con bibliotecas de más de 50.000 pistas, el backend divide sus operaciones en dos dominios de ejecución estancos:

1. **Tokio Async Runtime (E/S No Bloqueante):**
   - **Responsabilidad:** Escaneo recursivo del sistema de archivos (`walkdir`), lectura de cabeceras de metadatos, streaming de lotes de pistas hacia la UI y persistencia física de tags.
   - **Ventaja:** Evita el consumo de hilos nativos del sistema durante esperas de disco, permitiendo pausar o cancelar operaciones de lectura al instante.
2. **Rayon ThreadPool (Cómputo Matemático DSP Paralelo):**
   - **Responsabilidad:** Procesamiento intensivo de señal de audio (decodificación de muestras PCM con `symphonia`, transformada rápida de Fourier FFT y cálculo de autocorrelación para BPM).
   - **Ventaja:** Distribuye el cálculo rítmico entre todos los núcleos lógicos de la CPU al $100\%$ de eficiencia sin interferir en el hilo de la interfaz.
3. **Canales `crossbeam-channel`:**
   - Comunican los hilos de cálculo de Rayon con las tareas asíncronas de Tokio sin bloqueos de mutex ni contención de memoria.

---

## 3. 📂 Estructura Modular del Código Fuente

```text
src-tauri/src/
├── app/                  # Casos de uso de aplicación
│   ├── library_scanner.rs   # Orquestador de escaneo en segundo plano
│   ├── batch_tagger.rs      # Escritor concurrente de etiquetas
│   ├── dsp_runner.rs        # Planificador de tareas de análisis de audio
│   └── file_renamer.rs      # Renombrador transaccional en dos fases
├── commands/             # Controladores de entrada IPC expuestos al frontend
│   ├── library.rs           # scan_folder, read_audio_file, remap_path
│   ├── tags.rs              # save_track_tags, save_track_cover
│   ├── dsp.rs               # analyze_bpm_task, cancel_analysis
│   ├── renamer.rs           # preview_renames, apply_renames
│   └── virtualdj.rs         # parse_virtualdj_database, sync_vdj_bpm
├── domain/               # Entidades y objetos de valor puros
│   ├── track.rs             # Struct AudioMetadata y TrackFeatures
│   └── values/              # Bpm, CamelotKey, AudioFormat
└── infrastructure/       # Adaptadores de integración con librerías nativas
    ├── tags/                # Adaptadores: id3, metaflac, mp4, wma
    └── dsp/                 # Symphonia PCM decoder y analizador espectral
```

---

## 4. 📻 Flujo de Audio y Motor de Ecualización Web Audio

La reproducción en KumbiaTag implementa una estrategia de transporte híbrida y un pipeline de ecualización de alta fidelidad:

1. **Estrategia de Carga en Dos Fases:**
   - **Fase A (Protocolo de Recursos Directo):** Intenta reproducir mediante `convertFileSrc(path)`, transmitiendo directamente el flujo de audio local al elemento HTML5 Audio.
   - **Fase B (Respaldo Binario Rápido):** Si el sistema de archivos del sistema operativo restringe la letra de unidad, se activa de forma automática una lectura binaria directa mediante `@tauri-apps/plugin-fs`, creando un `Blob URL` en memoria instantáneo.
2. **Pipeline de Procesamiento Web Audio:**
   ```text
   [MediaElementSource] 
          │
          ▼
   [GainNode (Preamp -15dB a +15dB)]
          │
          ▼
   [Filtro 0: LowShelf 31Hz]
          │
          ▼
   [Filtros 1 al 18: Peaking 43Hz a 16kHz (Q=1.4)]
          │
          ▼
   [Filtro 19: HighShelf 22kHz]
          │
          ▼
   [AnalyserNode (FFT 256 bins para Visualizador de Espectro)]
          │
          ▼
   [AudioDestinationNode (Altavoces / Salida de Audio)]
   ```
3. **Suavizado de Ganancia (De-Clicking):** Todas las modificaciones de ganancia se aplican mediante `linearRampToValueAtTime` con ventana de 20 ms para eliminar clics o chasquidos durante la sintonización en vivo.

---

## 5. Actualizar cuando

- Se incorpore un nuevo adaptador de formato en la capa de infraestructura.
- Se agregue un nuevo subsistema nativo o controlador IPC.
- Se modifique la topología del pipeline de audio o ecualización.
