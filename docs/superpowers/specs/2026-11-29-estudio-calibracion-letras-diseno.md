# Estudio de Calibración de Letras y Timestamps

> **Fecha:** 2026-11-29  
> **Estado:** APROBADO · 2026-11-29  
> **Alcance:** nueva superficie de calibración de letras, con vista integrada a pantalla completa y ventana opcional en segunda pantalla. No cambia el formato LRC ni el render normal del karaoke.  
> **Estado de implementación (2026-12-06):** la **Fase 1 integrada** (host, workspace, filas, transporte, cola y guardado) y la **Fase 2** (ventana independiente, segunda pantalla, sesión compartida y eventos entre ventanas) están implementadas. La ventana reutiliza el mismo workspace y store; la sesión vive en memoria en Rust y no se persiste en disco. La **prueba física de dos pantallas quedó validada por el propietario el 2026-12-06**: apertura maximizada en el monitor secundario, sesión compartida sin doble audio, guardado de letras parciales, marcadores `♪`/`♫` sin tiempo y cierre con retorno de foco.

## 1. Intención

Hoy la calibración está repartida entre dos lugares:

- `ExpandedTextModal` edita el texto de la letra, pero no el tiempo.
- `KaraokeStage` (modos `edit` y `tap_record`) edita los timestamps, pero vive dentro del Reproductor, con la cola y los paneles alrededor.

En una pantalla pequeña, el espacio útil se reduce y el flujo obliga a alternar entre texto y tiempos. El objetivo es un **Estudio de letras**: una sola superficie, a pantalla completa, donde se pueda escuchar, escribir, marcar y ajustar cada verso, y avanzar a la siguiente canción sin salir.

La vista integrada es el modo predeterminado porque funciona en la laptop de una sola pantalla. La ventana independiente queda como opción para el PC con segunda pantalla.

## 2. Objetivos

1. Un espacio de trabajo que ocupe toda la ventana y oculte la interfaz principal mientras se calibra.
2. Editar el texto de cada verso y su timestamp en la misma fila, sin perder tiempos al cambiar el texto.
3. Escuchar, marcar y ajustar sin cambiar de pantalla.
4. Procesar varias canciones seguidas con una cola, progreso y “Guardar y siguiente”.
5. Vista integrada por defecto; ventana independiente opcional, con opción de abrir directamente en la segunda pantalla.
6. Guardar en las etiquetas del archivo y reflejar el cambio en la ventana principal.
7. Mantener el reproductor normal, el Explorador y el render del karaoke sin cambios.

## 3. No objetivos

- Transcripción automática, alineación forzada ni reconocimiento de voz.
- Cambiar el formato LRC, los marcadores `♪`/`♫` o el render del karaoke.
- Un editor de audio tipo DAW, forma de onda editable o time-stretch avanzado.
- Compartir el mismo elemento de audio entre la ventana principal y la ventana de calibración.
- Sincronización en la nube o multiusuario.
- Reordenar versos con arrastre en la primera versión.

## 4. Restricciones

- React 18 + Zustand + Tauri v2. Sin dependencias nuevas para el núcleo.
- La ventana nueva necesita su propio `label` en `src-tauri/capabilities/default.json`; hoy solo existe `main`.
- El scope `asset` es de la aplicación y se amplía al cargar la biblioteca; la ventana nueva puede usar el mismo scope. Si falla, se reutiliza el respaldo `read_audio_file` + Blob.
- El índice guarda `lyrics: null`; la letra se lee bajo demanda con `read_tracks_metadata`.
- `saveSyncedLyrics` está acoplado a `usePlayerStore`. Hay que extraer un servicio de persistencia reutilizable por las dos ventanas.
- El atajo global de Espacio de `App.tsx` no debe dispararse mientras se escribe en un campo.
- La biblioteca real ronda 6.900 pistas; la cola no debe cargar letras de todas a la vez.
- La ventana principal tiene mínimos de 980×650; la vista integrada debe funcionar en esa medida.

## 5. Enfoques considerados

### A. Solo vista integrada a pantalla completa

Una vista que reemplaza el layout principal, sin ventana nueva. Es la opción más simple y reutiliza el reproductor y el estado actual. No permite mover la calibración a otro monitor ni redimensionarla aparte. En la laptop es suficiente; en el PC con segunda pantalla se queda corta.

### B. Solo ventana independiente

Una `WebviewWindow` dedicada. Da independencia real, pero en la laptop obliga a una ventana sobre otra y añade sincronización de audio, sesión, guardado y cierre. No es la mejor opción por defecto para una sola pantalla.

### C. Híbrido: un componente, dos hosts (elegida)

Se extrae un `LyricsCalibrationWorkspace` compartido. La vista integrada lo monta a pantalla completa dentro de la ventana principal; la ventana independiente monta el mismo componente en una `WebviewWindow` y se usa para la segunda pantalla. Una sola sesión activa a la vez.

**Decisión:** C. La vista integrada es el modo predeterminado; “Abrir en ventana” y “Abrir en segunda pantalla” son opciones.

## 6. Diseño

### 6.1. Arquitectura de componentes

```text
LyricsCalibrationWorkspace        ← UI compartida (lista de versos + transporte + cola)
├── CalibrationLineRow            ← texto editable + timestamp + acciones
├── CalibrationTransport          ← play/pause, seek, loop, velocidad, marcar
├── CalibrationQueuePanel          ← progreso, anterior/siguiente, filtros
└── CalibrationHeader             ← título, guardar, cerrar, abrir en ventana

useLyricsCalibrationStore         ← sesión, draft, modo, dirty, undo/redo
services/lyricsPersistence.ts     ← guardar LRC en el tag sin depender del player
features/lyrics-calibration/
├── LyricsCalibrationHost.tsx     ← host integrado (ventana principal)
├── LyricsCalibrationWindow.tsx   ← host ventana independiente
├── calibrationQueue.ts           ← construcción/filtrado de la cola
├── calibrationKeyboard.ts        ← mapa de atajos puro
└── calibrationUtils.ts           ← edición de líneas, stamp, nudge, undo
```

`LyricsCalibrationWorkspace` no conoce la ventana ni el reproductor. Recibe:

```ts
interface CalibrationTransport {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  play(): void;
  pause(): void;
  seek(time: number): void;
  setRate?(rate: number): void;
}

interface CalibrationWorkspaceProps {
  host: "integrated" | "window";
  queue: CalibrationQueueItem[];
  startIndex: number;
  track: AudioMetadata;
  lines: LyricLine[];
  transport: CalibrationTransport;
  onLinesChange(lines: LyricLine[]): void;
  onSave(): Promise<boolean>;
  onNext(): void;
  onPrev(): void;
  onClose(): void;
  onOpenWindow?(): void;
}
```

- **Ambos hosts usan un `CalibrationAudioEngine` propio** (un `HTMLAudioElement` dedicado). El host integrado pausa el reproductor principal y **no toca su cola, su pista ni `trackStats`**; el host ventana hace lo mismo. Así calibrar no cuenta como reproducción ni reemplaza la cola del usuario.
- El transporte es el mismo en los dos hosts; solo cambia el ciclo de vida del host. La cola se construye en el host integrado y llega desde Rust en la ventana.
- El workspace es el mismo en ambos hosts; no se duplica la UI.

### 6.2. Estado de la sesión

```ts
type CalibrationMode = "text" | "sync" | "fine";

interface CalibrationQueueItem {
  path: string;
  title: string;
  artist: string;
  hasLyrics: boolean;
  durationSecs?: number;
}

interface LyricsCalibrationState {
  isOpen: boolean;
  host: "integrated" | "window";
  queue: CalibrationQueueItem[];
  index: number;
  lines: LyricLine[];
  mode: CalibrationMode;
  activeLineIndex: number;
  playback: {
    currentTime: number;
    rate: number;
    loop: { start: number; end: number } | null;
  };
  dirty: boolean;
  undoStack: LyricLine[][];
  redoStack: LyricLine[][];
}
```

- `lines` es la fuente de verdad, no un `textarea`. Editar texto cambia `line.text` y conserva `line.time`, `line.kind` e `isStanzaStart`.
- Añadir una línea crea `{ time: -1, text: "" }`; eliminar una línea no reordena los tiempos de las demás.
- El LRC se genera solo al guardar con `formatLinesToLrc`.
- `dirty` se activa con cualquier cambio y se limpia al guardar.
- La pila de undo/redo guarda copias de `LyricLine[]` (máximo 50).

### 6.3. Layout y experiencia

```text
┌─────────────────────────────────────────────────────────────────────┐
│ ← Volver   12 / 80   Título — Artista                    Guardar    │
├──────────────────────────────────┬──────────────────────────────────┤
│ LETRA                            │ TRANSPORTE                       │
│ [editor de texto en vivo...]     │ ▶ 00:12.40 / 03:45  [Bucle A-B]  │
│                                  │ VERSO ACTIVO                     │
│                                  │ [Marcar inicio] [Marcar final]   │
│                                  │ TIMESTAMPS                       │
│                                  │ 01 [In 00:12.40] [Fin 00:18.10]  │
│                                  │ 02 [In 00:18.10] [Fin --:--.--]  │
├──────────────────────────────────┤ ...                              │
│ EN COLA                          │                                  │
│ [pista actual] [Anterior/Siguiente]                                 │
└──────────────────────────────────┴──────────────────────────────────┘
```

- **Cabecera:** volver/cerrar, progreso de la cola, título y artista, estado `PENDIENTE`, botón Guardar y botón **Abrir en ventana** / **Abrir en segunda pantalla** (implementados). El botón de ventana no aparece dentro de la propia ventana independiente.
- **Columna izquierda — LETRA:** editor de texto grande con una línea por cada `LyricLine`. Cada cambio se reconcilia con `mergeLyricsText` y actualiza TIMESTAMPS al instante. Editar una línea conserva sus timestamps; insertar una línea en medio no desplaza los tiempos de las demás. Los renglones vacíos son espacios `♪`/`♫`. El cursor marca la línea activa y el pie muestra `Línea N`. Acciones: `Línea` (añade una línea vacía al final y deja el cursor en ella) y `Pegar letra` (reemplaza el borrador desde el portapapeles).
- **Columna izquierda — EN COLA:** debajo de LETRA, con la pista actual resaltada en lima, anterior/siguiente y “Guardar y siguiente”. La lista se ventanea a ±6 pistas alrededor de la actual (muestra `Mostrando X–Y de N` y el total) y el panel está memoizado para no reconstruir miles de botones en cada `timeupdate`. Los filtros “Todas / Con letra / Seleccionadas” del diseño original **no están implementados**; la cola actual usa la selección, las pistas visibles o la biblioteca como respaldo.
- **Columna derecha — TRANSPORTE y VERSO ACTIVO:** transporte grande, tiempo actual, barra de búsqueda, loop A-B, velocidad (0.5×–1.5×) y botones **Marcar inicio** / **Marcar final** (ambos avanzan). Debajo, la tarjeta **VERSO ACTIVO** con texto y tiempos.
- **Columna derecha — TIMESTAMPS:** justo debajo de VERSO ACTIVO, la lista de versos con filas memoizadas. Cada fila:
  - número y **dos chips**: inicio y final (`--:--.--` cuando faltan);
  - texto editable en una sola línea (o dos si el verso es largo), sincronizado con LETRA;
  - estado (sin marcar / inicio / final / completa / ancla / pasaje / nota / espacio);
  - acciones: escuchar desde este verso, marcar inicio, marcar final, ajustar el inicio ±50 ms, borrar ambos tiempos, insertar pasaje/nota **sin tiempo** (en el mismo renglón si la fila está vacía; si no, justo debajo) y eliminar línea.
  - **Fila activa:** borde lima, fondo lima translúcido y barra izquierda de 3 px. Es la línea que se está sincronizando.
- **Responsive:** ancho ≥ 1100 px, dos columnas `1fr` / `1.1fr`; ancho menor, una columna con LETRA, EN COLA, TRANSPORTE, VERSO ACTIVO y TIMESTAMPS apilados con scroll. Los títulos de sección usan lima (`lime-700`/`lime-300`) para destacar sobre el fondo oscuro.
- **Host integrado:** se monta en un portal `fixed inset-0` sobre el layout principal, no lo desmonta. Así la tabla y el editor conservan sus cambios sin guardar. Maximizar/restaurar la ventana principal al abrir/cerrar es una mejora planificada y no está implementada.

### 6.4. Escribir y sincronizar a la vez

La interacción principal combina el editor LETRA con la lista TIMESTAMPS:

- **LETRA** muestra una línea por `LyricLine`. Al escribir, `mergeLyricsText` reconcilia el texto con las líneas existentes y conserva `time`, `endTime`, tipo y estrofa; la lista TIMESTAMPS se actualiza al instante.
- `Enter` en LETRA inserta un salto de línea y crea la fila correspondiente en TIMESTAMPS. Los renglones vacíos se convierten en espacios `♪`/`♫`.
- Pulsar el número, el estado o el hueco de una fila de TIMESTAMPS enfoca su campo de texto; los botones y chips conservan su interacción.
- La línea donde está el cursor pasa a ser la línea activa: TIMESTAMPS la resalta en lima y los botones grandes/`F2` actúan sobre ella.
- En el campo de texto de una fila de TIMESTAMPS, `Enter` confirma el texto y pasa el foco a la siguiente. **No pisa un tiempo existente.**
- En modo **Sincronizar**, si la fila no tiene tiempo, `Enter` además marca el **inicio** con el tiempo actual y avanza. Si ya tiene tiempo, solo confirma el texto y avanza; para re-marcar el inicio se usa `F2`, `Ctrl+Espacio` o el botón `Inicio` de la fila.
- En modo **Texto**, `Enter` solo confirma y avanza; no marca. En modo **Ajuste fino**, `Enter` confirma el texto; los tiempos se editan con los chips o los ±ms.
- `Marcar inicio` y `Marcar final` son los dos botones grandes del transporte; ambos usan el tiempo vivo del audio y **avanzan a la siguiente línea**. `Marcar final` **no requiere** que la línea tenga inicio: es la base del flujo «solo finales». Los botones pequeños `Inicio`/`Final` de cada fila marcan el mismo extremo sin avanzar, para completar una línea sin volver a seleccionarla.
- `Cerrar huecos` deriva inicios desde finales: **el inicio de la primera línea no se calcula**, debe marcarse a mano; cada línea siguiente sin inicio recibe `final anterior + 20 ms`; si una línea ya tiene inicio y deja un hueco de hasta 1 s, el final anterior se estira hasta `inicio − 20 ms`; los huecos mayores se dejan intactos y los espacios vacíos de estrofa no rompen la cadena. Un diálogo muestra el plan antes de aplicarlo y avisa de las líneas que seguirían con final pero sin inicio. El guardado no se bloquea: un final sin inicio se serializa como texto + ancla de fin y se recupera al cargar.
- El final de cada línea se guarda como un ancla `[mm:ss.cc]` inmediatamente después de su línea; al cargar, `loadCalibrationLines` pliega ese ancla en `endTime` para que la fila muestre inicio y final juntos.
- `Shift+Enter` en TIMESTAMPS: inserta una línea nueva debajo, sin tiempo, la selecciona y enfoca su campo.
- `Línea` (encabezado de LETRA): añade una línea vacía al final y deja el cursor en el editor.
- `Pegar letra` (encabezado de LETRA): lee el portapapeles, lo interpreta como LRC o letra plana con `parseLrc`, reemplaza el borrador, enfoca el editor y pasa a modo `Ajuste fino` si trae tiempos o `Sincronizar` si es plana. Si hay cambios sin guardar, pide confirmación; un portapapeles vacío no hace nada.
- `Cerrar huecos` (encabezado de TIMESTAMPS): exige que la primera línea tenga inicio manual; si falta, avisa y no abre el diálogo. Después calcula un plan con `planCloseGaps`, lo muestra en un diálogo modal con los inicios que generará y los finales que estirará, y solo lo aplica al confirmar. `Esc` cancela y `Tab` se queda dentro del diálogo.
- `Borrar timestamps` (encabezado de TIMESTAMPS): pide confirmación y borra todos los inicios y finales del borrador, conservando texto y estructura; `Guardar` persiste el cambio.
- **Renglones vacíos:** `loadCalibrationLines` reconstruye cada separación de estrofa como una fila `Espacio` sin tiempo. Al activarla, `Insertar pasaje`/`Insertar nota` la convierten en `♪`/`♫` **en el mismo renglón**, conservando su final si ya estaba marcado; si la fila tiene texto o es un ancla de tiempo, el marcador se inserta debajo. El marcador **nace sin inicio** (`time: -1`) y se sincroniza después con los controles; al guardar, un espacio sin marcar se serializa como línea en blanco.
- `Ctrl+Enter`: guarda.
- `Espacio`: play/pausa cuando el foco no está en un campo de texto.
- `F2` o `Ctrl+Espacio`: marca/sobrescribe el **inicio** de la línea seleccionada sin importar el foco; así se puede escribir y marcar sin soltar el teclado.
- `Ctrl+Z` / `Ctrl+Shift+Z`: deshacer/rehacer. Se guarda **un snapshot por acción discreta** (marcar, ajustar, insertar/eliminar, pegar/importar); el texto se agrupa por campo al salir o tras 500 ms de inactividad. Dentro de un input, `Ctrl+Z` es el undo nativo del texto; fuera del input, el de la sesión.
- `[` / `]`: −50 / +50 ms; `Shift+[` / `Shift+]`: −200 / +200 ms.
- `L`: loop del verso actual; `Esc`: salir del modo o cerrar con confirmación si hay cambios.
- **Aislamiento modal:** mientras el estudio está abierto, los atajos globales de la ventana de fondo (la tabla del Editor, el `Espacio` de `App` y `Ctrl+F/O/Shift+C/V` de la barra) se ignoran. Un `Enter` perdido no puede reproducir la pista seleccionada en el reproductor principal.

El modo **Texto** sirve para pegar, importar y corregir sin marcar. El modo **Sincronizar** sirve para tap con Espacio/F2. El modo **Ajuste fino** prioriza los chips de tiempo, los ±ms y el fin de verso. LETRA y TIMESTAMPS comparten la misma lista; no hay que cambiar de pantalla ni hay dos borradores. El flujo **solo finales** tampoco depende del modo: se marca el final de cada verso con el botón grande y después se pulsa `Cerrar huecos` para derivar los inicios.

### 6.5. Flujo de apertura

**Desde el Editor o el Reproductor:**

1. El usuario pulsa **Calibrar letra**.
2. Se construye la cola con el origen:
   - Editor: pistas visibles filtradas (o selección) y la pista actual como inicio.
   - Reproductor: la cola de reproducción actual.
   - Ventana: la cola recibida desde la ventana principal.
3. Se abre la vista integrada a pantalla completa; la barra superior y el reproductor inferior se ocultan.
4. Si el usuario pulsa **Abrir en ventana** / **Abrir en segunda pantalla**:
   - se confirma la edición de texto pendiente;
   - se guarda la sesión en Rust con la pista, la cola, el índice, el borrador, el tiempo actual, la velocidad, el loop A-B y el verso activo;
   - la vista integrada se cierra y el audio del estudio se pausa;
   - la ventana nueva carga la sesión y su propio audio, y arranca en pausa en el mismo tiempo, velocidad y verso.
5. Si hay segunda pantalla, el botón se etiqueta **Abrir en segunda pantalla** y la ventana se coloca allí maximizada; si no, se etiqueta **Abrir en ventana** y se centra.

**Cierre:**

- Vista integrada: vuelve a la pestaña anterior.
- Ventana: pide confirmación si hay cambios sin guardar, emite `lyrics-calibration-closed` y la ventana principal recupera el foco. El reproductor principal queda pausado en la pista y el tiempo que tenía antes de abrir el estudio.
- Si hay cambios sin guardar, se pide confirmación antes de cerrar o cambiar de pista. La confirmación usa `confirmAction` (`src/lib/confirm.ts`), que espera el diálogo asíncrono de `@tauri-apps/plugin-dialog`: **Seguir aquí / Seguir editando** mantiene la pista o la ventana abierta y conserva el borrador; **Descartar y cambiar / Descartar y cerrar** continúa **sin guardar**. Para guardar se usa **Guardar** o **Guardar y siguiente**. No se debe usar `window.confirm` de forma síncrona porque el plugin lo sustituye por una promesa.

### 6.6. Ventana independiente y segunda pantalla

La ventana independiente reutiliza `LyricsCalibrationWorkspace` y `useLyricsCalibrationStore`. Se abre con la URL `index.html?calibration=1`; `main.tsx` detecta el parámetro y monta `LyricsCalibrationWindow` en lugar de `App`.

- Comando Rust `open_lyrics_calibration_window`:
  - recibe la sesión (pista, cola, índice, borrador, tiempo, velocidad, loop y verso activo) y el destino;
  - si la ventana ya existe, la enfoca y actualiza la sesión;
  - si no, crea `WebviewWindowBuilder` con label `lyrics-calibration`, URL `index.html?calibration=1`, tamaño inicial 1280×900, mínimo 960×640, resizable;
  - si el destino es la segunda pantalla, elige el primer monitor distinto del monitor de la ventana principal y la maximiza allí; si no, la centra.
- `src/main.tsx` detecta `?calibration=1` y renderiza `LyricsCalibrationWindow` en lugar de `App`.
- La ventana nueva obtiene la sesión con `get_lyrics_calibration_session`; si no hay sesión, muestra un error y ofrece cerrar.
- `focus_lyrics_calibration_window` enfoca la ventana si ya existe; `openCalibration` la usa para no abrir una segunda sesión integrada.
- Capabilities: `lyrics-calibration` está en `windows` de `src-tauri/capabilities/default.json`, con `core:default`, `dialog:default`, `fs:default`, `core:window:allow-close`, `core:window:allow-destroy` y `core:window:allow-set-focus`.
- La ventana nueva usa el mismo scope `asset` de la app; si la reproducción directa falla, usa `read_audio_file` + Blob.
- El audio de la ventana nueva es independiente: la principal se pausa al abrir y la ventana arranca pausada en el mismo tiempo, velocidad y verso.

### 6.7. Guardado y sincronización con la ventana principal

- Extraer `saveLyricsForTrack(path, lines)` en `src/services/lyricsPersistence.ts`:
  - formatea el LRC;
  - valida que la pista siga existiendo;
  - llama a `ipc.tags.saveTracksMetadata`;
  - devuelve `{ ok, lrc, error? }`.
- `usePlayerStore.saveSyncedLyrics` pasa a delegar en ese servicio y conserva su validación de pista activa.
- La vista integrada actualiza `useLibraryStore` y `usePlayerStore` directamente.
- La vista integrada emite el aviso local `emitCalibrationSaved`; `MetadataEditor` escucha y actualiza solo su campo de letra si la ruta coincide, sin recargar el resto del formulario ni perder otros cambios sin guardar.
- La ventana nueva guarda con el servicio y emite el evento Tauri `lyrics-calibration-saved` con `{ path, lrc }`; la ventana principal escucha, actualiza biblioteca/reproductor y reenvía el aviso local al inspector.
- Si el guardado falla, el estudio mantiene `dirty` y muestra el error; no avanza de pista.
- No se guarda automáticamente al cerrar: se pregunta.

### 6.8. Persistencia de la sesión y la cola

- `CalibrationSession` en Rust (estado `Mutex<Option<...>>`) con la cola y el índice actual; no se guarda en disco.
- La cola se construye en la ventana principal y se envía con la apertura. Para 6.900 pistas se envían solo `path`, `title`, `artist`, `hasLyrics` y `durationSecs`; las letras se leen bajo demanda.
- La ventana nueva no carga la biblioteca completa: solo la pista actual y la cola.
- Si el usuario cambia de pista en la cola, se carga su metadata/letra con `read_tracks_metadata`; si no tiene letra, se muestra el estado vacío.

### 6.9. Archivos afectados

- Nuevos:
  - `src/features/lyrics-calibration/LyricsCalibrationWorkspace.tsx`
  - `src/features/lyrics-calibration/LyricsCalibrationHost.tsx`
  - `src/features/lyrics-calibration/LyricsCalibrationWindow.tsx`
  - `src/features/lyrics-calibration/CalibrationLineRow.tsx`
  - `src/features/lyrics-calibration/CalibrationTransport.tsx`
  - `src/features/lyrics-calibration/CalibrationQueuePanel.tsx`
  - `src/features/lyrics-calibration/calibrationQueue.ts`
  - `src/features/lyrics-calibration/calibrationUtils.ts`
  - `src/features/lyrics-calibration/calibrationKeyboard.ts`
  - `src/features/lyrics-calibration/calibrationEvents.ts`
  - `src/stores/useLyricsCalibrationStore.ts`
  - `src/services/lyricsPersistence.ts`
  - `src-tauri/src/commands/window.rs`
  - `src/features/lyrics-calibration/calibrationWindow.ts`
- Modificados:
  - `src/main.tsx` (rama `?calibration=1`)
  - `src/App.tsx` (host integrado y eventos de guardado/cierre entre ventanas)
  - `src/features/player/KaraokeStage.tsx` (el botón Calibrar abre el estudio y se retira el modo incrustado)
  - `src/features/player/PlayerView.tsx` (botón “Editar timestamps”)
  - `src/features/inspector/MetadataEditor.tsx` (botón “Calibrar letra” junto a Expandir, solo con una pista seleccionada)
  - `src/lib/ipc.ts`, `src/types/bindings.ts`
  - `src-tauri/src/lib.rs`, `src-tauri/capabilities/default.json`
  - `docs/03-arquitectura/interfaces.md`, `arquitectura.md`, `decisiones.md`
  - `docs/04-diseno/pantallas.md`, `docs/06-calidad/pruebas.md`, `docs/07-gestion/changelog.md`

### 6.10. Casos límite

- Pista sin letra: estado vacío con `+ Línea`, `Pegar letra` y transporte; se puede escribir desde cero. El importador de archivos `.lrc` no forma parte de la Fase 1 (queda en la fase de pulido).
- Letra plana sin timestamps: el parser actual interpola tiempos sintéticos (`synced === false`). El estudio debe tratarlos como **no marcados** (`time = -1` al cargar) para mostrar `--:--.--` y no guardar tiempos inventados; el botón “Distribuir automáticamente” es explícito (fase 3).
- Letra con anclas, pasajes y notas: las anclas que siguen a un verso se pliegan en su `endTime` y se vuelven a serializar al guardar; pasajes y notas se conservan y se distinguen visualmente. Un final sin inicio se escribe como texto + ancla y se recupera al cargar; las notas y pasajes se insertan sin tiempo y se sincronizan después.
- Letras muy largas: las filas están memoizadas y la cola se ventanea alrededor de la pista actual; la virtualización fina de la letra queda para la fase de pulido.
- Pista muy larga: transporte con seek; loop A-B; no se decodifica el audio completo en memoria.
- Cambio de pista con cambios sin guardar: confirmación; opción “Descartar y seguir”.
- Ventana cerrada con cambios sin guardar: confirmación; si se cierra la app, se pierde el borrador (fase 3 puede persistirlo).
- Segunda pantalla desconectada: el sistema mueve la ventana a la pantalla disponible; la sesión en Rust se conserva. Si la ventana ya no existe, la principal vuelve a abrir la vista integrada.
- Fallo de guardado o archivo de solo lectura: se mantiene `dirty` y se muestra el error.
- Reproducción directa fallida: respaldo `read_audio_file` + Blob, igual que el reproductor.
- Atajos: Espacio no debe capturarse dentro de un input; F2/Ctrl+Espacio sí deben funcionar en modo Sincronizar.
- Una sola sesión: si se abre la ventana con la vista integrada abierta, se transfiere el borrador y se cierra la vista integrada; si la ventana ya existe, se enfoca en lugar de duplicar la sesión.

## 7. Pruebas

### Unitarias puras

- `calibrationUtils.test.ts`:
  - editar texto conserva `time`, `kind` e `isStanzaStart`;
  - añadir/eliminar líneas no altera los tiempos de las demás;
  - `Enter` no pisa un tiempo existente; `F2`/“Marcar” sí lo sobrescribe;
  - `Enter` en modo Texto no marca; en modo Sincronizar marca solo si la línea no tiene tiempo;
  - nudge ±50/±200 ms con límites;
  - undo/redo por acciones discretas, no por tecla;
  - `dirty` se activa y se limpia al guardar;
  - una letra plana (`synced === false`) se carga con `time = -1` y no guarda tiempos sintéticos.
- `calibrationQueue.test.ts`:
  - cola desde pistas filtradas, selección y cola de reproducción;
  - filtro “Con letra”;
  - índice inicial y siguiente/anterior;
  - pistas sin letra no rompen la cola.
- `calibrationKeyboard.test.ts`:
  - mapa de atajos y conflictos con inputs;
  - Espacio vs F2/Ctrl+Espacio.

### Componentes

- `LyricsCalibrationWorkspace`:
  - renderiza la lista y el transporte;
  - editar una fila actualiza el draft;
  - `Enter` marca y pasa a la siguiente;
  - guardar llama al servicio;
  - cambios sin guardar piden confirmación;
  - cola siguiente/anterior.
- `CalibrationLineRow`:
  - chip de tiempo, edición manual, borrar, insertar marcador.
- `CalibrationTransport`:
  - play/pause/seek/loop/velocidad.

### Rust

- `CalibrationSessionPayload`: serializa en camelCase y conserva `endTime`, `isStanzaStart` y `loop`. La sesión se guarda/recupera en el estado `Mutex` de la ventana.
- Comando de ventana: prueba manual en Windows (crear, enfocar, cerrar, segunda pantalla); no se automatiza en `cargo test`.
- Capabilities: la ventana `lyrics-calibration` comparte dialog/fs/asset y tiene permisos de cierre y foco.

### Manuales

- Laptop de una pantalla: abrir/cerrar la vista integrada; calibrar una pista; guardar; siguiente.
- PC con segunda pantalla: abrir en ventana, comprobar que se coloca maximizada en la segunda pantalla, moverla, guardar, cerrar; la principal se pausa y no hay doble audio.
- Ventana independiente: audio al abrir, cambiar a la siguiente pista y volver a la anterior; seek y bucle. El scope `asset` o el respaldo binario cubre la carpeta visible (validado el 2026-12-06).
- Desconectar la segunda pantalla con la ventana abierta: vuelve a la pantalla restante, el audio sigue y el borrador no se pierde (validado el 2026-12-06).
- Abrir con cambios sin guardar: confirmación.
- Pista sin letra, letra plana, letra con anclas, letra muy larga.
- Comprobar que el reproductor normal y el Explorador no cambian.

## 8. Criterios de aceptación

1. **Calibrar letra** abre el estudio a pantalla completa y oculta la interfaz principal.
2. El texto y el timestamp se editan en la misma fila; cambiar el texto no pierde el tiempo.
3. `Enter` avanza y marca solo si la línea no tiene tiempo; `F2`/“Marcar” sobrescribe de forma explícita. `Espacio` reproduce/pausa y el modo Sincronizar permite tap.
4. Se puede ajustar ±50/±200 ms, escribir un tiempo manual, borrar e insertar pasaje/nota. El pasaje/nota se inserta sin tiempo y se sincroniza después con `Inicio`/`Final`. “Finalizar verso” no forma parte de la Fase 1.
5. La cola permite anterior/siguiente y “Guardar y siguiente” con progreso.
6. Guardar escribe en el tag y la ventana principal refleja el cambio.
7. En el PC con segunda pantalla funciona “Abrir en segunda pantalla”; en una sola pantalla se centra “Abrir en ventana”.
8. Al abrir la ventana, la vista integrada se cierra, el reproductor principal queda pausado y no hay doble reproducción.
9. Cerrar con cambios sin guardar pide confirmación.
10. La calibración incrustada se retira: `KaraokeStage` queda solo para reproducción y `isRecordingTapSync` deja de usarse.
11. `npm run build`, `npm test`, `cargo check` y `cargo test` pasan; no hay regresiones en el karaoke normal.

## 9. Fases

1. **Núcleo integrado:** extraer el workspace, el store de calibración y el servicio de guardado; lista editable, transporte, marcas, ajustes, cola, guardar; “Calibrar letra” abre la vista integrada. Retirar el modo de calibración incrustado de `KaraokeStage` y `isRecordingTapSync`. Pruebas unitarias y de componentes.
2. **Ventana y segunda pantalla:** comando Rust, capabilities, sesión, eventos, audio propio, apertura en el monitor secundario, cierre y sincronización con la principal.
3. **Pulido:** importar/exportar LRC, distribuir letras planas, undo/redo completo y ajustes finos de la interfaz. La ayuda de atajos ya vive en **Configuración → Atajos del estudio** (2026-12-06); el borrador persistente y la virtualización quedan descartados por ahora.

## 10. Decisiones tomadas

- La vista integrada es el modo predeterminado; la ventana es opcional.
- La segunda pantalla se ofrece cuando hay más de un monitor; en la laptop no se fuerza.
- El estado de trabajo es `LyricLine[]`, no un `textarea`.
- Los dos hosts usan audio propio; la principal se pausa y no cambia su cola, su pista ni `trackStats`. Al cerrar, la principal queda como estaba.
- La sesión transfiere tiempo, velocidad, loop A-B y verso activo entre hosts.
- `Enter` no pisa tiempos existentes; `F2`/“Marcar” sí.
- Undo/redo por acciones discretas; `Ctrl+Z` dentro de un input es el nativo.
- Una letra plana se carga sin tiempos y no se guardan tiempos sintéticos.
- El guardado se extrae a un servicio reutilizable y la ventana principal se actualiza por evento.
- El estudio reemplaza por completo la calibración incrustada; no quedan dos superficies de calibración.

## 11. Decisión aprobada

**El estudio reemplaza por completo la calibración incrustada (Opción A).**

- `KaraokeStage` vuelve a ser solo reproducción y conserva únicamente las cuatro opciones de personalización del escenario (degradado, color de letra, barrido y animación).
- “Calibrar letra”, “Editar Timestamps”, “Grabar con Espacio” y “Calibrar letra” del Editor abren el estudio en el modo indicado; el acceso desde el reproductor vive en **Herramientas**.
- El modo incrustado y `isRecordingTapSync` se retiran.
- La Opción B (conservar un modo rápido) queda descartada.

Mapeo aprobado de entradas:

| Entrada | Modo del estudio |
|---|---|
| `PlayerView` → Herramientas → “Calibrar letra” | Texto si no hay letra; Sincronizar si no tiene tiempos; Ajuste fino si ya los tiene |
| `PlayerView` “Editar Timestamps” | Ajuste fino (disponible también sin letra) |
| `PlayerView` “Grabar con Espacio” | Sincronizar (disponible también sin letra) |
| `MetadataEditor` “Calibrar letra” | Texto si no hay letra; Sincronizar si no tiene tiempos; Ajuste fino si ya los tiene |

## 12. Lo que queda al constructor

- Retirar el modo incrustado y `isRecordingTapSync` sin dejar código muerto ni atajos huérfanos.
- Atajos documentados en el desplegable **Configuración → Atajos del estudio** (2026-12-06); la comprobación física de todos los atajos en Windows queda opcional.
- Medido y validado el 2026-12-06: con 240 líneas, tras preservar la identidad de las líneas no editadas, teclear ronda **20–30 ms por pulsación sin tareas largas** en desarrollo y el propietario confirmó que no hay lag ni congelaciones. La virtualización se descarta por ahora.
- Decidido el 2026-12-06: el borrador se mantiene **solo en memoria**; cerrar sin guardar lo pierde (`TD-007`).
