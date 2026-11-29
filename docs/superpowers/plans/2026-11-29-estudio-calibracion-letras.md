# Estudio de Calibración de Letras — Fase 1 (Integrada) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir el estudio integrado a pantalla completa para escribir letras y calibrar timestamps en una sola superficie, con cola de canciones y guardado en el tag, y retirar la calibración incrustada actual.

**Architecture:** Se extrae un `LyricsCalibrationWorkspace` presentacional y un `useLyricsCalibrationStore`; el host integrado lo monta en un portal a pantalla completa con un `HTMLAudioElement` propio, sin tocar la cola ni las estadísticas del reproductor principal. La lógica pura de líneas, cola, atajos y persistencia se prueba con Vitest. La ventana independiente y la segunda pantalla quedan para un plan posterior.

**Tech Stack:** React 18, TypeScript, Zustand, Tauri v2, Vitest. Sin dependencias nuevas de runtime.

**Spec:** `docs/superpowers/specs/2026-11-29-estudio-calibracion-letras-diseno.md`

## Global Constraints

- Versión del proyecto: `0.7.0`; el trabajo va bajo `[Unreleased]`.
- Sin dependencias nuevas de runtime. Las pruebas usan el Vitest existente; no se añade Testing Library.
- Solo `src/lib/ipc.ts` importa `invoke`. Los componentes y stores no llaman a Tauri directamente.
- Tipos que cruzan IPC viven en Rust y en `src/types/bindings.ts`; la Fase 1 no añade IPC nuevo.
- El estado de trabajo es `LyricLine[]`, nunca un `textarea`.
- `Enter` no pisa un tiempo existente; `F2`, `Ctrl+Espacio` y “Marcar” sí sobrescriben.
- Una letra con `synced === false` se carga con `time = -1` y no se guardan tiempos sintéticos.
- El audio del estudio es propio; el reproductor principal se pausa y no cambia su cola, pista ni `trackStats`.
- El host integrado es un portal `fixed inset-0`; no desmonta la tabla ni el editor.
- La calibración incrustada de `KaraokeStage` se retira; `isRecordingTapSync` deja de usarse.
- La cola usa `orderedVisiblePaths` o `selectedPaths`; nunca carga letras de todas las pistas.
- Al final: `npm run build`, `npm test`, `cargo check --manifest-path src-tauri/Cargo.toml` y `cargo test --manifest-path src-tauri/Cargo.toml` en 0 errores.

## Review Focus

- **Letra plana con tiempos interpolados:** `parseLrc` devuelve `synced: false` con tiempos sintéticos; el estudio debe mostrarlos como `--:--.--` y no escribirlos al guardar. Test en Task 1.
- **Enter sobre una línea ya calibrada:** no debe destruir el tiempo; solo “Marcar”/F2 lo sobrescribe. Test en Task 1.
- **Editor con cambios sin guardar:** abrir el estudio no debe desmontar el editor ni perder otros campos; al guardar, solo se actualiza el campo de letra. Verificación manual en Task 7 y Task 11.
- **Cambio de pista con borrador sucio:** anterior/siguiente/cerrar deben pedir confirmación; “Guardar y siguiente” guarda antes de avanzar. Test de store en Task 4 y verificación en Task 8.
- **Conflictos de teclado:** Espacio dentro de un input no debe reproducir; F2/Ctrl+Espacio sí deben marcar; Ctrl+Z dentro de un input es el nativo. Test en Task 6.

---

### Task 1: Tipos y utilidades puras de líneas

**Files:**
- Create: `src/features/lyrics-calibration/types.ts`
- Create: `src/features/lyrics-calibration/calibrationUtils.ts`
- Test: `src/features/lyrics-calibration/calibrationUtils.test.ts`

**Interfaces:**
- Consumes: `LyricLine`, `LyricsResult` de `src/services/lyricsService.ts`.
- Produces:
  - `loadCalibrationLines(lyrics: LyricsResult | null): LyricLine[]`
  - `updateLineText(lines: LyricLine[], index: number, text: string): LyricLine[]`
  - `insertLineAfter(lines: LyricLine[], index: number): LyricLine[]`
  - `removeLineAt(lines: LyricLine[], index: number): LyricLine[]`
  - `stampLine(lines: LyricLine[], index: number, time: number, overwrite: boolean): LyricLine[]`
  - `nudgeLine(lines: LyricLine[], index: number, delta: number, fallbackTime?: number): LyricLine[]`
  - `clearLineTime(lines: LyricLine[], index: number): LyricLine[]`
  - `getNextUnmarkedIndex(lines: LyricLine[], from: number): number`
  - `formatCalibrationTimestamp(time: number): string` — `MM:SS.cc` o `--:--.--`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import type { LyricLine } from "../../services/lyricsService";
import {
  loadCalibrationLines,
  updateLineText,
  insertLineAfter,
  removeLineAt,
  stampLine,
  nudgeLine,
  clearLineTime,
  getNextUnmarkedIndex,
  formatCalibrationTimestamp,
} from "./calibrationUtils";

const line = (time: number, text: string): LyricLine => ({ time, text });

describe("calibrationUtils", () => {
  it("carga una letra plana sin tiempos sintéticos", () => {
    const result = loadCalibrationLines({
      synced: false,
      raw: "Uno\nDos",
      lines: [line(8, "Uno"), line(12, "Dos")],
    });
    expect(result.map((l) => l.time)).toEqual([-1, -1]);
    expect(result.map((l) => l.text)).toEqual(["Uno", "Dos"]);
  });

  it("conserva tiempos al editar el texto", () => {
    const original = [{ time: 1.5, text: "Viejo", kind: "lyric" as const }];
    expect(updateLineText(original, 0, "Nuevo")[0]).toMatchObject({
      time: 1.5,
      text: "Nuevo",
      kind: "lyric",
    });
  });

  it("Enter no pisa un tiempo existente; Marcar sí", () => {
    const original = [line(10, "A")];
    expect(stampLine(original, 0, 20, false)[0].time).toBe(10);
    expect(stampLine(original, 0, 20, true)[0].time).toBe(20);
  });

  it("inserta y elimina sin mover los tiempos de las demás", () => {
    const original = [line(1, "A"), line(2, "B")];
    const inserted = insertLineAfter(original, 0);
    expect(inserted.map((l) => l.time)).toEqual([1, -1, 2]);
    expect(removeLineAt(inserted, 1).map((l) => l.time)).toEqual([1, 2]);
  });

  it("ajusta ±ms y usa el tiempo actual si la línea no tiene tiempo", () => {
    expect(nudgeLine([line(10, "A")], 0, -0.05)[0].time).toBe(9.95);
    expect(nudgeLine([line(-1, "A")], 0, 0.2, 5)[0].time).toBe(5.2);
    expect(nudgeLine([line(-1, "A")], 0, 0.2)[0].time).toBe(-1);
  });

  it("limpia un tiempo y encuentra el siguiente sin marcar", () => {
    const lines = [line(1, "A"), line(-1, "B"), line(-1, "C")];
    expect(clearLineTime(lines, 0)[0].time).toBe(-1);
    expect(getNextUnmarkedIndex(lines, 0)).toBe(1);
    expect(getNextUnmarkedIndex(lines, 2)).toBe(-1);
  });

  it("formatea el chip de tiempo en MM:SS.cc", () => {
    expect(formatCalibrationTimestamp(83.45)).toBe("01:23.45");
    expect(formatCalibrationTimestamp(-1)).toBe("--:--.--");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/lyrics-calibration/calibrationUtils.test.ts`
Expected: FAIL because `calibrationUtils.ts` does not exist.

- [ ] **Step 3: Implement the types and utilities**

Create `types.ts` with `CalibrationMode`, `CalibrationHost`, `CalibrationQueueItem`, `CalibrationPlaybackState`, `CalibrationSession` and `CalibrationTransport` exactly as defined in the spec §6.2 and §6.1.

Implement `calibrationUtils.ts`:
- `loadCalibrationLines`: if `!lyrics` return `[]`; if `lyrics.synced === false`, map each line to `{ ...line, time: -1 }`; otherwise clone lines.
- `updateLineText`: map only the target index, preserve all other fields.
- `insertLineAfter`: splice `{ time: -1, text: "" }` at `index + 1`.
- `removeLineAt`: filter the index.
- `stampLine`: if `!overwrite && lines[index].time >= 0` return a cloned array unchanged; otherwise set `time = Math.round(Math.max(0, time) * 100) / 100`.
- `nudgeLine`: if `time < 0`, use `fallbackTime` when provided; if still negative, return a cloned array unchanged; otherwise add delta, clamp to 0, round to 2 decimals.
- `clearLineTime`: set `time: -1`.
- `getNextUnmarkedIndex`: scan from `from + 1` to the end for `time < 0`; return the index or `-1`.
- `formatCalibrationTimestamp`: `time < 0` → `--:--.--`; otherwise `MM:SS.cc` with two-digit minutes, seconds and hundredths (`Math.floor((time % 1) * 100)`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/lyrics-calibration/calibrationUtils.test.ts`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add src/features/lyrics-calibration/types.ts src/features/lyrics-calibration/calibrationUtils.ts src/features/lyrics-calibration/calibrationUtils.test.ts
git commit -m "feat(calibracion): utilidades puras de lineas y tiempos"
```

---

### Task 2: Constructor de la cola de calibración

**Files:**
- Create: `src/features/lyrics-calibration/calibrationQueue.ts`
- Test: `src/features/lyrics-calibration/calibrationQueue.test.ts`

**Interfaces:**
- Consumes: `AudioMetadata` de `src/types`.
- Produces:
  - `buildCalibrationQueue(input: { tracks: AudioMetadata[]; visiblePaths?: string[]; selectedPaths?: Set<string>; currentPath?: string }): { queue: CalibrationQueueItem[]; startIndex: number }`
  - `moveQueueIndex(index: number, length: number, delta: number): number`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import { buildCalibrationQueue, moveQueueIndex } from "./calibrationQueue";

const track = (path: string, title: string): AudioMetadata => ({
  path,
  filename: `${title}.mp3`,
  format: "MP3",
  title,
  artist: "Artista",
  album_artist: "Cantante",
  has_cover: false,
  has_lyrics: true,
  duration_secs: 180,
});

describe("calibrationQueue", () => {
  const tracks = [track("a", "A"), track("b", "B"), track("c", "C")];

  it("prioriza la selección sobre las pistas visibles", () => {
    const result = buildCalibrationQueue({
      tracks,
      selectedPaths: new Set(["c"]),
      visiblePaths: ["a", "b"],
      currentPath: "b",
    });
    expect(result.queue.map((q) => q.path)).toEqual(["c"]);
    expect(result.startIndex).toBe(0);
  });

  it("usa las pistas visibles y encuentra el índice actual", () => {
    const result = buildCalibrationQueue({
      tracks,
      visiblePaths: ["c", "a"],
      currentPath: "a",
    });
    expect(result.queue.map((q) => q.path)).toEqual(["c", "a"]);
    expect(result.startIndex).toBe(1);
  });

  it("cae a toda la biblioteca si no hay selección ni visibles", () => {
    const result = buildCalibrationQueue({ tracks, currentPath: "b" });
    expect(result.queue.map((q) => q.path)).toEqual(["a", "b", "c"]);
    expect(result.startIndex).toBe(1);
  });

  it("no se sale de los extremos", () => {
    expect(moveQueueIndex(0, 3, -1)).toBe(0);
    expect(moveQueueIndex(2, 3, 1)).toBe(2);
    expect(moveQueueIndex(1, 3, 1)).toBe(2);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/lyrics-calibration/calibrationQueue.test.ts`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement `calibrationQueue.ts`**

- Choose the path list in this order: `selectedPaths` if non-empty, else `visiblePaths` if non-empty, else all `tracks`.
- Keep only paths that exist in `tracks`.
- Map each to `{ path, title: track.title || track.filename, artist: track.album_artist || track.artist || "", hasLyrics: Boolean(track.has_lyrics || track.lyrics?.trim()), durationSecs: track.duration_secs || 0 }`.
- `startIndex` is the index of `currentPath` in the queue, or `0`.
- `moveQueueIndex` clamps to `0..length - 1`; if `length === 0`, return `-1`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/lyrics-calibration/calibrationQueue.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/features/lyrics-calibration/calibrationQueue.ts src/features/lyrics-calibration/calibrationQueue.test.ts
git commit -m "feat(calibracion): cola de pistas para el estudio"
```

---

### Task 3: Servicio de persistencia de letras

**Files:**
- Create: `src/services/lyricsPersistence.ts`
- Modify: `src/stores/usePlayerStore.ts` (`saveSyncedLyrics` around lines 655–706)
- Test: `src/services/lyricsPersistence.test.ts`

**Interfaces:**
- Consumes: `LyricLine`, `formatLinesToLrc`, `ipc.tags.saveTracksMetadata`.
- Produces:
  - `interface SaveLyricsResult { ok: boolean; lrc: string; error?: string }`
  - `saveLyricsForTrack(path: string, lines: LyricLine[]): Promise<SaveLyricsResult>`

- [ ] **Step 1: Write the failing test**

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ipc } from "../lib/ipc";
import { saveLyricsForTrack } from "./lyricsPersistence";

vi.mock("../lib/ipc", () => ({
  ipc: { tags: { saveTracksMetadata: vi.fn() } },
}));

describe("saveLyricsForTrack", () => {
  beforeEach(() => {
    vi.mocked(ipc.tags.saveTracksMetadata).mockReset();
  });

  it("formatea el LRC y guarda en la pista indicada", async () => {
    vi.mocked(ipc.tags.saveTracksMetadata).mockResolvedValue({
      total: 1,
      succeeded: 1,
      failed: 0,
      errors: [],
    });
    const result = await saveLyricsForTrack("/musica/a.mp3", [
      { time: 1, text: "Hola" },
      { time: 2.5, text: "Mundo" },
    ]);
    expect(result.ok).toBe(true);
    expect(result.lrc).toBe("[00:01.00] Hola\n[00:02.50] Mundo");
    expect(ipc.tags.saveTracksMetadata).toHaveBeenCalledWith([
      { path: "/musica/a.mp3", lyrics: "[00:01.00] Hola\n[00:02.50] Mundo" },
    ]);
  });

  it("no escribe si la letra está vacía", async () => {
    const result = await saveLyricsForTrack("/musica/a.mp3", []);
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
    expect(ipc.tags.saveTracksMetadata).not.toHaveBeenCalled();
  });

  it("devuelve error si el guardado falla", async () => {
    vi.mocked(ipc.tags.saveTracksMetadata).mockRejectedValue(new Error("solo lectura"));
    const result = await saveLyricsForTrack("/musica/a.mp3", [{ time: 1, text: "Hola" }]);
    expect(result.ok).toBe(false);
    expect(result.error).toContain("solo lectura");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/services/lyricsPersistence.test.ts`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement `lyricsPersistence.ts` and refactor the player**

- `saveLyricsForTrack`: return `{ ok: false, lrc: "", error: "La letra está vacía" }` for `lines.length === 0`; otherwise `const lrc = formatLinesToLrc(lines)`; `await ipc.tags.saveTracksMetadata([{ path, lyrics: lrc }])`; return `{ ok: true, lrc }`; catch and return `{ ok: false, lrc, error: String(error) }`.
- In `usePlayerStore.saveSyncedLyrics`, replace the direct `ipc.tags.saveTracksMetadata` call with `await saveLyricsForTrack(currentTrack.path, lines)`. Keep the existing path validation, parse, state updates and `useLibraryStore` update. Return `true` only when `result.ok`.
- Do not change `fetchLyricsOnline`.

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/services/lyricsPersistence.test.ts src/stores/usePlayerStore.security.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services/lyricsPersistence.ts src/services/lyricsPersistence.test.ts src/stores/usePlayerStore.ts
git commit -m "refactor(letras): extraer guardado de letras reutilizable"
```

---

### Task 4: Store de calibración

**Files:**
- Create: `src/stores/useLyricsCalibrationStore.ts`
- Test: `src/stores/useLyricsCalibrationStore.test.ts`

**Interfaces:**
- Consumes: `CalibrationSession`, `LyricLine`, utilities from Task 1.
- Produces:
  - `useLyricsCalibrationStore` with `isOpen`, `session`, `lines`, `mode`, `activeLineIndex`, `dirty`, `undoStack`, `redoStack`, `error`, `isOpening`.
  - Actions: `open`, `replaceSession`, `close`, `setMode`, `setActiveLine`, `setPlayback`, `beginTextEdit`, `updateLineText`, `commitTextEdit`, `setLines`, `stamp`, `nudge`, `clearTime`, `insertLine`, `removeLine`, `undo`, `redo`, `markSaved`, `setError`, `setOpening`.
  - `resetCalibrationStore()` for tests.

- [ ] **Step 1: Write the failing test**

```ts
import { beforeEach, describe, expect, it } from "vitest";
import {
  resetCalibrationStore,
  useLyricsCalibrationStore,
} from "./useLyricsCalibrationStore";
import type { CalibrationSession } from "../features/lyrics-calibration/types";

const session = (): CalibrationSession => ({
  queue: [{ path: "a", title: "A", artist: "X", hasLyrics: true, durationSecs: 180 }],
  index: 0,
  track: {
    path: "a",
    filename: "a.mp3",
    format: "MP3",
    has_cover: false,
    has_lyrics: true,
  },
  lines: [{ time: 10, text: "A" }],
  mode: "sync",
  activeLineIndex: 0,
  playback: { currentTime: 0, rate: 1, loop: null },
});

describe("useLyricsCalibrationStore", () => {
  beforeEach(() => resetCalibrationStore());

  it("abre una sesión y marca dirty al editar", () => {
    useLyricsCalibrationStore.getState().open(session());
    expect(useLyricsCalibrationStore.getState().isOpen).toBe(true);
    useLyricsCalibrationStore.getState().updateLineText(0, "B");
    expect(useLyricsCalibrationStore.getState().lines[0].text).toBe("B");
    expect(useLyricsCalibrationStore.getState().dirty).toBe(true);
  });

  it("agrupa la edición de texto en un solo paso de undo", () => {
    useLyricsCalibrationStore.getState().open(session());
    const s = useLyricsCalibrationStore.getState();
    s.beginTextEdit(0);
    s.updateLineText(0, "B");
    s.updateLineText(0, "BC");
    s.commitTextEdit();
    useLyricsCalibrationStore.getState().undo();
    expect(useLyricsCalibrationStore.getState().lines[0].text).toBe("A");
  });

  it("no pisa tiempos existentes al marcar sin overwrite", () => {
    useLyricsCalibrationStore.getState().open(session());
    useLyricsCalibrationStore.getState().stamp(0, 30, false);
    expect(useLyricsCalibrationStore.getState().lines[0].time).toBe(10);
    useLyricsCalibrationStore.getState().stamp(0, 30, true);
    expect(useLyricsCalibrationStore.getState().lines[0].time).toBe(30);
  });

  it("limpia dirty al guardar", () => {
    useLyricsCalibrationStore.getState().open(session());
    useLyricsCalibrationStore.getState().updateLineText(0, "B");
    useLyricsCalibrationStore.getState().markSaved();
    expect(useLyricsCalibrationStore.getState().dirty).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/stores/useLyricsCalibrationStore.test.ts`
Expected: FAIL because the store does not exist.

- [ ] **Step 3: Implement the store**

- `open(session)`: set `isOpen: true`, `session`, `lines: session.lines`, `mode: session.mode`, `activeLineIndex: session.activeLineIndex`, `dirty: false`, empty undo/redo, `error: null`.
- `replaceSession(session)`: same but keeps `isOpen`; used when changing track. Limpia `dirty`, undo/redo y el snapshot de texto.
- `close()`: `isOpen: false`, `session: null`, `lines: []`, stacks empty, `dirty: false`.
- `setLines(lines, record = true)`: if `record`, push current `lines` to `undoStack` (max 50), clear `redoStack`; set `lines`; `dirty: true`.
- `beginTextEdit(index)`: store `textEditSnapshot = lines` and `textEditIndex = index` in the store's module-scoped variables or state; `updateLineText` updates without history while the snapshot exists; `commitTextEdit()` pushes the snapshot to undo if the lines changed, then clears the snapshot.
- `updateLineText(index, text)`: call `updateLineText` util; set lines; `dirty: true`.
- `stamp`, `nudge`, `clearTime`, `insertLine`, `removeLine`: call the utility and `setLines(next, true)`.
- `undo`/`redo`: swap arrays; `dirty: true`.
- `markSaved`: `dirty: false`.
- `setPlayback(partial)`: merge into `session.playback`.
- `resetCalibrationStore`: set the initial empty state.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/stores/useLyricsCalibrationStore.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/stores/useLyricsCalibrationStore.ts src/stores/useLyricsCalibrationStore.test.ts
git commit -m "feat(calibracion): store de sesion y borrador"
```

---

### Task 5: Fuente de audio y transporte del estudio

**Files:**
- Create: `src/services/audioSource.ts`
- Create: `src/features/lyrics-calibration/useCalibrationAudio.ts`
- Modify: `src/stores/usePlayerStore.ts` (remove local `getAudioMimeType`, import from the service)
- Test: `src/services/audioSource.test.ts`

**Interfaces:**
- Produces:
  - `getAudioMimeType(path: string): string`
  - `loadCalibrationAudio(audio: HTMLAudioElement, path: string): Promise<() => void>` — sets the direct `asset` source and returns a cleanup.
  - `loadCalibrationAudioFallback(audio: HTMLAudioElement, path: string): Promise<() => void>` — reads `ipc.library.readAudioFile`, sets a Blob, and returns a cleanup that revokes the URL.
  - `useCalibrationAudio(path: string | null): { transport: CalibrationTransport; currentTime: number; duration: number; isPlaying: boolean; rate: number; error: string | null }`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { getAudioMimeType } from "./audioSource";

describe("getAudioMimeType", () => {
  it("mapea las extensiones soportadas", () => {
    expect(getAudioMimeType("a.wav")).toBe("audio/wav");
    expect(getAudioMimeType("a.MP3")).toBe("audio/mpeg");
    expect(getAudioMimeType("a.flac")).toBe("audio/flac");
    expect(getAudioMimeType("a.m4a")).toBe("audio/mp4");
    expect(getAudioMimeType("a.ogg")).toBe("audio/ogg");
    expect(getAudioMimeType("a.opus")).toBe("audio/opus");
    expect(getAudioMimeType("a.wma")).toBe("audio/x-ms-wma");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/services/audioSource.test.ts`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement the audio source and hook**

- Move the existing `getAudioMimeType` switch from `usePlayerStore.ts` to `audioSource.ts` without changing its mappings; update the player import.
- `loadCalibrationAudio`: set `audio.src = convertFileSrc(path)`; return a no-op cleanup.
- `loadCalibrationAudioFallback`: read `ipc.library.readAudioFile(path)`, convert `ArrayBuffer | number[]` to `Uint8Array`, create a Blob with the MIME, set `audio.src = URL.createObjectURL(blob)`, and return a cleanup that revokes the URL.
- `useCalibrationAudio`:
  - Create one `HTMLAudioElement` on mount (`preload = "auto"`), attach `timeupdate`, `loadedmetadata`, `ended`, `error`, `play`, `pause`.
  - On `path` change: pause, reset time, call `loadCalibrationAudio`, seek to 0.
  - `play()`: try `audio.play()`; if it rejects, call `loadCalibrationAudioFallback` and retry once.
  - Expose `transport` with `play`, `pause`, `seek`, `setRate`; `currentTime`, `duration`, `isPlaying`, `rate` update React state.
  - On unmount: pause, pause the source, revoke the blob URL.
  - Catch load/play errors into `error`.

- [ ] **Step 4: Run tests and build**

Run: `npx vitest run src/services/audioSource.test.ts`
Expected: PASS.
Run: `npm run build`
Expected: 0 TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add src/services/audioSource.ts src/services/audioSource.test.ts src/features/lyrics-calibration/useCalibrationAudio.ts src/stores/usePlayerStore.ts
git commit -m "feat(calibracion): audio independiente del reproductor"
```

---

### Task 6: Mapa de atajos

**Files:**
- Create: `src/features/lyrics-calibration/calibrationKeyboard.ts`
- Test: `src/features/lyrics-calibration/calibrationKeyboard.test.ts`

**Interfaces:**
- Produces:
  - `type CalibrationKeyAction = "playPause" | "stampOverwrite" | "commitAndAdvance" | "save" | "undo" | "redo" | "nudgeBack50" | "nudgeForward50" | "nudgeBack200" | "nudgeForward200" | "toggleLoop" | "close"`
  - `isTextInputTarget(target: EventTarget | null): boolean`
  - `resolveCalibrationKey(event: { key: string; code?: string; ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean; altKey?: boolean; target?: EventTarget | null }): CalibrationKeyAction | null`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { isTextInputTarget, resolveCalibrationKey } from "./calibrationKeyboard";

const input = { tagName: "INPUT" } as unknown as EventTarget;

describe("calibrationKeyboard", () => {
  it("no captura Espacio dentro de un input", () => {
    expect(resolveCalibrationKey({ key: " ", target: input })).toBeNull();
  });

  it("F2 marca aunque el foco esté en un input", () => {
    expect(resolveCalibrationKey({ key: "F2", target: input })).toBe("stampOverwrite");
  });

  it("Ctrl+Z dentro de un input es el nativo", () => {
    expect(resolveCalibrationKey({ key: "z", ctrlKey: true, target: input })).toBeNull();
  });

  it("fuera de un input, Ctrl+Z es undo de sesión", () => {
    expect(resolveCalibrationKey({ key: "z", ctrlKey: true })).toBe("undo");
  });

  it("mapea Espacio, Enter, guardar y ajustes", () => {
    expect(resolveCalibrationKey({ key: " " })).toBe("playPause");
    expect(resolveCalibrationKey({ key: "Enter" })).toBe("commitAndAdvance");
    expect(resolveCalibrationKey({ key: "Enter", ctrlKey: true })).toBe("save");
    expect(resolveCalibrationKey({ key: "[" })).toBe("nudgeBack50");
    expect(resolveCalibrationKey({ key: "]", shiftKey: true })).toBe("nudgeForward200");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/lyrics-calibration/calibrationKeyboard.test.ts`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement the keyboard map**

- `isTextInputTarget`: true for `INPUT`, `TEXTAREA`, `SELECT` and `isContentEditable`.
- If the target is a text input: `F2`/`Ctrl+Space` → `stampOverwrite`; `Enter` → `commitAndAdvance`; `Escape` → `close`; everything else → `null` (so native text editing works).
- Outside inputs: `Space` → `playPause`; `F2`/`Ctrl+Space` → `stampOverwrite`; `Enter` → `commitAndAdvance`; `Ctrl+Enter`/`Ctrl+S` → `save`; `Ctrl+Z` → `undo`; `Ctrl+Shift+Z`/`Ctrl+Y` → `redo`; `[`/`]` and shift variants → nudges; `L` → `toggleLoop`; `Escape` → `close`.
- Do not call `preventDefault` here; the component owns that.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/lyrics-calibration/calibrationKeyboard.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/features/lyrics-calibration/calibrationKeyboard.ts src/features/lyrics-calibration/calibrationKeyboard.test.ts
git commit -m "feat(calibracion): atajos de teclado del estudio"
```

---

### Task 7: Host integrado, cabecera y layout

**Files:**
- Create: `src/features/lyrics-calibration/LyricsCalibrationHost.tsx`
- Create: `src/features/lyrics-calibration/LyricsCalibrationWorkspace.tsx`
- Create: `src/features/lyrics-calibration/CalibrationHeader.tsx`
- Modify: `src/App.tsx` (render `<LyricsCalibrationHost />` once, outside the main layout)
- Test: none (manual); pure behavior is covered by Tasks 1–6.

**Interfaces:**
- Consumes: `useLyricsCalibrationStore`, `useCalibrationAudio`, `CalibrationTransport`, `CalibrationSession`.
- Produces: a portal `fixed inset-0 z-[9998]` with header, left line list placeholder, right transport placeholder, and close/save handlers.

- [ ] **Step 1: Implement `LyricsCalibrationHost`**

- Subscribe to `isOpen` and `session` from the store.
- If not open or no session, return `null`.
- Use `useCalibrationAudio(session.track.path)`.
- Render `createPortal(<LyricsCalibrationWorkspace ... />, document.body)`.
- `onClose`: if `dirty`, `window.confirm("Hay cambios sin guardar. ¿Cerrar el estudio?")`; if accepted, `close()`.
- `onSave`: call `saveLyricsForTrack(session.track.path, lines)`; on success, `markSaved()`; on failure, set the store error and keep the studio open. (Task 11 añade el evento y la actualización de la biblioteca/editor.)

- [ ] **Step 2: Implement the workspace shell and header**

- `LyricsCalibrationWorkspace`: full-screen dark/light surface matching the app; header at top; a two-column grid (`grid-cols-[minmax(0,3fr)_minmax(320px,2fr)]`) on widths ≥ 1100 px; single column below.
- Header: back/close button, `index + 1 / queue.length`, track title/artist, dirty indicator, Save button, mode switch (Texto / Sincronizar / Ajuste fino).
- Left column: a placeholder list that renders `lines` as `div` rows for now (Task 8 adds the editable rows).
- Right column: a placeholder transport with play/pause, current time, and a “Marcar” button.
- Global keydown listener on the workspace: call `resolveCalibrationKey`; `playPause` → transport.toggle; `save` → onSave; `close` → onClose; `undo`/`redo`/nudges → store actions; `stampOverwrite` → stamp the active line with `transport.currentTime` and `overwrite: true`; `commitAndAdvance` → Task 8 handles.
- Ignore key events when `event.defaultPrevented`. Para las teclas que maneja, llama a `event.preventDefault()` y `event.stopPropagation()` para que el atajo global de Espacio de `App.tsx` no actúe dos veces.

- [ ] **Step 3: Mount the host in `App.tsx`**

- Import `LyricsCalibrationHost`.
- Render it once near the other modals, inside the root div but outside the conditional views.
- Do not unmount `TrackTable`/`MetadataEditor`.

- [ ] **Step 4: Verify manually**

Run: `npm run tauri dev`.
Expected: no visual change until the store is opened; opening the store manually from the console shows a full-screen empty studio. Close works and the main layout is intact.

- [ ] **Step 5: Commit**

```bash
git add src/features/lyrics-calibration/LyricsCalibrationHost.tsx src/features/lyrics-calibration/LyricsCalibrationWorkspace.tsx src/features/lyrics-calibration/CalibrationHeader.tsx src/App.tsx
git commit -m "feat(calibracion): host integrado a pantalla completa"
```

---

### Task 8: Filas editables, transporte y cola

**Files:**
- Create: `src/features/lyrics-calibration/CalibrationLineRow.tsx`
- Create: `src/features/lyrics-calibration/CalibrationTransport.tsx`
- Create: `src/features/lyrics-calibration/CalibrationQueuePanel.tsx`
- Modify: `LyricsCalibrationWorkspace.tsx`
- Test: none (manual); line/store/queue logic is covered by Tasks 1, 2 and 4.

**Interfaces:**
- Consumes: store actions, `CalibrationTransport`, `formatCalibrationTimestamp`, `parseTimestampInput` de `src/features/player/karaokeUtils.ts`.
- Produces: editable rows and a transport panel wired to the session.

- [ ] **Step 1: Implement `CalibrationLineRow`**

- Row shows: index, timestamp chip (`formatCalibrationTimestamp(line.time)`; `--:--.--` when negative), text input, status label, and buttons: “Escuchar desde aquí”, “Marcar”, “−50 ms”, “+50 ms”, “Borrar tiempo”, “Insertar pasaje”, “Insertar nota”, “Eliminar línea”.
- Text input: `onFocus` → `beginTextEdit(index)`; `onChange` → `updateLineText(index, value)`; `onBlur` → `commitTextEdit()`; `onKeyDown`:
  - `Enter` without modifiers → `commitTextEdit()`, then if mode is `sync` and `line.time < 0`, `stamp(index, transport.currentTime, false)`, then `setActiveLine(index + 1)`.
  - `F2`/`Ctrl+Espacio` → `stamp(index, transport.currentTime, true)`.
  - `Escape` → blur.
  - En las teclas que maneja, llama a `preventDefault()` y `stopPropagation()` para que el listener del workspace no las procese dos veces.
- Timestamp chip click → inline input with `parseTimestampInput`; Enter applies with `stamp(index, seconds, true)`.
- “Marcar” → `stamp(index, transport.currentTime, true)`.
- Nudges → `nudge(index, delta, transport.currentTime)`.
- “Escuchar desde aquí” → `transport.seek(Math.max(0, line.time)); transport.play()`.

- [ ] **Step 2: Implement `CalibrationTransport`**

- Play/pause button, current time and duration, seek range input (0..duration), rate selector `0.5, 0.75, 1, 1.25, 1.5`, loop A-B toggle storing `playback.loop` in the store, and a large “Marcar” button.
- When `loop` is set, `timeupdate` seeks to `loop.start` when `currentTime >= loop.end`.
- The transport receives `transport`, `currentTime`, `duration`, `rate`, and callbacks.

- [ ] **Step 3: Implement `CalibrationQueuePanel`**

- Compact list of `session.queue`; highlight `session.index`.
- Buttons “Anterior”, “Siguiente”, and “Guardar y siguiente”.
- Clicking an item calls `onSelect(index)`; if `dirty`, confirm first.
- Progress text `index + 1 / queue.length`.

- [ ] **Step 4: Wire the workspace**

- Replace the placeholders with `CalibrationLineRow`, `CalibrationTransport` and `CalibrationQueuePanel`.
- Active row follows `activeLineIndex`; when the user selects a row, set it.
- The right column also shows the selected line text and the queue.

- [ ] **Step 5: Verify manually**

Run: `npm run tauri dev`; open the studio from the console with a dummy session; edit text, mark, nudge, play/pause, change rate, loop, next/prev.
Expected: all controls update; no React warnings; the main window remains mounted behind the portal.

- [ ] **Step 6: Commit**

```bash
git add src/features/lyrics-calibration/CalibrationLineRow.tsx src/features/lyrics-calibration/CalibrationTransport.tsx src/features/lyrics-calibration/CalibrationQueuePanel.tsx src/features/lyrics-calibration/LyricsCalibrationWorkspace.tsx
git commit -m "feat(calibracion): filas, transporte y cola del estudio"
```

---

### Task 9: Abrir el estudio desde los puntos de entrada

**Files:**
- Create: `src/features/lyrics-calibration/openCalibration.ts`
- Modify: `src/features/player/KaraokeStage.tsx` (the “Calibrar” button)
- Modify: `src/features/player/PlayerView.tsx` (“Editar Timestamps” and “Grabar con Espacio”)
- Modify: `src/features/inspector/MetadataEditor.tsx` (new “Calibrar letra” button)
- Test: `src/features/lyrics-calibration/openCalibration.test.ts` for `chooseCalibrationMode`

**Interfaces:**
- Produces:
  - `chooseCalibrationMode(lyrics: LyricsResult | null): CalibrationMode`
  - `openCalibration(opts: { tracks: AudioMetadata[]; visiblePaths?: string[]; selectedPaths?: Set<string>; currentPath?: string; initialLyrics?: string; track?: AudioMetadata; mode?: CalibrationMode }): Promise<void>`
  - `loadCalibrationEntry(queue: CalibrationQueueItem[], index: number, mode?: CalibrationMode): Promise<void>` — carga la pista `queue[index]`, lee su letra y llama a `open`/`replaceSession`.

- [ ] **Step 1: Write the failing test for the mode**

```ts
import { describe, expect, it } from "vitest";
import { chooseCalibrationMode } from "./openCalibration";

describe("chooseCalibrationMode", () => {
  it("usa texto si no hay letra, sync si no hay tiempos y fine si ya los tiene", () => {
    expect(chooseCalibrationMode(null)).toBe("text");
    expect(
      chooseCalibrationMode({ synced: false, raw: "A", lines: [{ time: -1, text: "A" }] })
    ).toBe("sync");
    expect(
      chooseCalibrationMode({ synced: true, raw: "[00:01.00] A", lines: [{ time: 1, text: "A" }] })
    ).toBe("fine");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/lyrics-calibration/openCalibration.test.ts`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement `openCalibration` and the entry points**

- `chooseCalibrationMode`: `null` or no lines → `text`; `synced === false` → `sync`; otherwise `fine`.
- `openCalibration`:
  - Build the queue with Task 2.
  - Resolve the track: `opts.track ?? tracks.find(t => t.path === queue[startIndex].path)`.
  - Resolve lyrics: if `opts.initialLyrics` is provided, `parseLrc(initialLyrics, track.duration_secs)`; else if `track.lyrics`, `parseLrcNative`; else read `ipc.tags.readTracksMetadata([track.path])` and use `metas[0].lyrics`; if none, `null`.
  - `const lines = loadCalibrationLines(lyrics)`.
  - Mode: `opts.mode ?? chooseCalibrationMode(lyrics)`.
  - `useLyricsCalibrationStore.getState().open({ queue, index: startIndex, track, lines, mode, activeLineIndex: -1, playback: { currentTime: 0, rate: 1, loop: null } })`.
  - `usePlayerStore.getState().pause()` before opening.
- `loadCalibrationEntry(queue, index, mode?)`: read `ipc.tags.readTracksMetadata([queue[index].path])`; if missing, return; parse `lyrics` with `parseLrcNative`; `loadCalibrationLines`; build the session with the existing queue and index; call `replaceSession` if the store is open, else `open`. If `mode` is omitted, use `chooseCalibrationMode`.
- `MetadataEditor`: add a “Calibrar letra” button next to “Expandir”, visible only when `isSingle && current`. Call `openCalibration({ tracks, selectedPaths, currentPath: current.path, track: current, initialLyrics: lyrics, mode: chooseCalibrationMode(parseLrc(lyrics, current.duration_secs)) })`. If the lyrics field is dirty, still pass the current text; the studio saves it.
- `KaraokeStage`: replace `onClick={enterEditMode}` with `openCalibration({ tracks: useLibraryStore.getState().tracks, visiblePaths: useLibraryStore.getState().orderedVisiblePaths, currentPath: usePlayerStore.getState().currentTrack?.path, track: usePlayerStore.getState().currentTrack ?? undefined, initialLyrics: usePlayerStore.getState().lyrics?.raw })`. Deja que `openCalibration` elija el modo según la letra.
- `PlayerView`: “Editar Timestamps” calls the same with `mode: "fine"`; “Grabar con Espacio” calls it with `mode: "sync"`.
- Keep the old embedded handlers in place for this task; Task 10 removes them.

- [ ] **Step 4: Run tests and build**

Run: `npx vitest run src/features/lyrics-calibration/openCalibration.test.ts`
Expected: PASS.
Run: `npm run build`
Expected: 0 TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add src/features/lyrics-calibration/openCalibration.ts src/features/lyrics-calibration/openCalibration.test.ts src/features/player/KaraokeStage.tsx src/features/player/PlayerView.tsx src/features/inspector/MetadataEditor.tsx
git commit -m "feat(calibracion): abrir el estudio desde editor y reproductor"
```

---

### Task 10: Retirar la calibración incrustada

**Files:**
- Modify: `src/features/player/KaraokeStage.tsx`
- Modify: `src/features/player/PlayerView.tsx`
- Modify: `src/App.tsx`
- Modify: `src/stores/usePlayerStore.ts`
- Test: existing `npm test` and `npm run build`; no new tests.

**Interfaces:**
- Removes: `stageMode`, `syncDraftLines`, `enterEditMode`, `enterTapRecordMode`, `exitMode`, `handleCancelEdit`, `handleResetAllTimestamps`, `recordCurrentLineTimestamp`, `undoLastTimestamp`, `clearSingleTimestamp`, `insertMarker`, `removeDraftLine`, `nudgeTimestamp`, `applyManualTimestamp`, `applyLineEndSeconds`, `applyManualLineEnd`, `handleSaveSyncedLyrics`, edit/tap toolbars and banners, `karaokeStageMode`, `setKaraokeStageMode`, `isRecordingTapSync`, `setIsRecordingTapSync`.
- Keeps: normal karaoke render, `onSeek`, `onFetchOnline`, the “Calibrar” button now opening the studio.

- [ ] **Step 1: Remove the embedded mode from `KaraokeStage`**

- Delete the state/refs/functions listed above and every JSX block guarded by `stageMode !== "normal"` or `stageMode === "edit"|"tap_record"`.
- Keep `lines`, `activeIndex`, `synced`, `duration`, `bpm`, `onSeek`, `onFetchOnline`, `isLoadingLyrics`, `isLaptop`.
- Keep the normal stanza/list rendering and the “Calibrar” button.
- Remove the `stageMode`-specific imports if unused.

- [ ] **Step 2: Remove the state from `usePlayerStore`**

- Delete `karaokeStageMode`, `isRecordingTapSync`, `setKaraokeStageMode`, `setIsRecordingTapSync` from the interface and implementation.
- Remove `updateLyricLinesDraft` only if no other file uses it (`rg "updateLyricLinesDraft"`); otherwise keep it.
- Update `PlayerView` imports and any `setKaraokeStageMode` calls.
- Remove the `isRecordingTapSync` check from `App.tsx`’s Space handler.

- [ ] **Step 3: Verify no dead references**

Run: `rg "karaokeStageMode|isRecordingTapSync|setKaraokeStageMode|setIsRecordingTapSync|enterEditMode|enterTapRecordMode|syncDraftLines" src`
Expected: no matches.

- [ ] **Step 4: Run build and tests**

Run: `npm run build`
Expected: 0 errors.
Run: `npm test`
Expected: all tests pass.

- [ ] **Step 5: Manual check**

Run: `npm run tauri dev`; play a track with lyrics; verify the karaoke renders normally, the “Calibrar” button opens the studio, and no edit/tap toolbar remains in the player.

- [ ] **Step 6: Commit**

```bash
git add src/features/player/KaraokeStage.tsx src/features/player/PlayerView.tsx src/App.tsx src/stores/usePlayerStore.ts
git commit -m "refactor(calibracion): retirar la calibracion incrustada"
```

---

### Task 11: Guardado, evento y sincronización con el editor

**Files:**
- Create: `src/features/lyrics-calibration/calibrationEvents.ts`
- Test: `src/features/lyrics-calibration/calibrationEvents.test.ts`
- Modify: `src/features/lyrics-calibration/LyricsCalibrationHost.tsx`
- Modify: `src/features/inspector/MetadataEditor.tsx`

**Interfaces:**
- Produces:
  - `CALIBRATION_SAVED_EVENT = "kumbia:lyrics-calibration-saved"`
  - `emitCalibrationSaved(payload: { path: string; lrc: string }): void`
  - `onCalibrationSaved(handler: (payload: { path: string; lrc: string }) => void): () => void`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it, vi } from "vitest";
import { emitCalibrationSaved, onCalibrationSaved } from "./calibrationEvents";

describe("calibrationEvents", () => {
  it("emite y escucha el guardado", () => {
    const handler = vi.fn();
    const off = onCalibrationSaved(handler);
    emitCalibrationSaved({ path: "/a.mp3", lrc: "[00:01.00] A" });
    expect(handler).toHaveBeenCalledWith({ path: "/a.mp3", lrc: "[00:01.00] A" });
    off();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/lyrics-calibration/calibrationEvents.test.ts`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement the event and the save flow**

- `calibrationEvents.ts`: módulo con un `Set` de listeners en memoria; `emitCalibrationSaved` los recorre y `onCalibrationSaved` añade/elimina. No usa `window` ni Tauri, así funciona igual en el host integrado y se puede reutilizar desde el evento de la ventana en la Fase 2.
- In `LyricsCalibrationHost` `onSave`:
  - `const result = await saveLyricsForTrack(track.path, lines)`.
  - If `!result.ok`: `setError(result.error ?? "No se pudo guardar")`; return.
  - `markSaved(); emitCalibrationSaved({ path: track.path, lrc: result.lrc })`.
  - Update `useLibraryStore.getState().updateTracksFromUpdates([{ path: track.path, lyrics: result.lrc }])`.
  - If `usePlayerStore.getState().currentTrack?.path === track.path`, call `usePlayerStore.getState().syncTrackMetadata({ path: track.path, lyrics: result.lrc })`.
- In `MetadataEditor`, subscribe with `onCalibrationSaved` in a `useEffect`; if `payload.path === current?.path`, `setLyrics(payload.lrc)` and remove `"lyrics"` from `touchedFields`. Do not reset other fields.
- “Guardar y siguiente”: guarda; si `index < queue.length - 1`, llama a `loadCalibrationEntry(session.queue, session.index + 1)`; en la última pista el botón queda deshabilitado y no se navega. El botón normal `Guardar` de la cabecera sigue disponible y el estudio permanece abierto.

- [ ] **Step 4: Run tests and build**

Run: `npx vitest run src/features/lyrics-calibration/calibrationEvents.test.ts`
Expected: PASS.
Run: `npm run build`
Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/features/lyrics-calibration/calibrationEvents.ts src/features/lyrics-calibration/calibrationEvents.test.ts src/features/lyrics-calibration/LyricsCalibrationHost.tsx src/features/inspector/MetadataEditor.tsx
git commit -m "feat(calibracion): guardado y aviso al editor"
```

---

### Task 12: Documentación y verificación final

**Files:**
- Modify: `docs/04-diseno/pantallas.md`
- Modify: `docs/03-arquitectura/decisiones.md`
- Modify: `docs/06-calidad/pruebas.md`
- Modify: `docs/07-gestion/changelog.md`
- Modify: `docs/03-arquitectura/arquitectura.md` (tree/entry points)
- Modify: `docs/07-gestion/roadmap.md` (hito 2)
- Modify: `docs/superpowers/specs/2026-11-29-estudio-calibracion-letras-diseno.md` y este plan (nombre del panel y comportamiento de la última pista)

**Interfaces:**
- No new code; documents the studio, the removed embedded mode and the test coverage.

- [ ] **Step 1: Update the docs**

- `pantallas.md`: add “Estudio de Calibración de Letras” with the full-screen portal, line list, transport, queue and entry points.
- `decisiones.md`: add a `DEC-044` for “estudio integrado reemplaza la calibración incrustada; audio propio; portal sin desmontar”.
- `pruebas.md`: add the new test files and the manual checks (laptop, two screens later).
- `changelog.md`: add to `[Unreleased]` a `### 🎼 Calibración de Letras` section with the feature and tests.
- `arquitectura.md`: update the feature tree with `src/features/lyrics-calibration/` and remove the embedded calibration mode.

- [ ] **Step 2: Run the full verification**

Run:
```bash
npm run build
npm test
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml
```
Expected: 0 errors; all tests pass.

- [ ] **Step 3: Manual acceptance**

- Open the studio from the Editor with one track; verify the main editor is still mounted behind and its unsaved fields survive.
- Write a new line, press Enter, verify it stamps only if unmarked.
- Edit a timed line, press Enter, verify the time is preserved.
- Use Marcar/F2 to overwrite a time.
- Use nudge, loop, rate, play/pause.
- Save; verify the tag and the editor’s lyrics field update.
- Close with unsaved changes; verify the confirmation.
- Verify the normal karaoke still works and no embedded toolbar appears.

- [ ] **Step 4: Commit**

```bash
git add docs/04-diseno/pantallas.md docs/03-arquitectura/decisiones.md docs/06-calidad/pruebas.md docs/07-gestion/changelog.md docs/07-gestion/roadmap.md docs/03-arquitectura/arquitectura.md docs/superpowers/specs/2026-11-29-estudio-calibracion-letras-diseno.md docs/superpowers/plans/2026-11-29-estudio-calibracion-letras.md
git commit -m "docs(calibracion): documentar el estudio de letras"
```

---

## Phase 2 (fuera de este plan)

La ventana independiente, la segunda pantalla, el comando Rust, las capabilities y los eventos entre ventanas se planifican en un documento aparte después de validar la Fase 1. El `LyricsCalibrationWorkspace` y el store deben quedar preparados para recibir un `transport` externo y una sesión desde Rust; no se implementa aquí.

## Self-Review

- **Spec coverage:** tipos/líneas (Task 1), cola (Task 2), persistencia (Task 3), store (Task 4), audio (Task 5), atajos (Task 6), host/layout (Task 7), filas/transporte/cola (Task 8), entradas (Task 9), retiro del modo incrustado (Task 10), guardado/evento (Task 11), docs/verificación (Task 12). La ventana y la segunda pantalla quedan explícitamente en Fase 2.
- **Step scan:** cada paso tiene una acción y un resultado comprobable; las tareas de UI se validan manualmente porque el proyecto no tiene Testing Library y la lógica pura está cubierta por Vitest.
- **Type consistency:** `CalibrationSession`, `CalibrationTransport`, `CalibrationQueueItem`, `SaveLyricsResult` y las acciones del store se definen en Task 1/3/4 y se usan con los mismos nombres en las tareas siguientes.
- **Review Focus:** los cinco riesgos tienen prueba o verificación manual asignada (Task 1, Task 4, Task 7, Task 8, Task 11).
- **Proportion:** el plan evita transcribir los componentes; fija interfaces, valores y pruebas, y deja el cuerpo de la UI al constructor.
