# 🛠️ Lineamientos de Desarrollo y Estándares de Código: KumbiaTag
> **Guía de Buenas Prácticas, Arquitectura de Software, Estándares de TypeScript/Rust y Flujo de Ramas Git**

---

## 1. 🎯 Propósito del Documento

Este documento establece los **estándares de ingeniería obligatorios** para cualquier desarrollador/a o agente de IA que contribuya al repositorio de **KumbiaTag**. Su objetivo es garantizar máxima mantenibilidad, rendimiento a 60 FPS sin fugas de memoria, robustez en el manejo de archivos en disco y consistencia visual en el frontend y backend.

---

## 2. 💎 Estándares Rigurosos de TypeScript y React

### 2.1. Política Estricta: Cero `any`
* **Prohibición Total:** Queda terminantemente prohibido el uso del tipo `any` en variables, argumentos de funciones, retornos o estados.
* **Tipado Centralizado:** Todos los tipos que cruzan la frontera IPC entre Rust y TypeScript residen en [`src/types/bindings.ts`](../src/types/bindings.ts) (`AudioMetadata`, `TrackSummary`, `MetadataUpdate`, `FolderStats`).
* Si un tipo es desconocido o provisional, debe emplearse `unknown` acompañado de guardas de tipo (*type guards*) o aserciones seguras (`as string`, etc.).

### 2.2. Virtualización Obligatoria en Tablas y Colecciones Masivas
* **Regla de Escala:** Nunca renderizar listas de más de 100 elementos mediante `.map()` directo dentro del DOM.
* **Uso de `@tanstack/react-virtual`:** Todas las tablas de pistas y mosaicos extensos deben implementarse utilizando `useVirtualizer`, renderizando únicamente los nodos que caben en el viewport visible para garantizar 60 FPS y consumo plano de memoria RAM.

### 2.3. Memoización Consciente y Prevención de Re-renders
* En componentes de alta frecuencia (como celdas de la tabla o barras de progreso):
  * Emplear `React.useMemo` para cálculos de agrupamiento, filtros de búsqueda y ordenamientos.
  * Emplear `React.useCallback` para manejadores de eventos pasados como props a componentes hijos.
  * Utilizar selectores atómicos en Zustand: `const tracks = useLibraryStore((s) => s.tracks);` en lugar de desestructurar el store completo para no re-renderizar ante cambios no relacionados.

### 2.4. Limpieza de Efectos y Suscripciones
* Todo `useEffect` que abra un `requestAnimationFrame`, un temporizador `setInterval`, o un evento de Tauri IPC (`listen`) **DEBE** retornar una función de limpieza (*cleanup function*) que cancele la suscripción.

---

## 3. 🦀 Estándares de Código en Rust (src-tauri)

### 3.1. Manejo Estricto de Errores (Cero `unwrap` o `panic!`)
* **Prohibición de Panics:** En código de producción y en comandos IPC invocables por el frontend (`src-tauri/src/commands/`), está prohibido el uso de `.unwrap()` o `.expect()` sobre resultados `Result` u `Option` que dependan de archivos externos o entradas del usuario.
* **Retorno Controlado:** Todo comando IPC debe retornar `Result<T, String>`, permitiendo al frontend recibir errores claros en bloques `catch` y mostrar notificaciones amigables en pantalla.

### 3.2. Concurrencia y Seguridad de Hilos
* **Tokio:** Reservado exclusivamente para operaciones de I/O no bloqueantes (recorrido de directorios, lectura de cabeceras, peticiones de red a APIs de letras).
* **Rayon:** Reservado para tareas matemáticas intensivas (decodificación PCM con `symphonia`, cálculo de FFT y correlación espectral de BPM/Camelot).
* Para comunicar progreso desde hilos de Rayon hacia Tokio, se emplea `crossbeam_channel::unbounded()` de paso de mensajes sin contención.

### 3.3. Principio de Abstracción por Traits
* Toda interacción con bibliotecas de etiquetas (`lofty`, `id3`, `metaflac`, `mp4ameta`) debe canalizarse a través del trait `TagRepository`. Ningún comando IPC debe manipular directamente archivos de audio sin pasar por el registro `TagRepositoryRegistry`.

---

## 4. 📂 Arquitectura Modular de Carpetas (Clean Architecture)

El código de la aplicación se distribuye bajo el patrón **Feature-Driven**:

```text
src/
├── components/          # Componentes transversales y universales (FormatBadge, MusicBeeBottomPlayer, etc.)
├── features/            # Módulos de dominio aislados
│   ├── batch-renamer/   # Motor de renombrado transaccional masivo
│   ├── dsp-analyzer/    # Análisis armónico y rítmico para DJs
│   ├── explorer/        # Explorador facetado por Grupos, Cantantes, Sellos y Discografía
│   ├── inspector/       # Editor lateral de metadatos y carátulas
│   ├── player/          # Vista Now Playing a pantalla completa con letras karaoke
│   └── track-table/     # Tabla virtualizada de alto rendimiento
├── hooks/               # Custom hooks de infraestructura y atajos de teclado
├── services/            # Integraciones HTTP externas (LRCLIB, AcoustID)
├── stores/              # Stores globales de Zustand
└── types/               # Contratos tipados sincronizados con Rust
```

---

## 5. 🗃️ Gestión de Estado Global con Zustand

El estado se segmenta en cinco stores desacoplados:

1. **`useLibraryStore`:**
   * Lista de pistas en memoria (`tracks: AudioMetadata[]`).
   * Rutas seleccionadas (`selectedPaths: Set<string>`).
   * Pista activa enfocada (`focusedTrackPath`).
   * Filtros de formato (`formatFilter`), carátula (`coverFilter`) y búsqueda de texto (`searchQuery`).
2. **`usePlayerStore`:**
   * Pista en reproducción actual (`currentTrack`).
   * Estado de transporte (`isPlaying`, `currentTime`, `duration`, `volume`, `isMuted`, `rating`).
   * Cola de reproducción (`queue`, `queueIndex`).
   * Modos de reproducción (`isShuffle`, `repeatMode`).
   * Letras sincronizadas en memoria (`lyrics`).
3. **`useNavigationStore`:**
   * Pestaña activa en la interfaz (`activeTab: 'editor' | 'explorer' | 'player'`).
4. **`useStatsStore`:**
   * Métricas y estadísticas de reproducción persistentes (top canciones más reproducidas).
5. **`useTaskQueueStore`:**
   * Seguimiento de trabajos en segundo plano (progreso del análisis DSP masivo y renombrado).

---

## 6. 🌿 Flujo Git y Reglas de Ramas

El repositorio sigue un protocolo riguroso establecido en [`GIT_RULES.md`](../GIT_RULES.md):

### 6.1. Verificación Previa Obligatoria Antes de Commit
Antes de ejecutar cualquier `git commit`, el agente o desarrollador debe ejecutar y verificar que ambos comandos finalicen sin errores:

```bash
npm run build
cargo check --manifest-path src-tauri/Cargo.toml
```

### 6.2. Convención de Commits en Español
Los mensajes de commit deben seguir el estándar Conventional Commits redactados en español claro y conciso:

```text
feat(player): implementar flujo horizontal de metadatos y estrellas doradas
fix(ui): eliminar vinilo saliente para evitar solapamiento en el explorador
refactor(dsp): optimizar decodificación pcm en hilos de rayon
docs(manual): añadir arquitectura técnica y manifiesto de preservación
```

### 6.3. Protocolo de Ramas para Opciones UI/UX
Para experimentos o propuestas de diseño visual alternativas, cada opción debe almacenarse en su rama correspondiente:
* **Opción 1:** `prueba-uiux`
* **Opción 2:** `prueba-uiux2`
* **Opción 3:** `prueba-uiux3`
* **Opción 4:** `prueba-uiux4`

La rama `main` se reserva para el código de producción estable y verificado.
