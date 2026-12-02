import { create } from "zustand";
import type { LyricLine } from "../services/lyricsService";
import type {
  CalibrationHost,
  CalibrationMode,
  CalibrationPlaybackState,
  CalibrationSession,
} from "../features/lyrics-calibration/types";
import {
  clearAllLineTimes,
  clearLineTime,
  insertLineAfter,
  nudgeLine,
  removeLineAt,
  stampEndLine,
  stampLine,
  updateLineText as updateLineTextUtil,
} from "../features/lyrics-calibration/calibrationUtils";
import { mergeLyricsText } from "../features/lyrics-calibration/lyricsDraft";

/** Máximo de pasos de deshacer que conserva el estudio. */
const MAX_HISTORY = 50;

interface TextEditSnapshot {
  lines: LyricLine[];
  index: number;
}

/**
 * Snapshot vivo de la edición de texto en curso. Vive fuera del estado de
 * Zustand para no notificar a los suscriptores en cada pulsación: mientras
 * exista, `updateLineText` no empuja historia y `commitTextEdit` la empuja una
 * sola vez al terminar.
 */
let textEditSnapshot: TextEditSnapshot | null = null;

interface LyricsCalibrationState {
  isOpen: boolean;
  host: CalibrationHost;
  session: CalibrationSession | null;
  lines: LyricLine[];
  mode: CalibrationMode;
  activeLineIndex: number;
  dirty: boolean;
  undoStack: LyricLine[][];
  redoStack: LyricLine[][];
  error: string | null;
  isOpening: boolean;

  open: (session: CalibrationSession, host?: CalibrationHost) => void;
  replaceSession: (session: CalibrationSession) => void;
  close: () => void;
  setMode: (mode: CalibrationMode) => void;
  setActiveLine: (index: number) => void;
  setPlayback: (partial: Partial<CalibrationPlaybackState>) => void;
  beginTextEdit: (index: number) => void;
  updateLineText: (index: number, text: string) => void;
  /** Reemplaza la letra completa desde el editor conservando los tiempos. */
  updateLyricsText: (text: string) => void;
  commitTextEdit: () => void;
  setLines: (lines: LyricLine[], record?: boolean) => void;
  stamp: (index: number, time: number, overwrite: boolean) => void;
  stampEnd: (index: number, time: number) => void;
  clearAllTimestamps: () => void;
  nudge: (index: number, delta: number, fallbackTime?: number) => void;
  clearTime: (index: number) => void;
  insertLine: (index: number) => void;
  removeLine: (index: number) => void;
  undo: () => void;
  redo: () => void;
  markSaved: () => void;
  setError: (error: string | null) => void;
  setOpening: (isOpening: boolean) => void;
}

function createInitialState() {
  return {
    isOpen: false,
    host: "integrated" as CalibrationHost,
    session: null,
    lines: [] as LyricLine[],
    mode: "text" as CalibrationMode,
    activeLineIndex: 0,
    dirty: false,
    undoStack: [] as LyricLine[][],
    redoStack: [] as LyricLine[][],
    error: null,
    isOpening: false,
  };
}

/** Dos listas de líneas son equivalentes si coinciden texto, tiempo y marcas. */
function sameLines(a: LyricLine[], b: LyricLine[]): boolean {
  if (a.length !== b.length) return false;
  return a.every(
    (line, i) =>
      line.time === b[i].time &&
      line.endTime === b[i].endTime &&
      line.text === b[i].text &&
      line.kind === b[i].kind &&
      line.isStanzaStart === b[i].isStanzaStart
  );
}

/** Apila la historia recortando a `MAX_HISTORY`; el paso más viejo se descarta. */
function pushHistory(stack: LyricLine[][], lines: LyricLine[]): LyricLine[][] {
  const next = [...stack, lines];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

/** Refleja los cambios de líneas dentro de la sesión abierta. */
function sessionWithLines(
  session: CalibrationSession | null,
  lines: LyricLine[]
): CalibrationSession | null {
  return session ? { ...session, lines } : null;
}

export const useLyricsCalibrationStore = create<LyricsCalibrationState>((set, get) => ({
  ...createInitialState(),

  open: (session, host = "integrated") => {
    textEditSnapshot = null;
    set({
      isOpen: true,
      host,
      session,
      lines: session.lines,
      mode: session.mode,
      activeLineIndex: session.activeLineIndex,
      dirty: false,
      undoStack: [],
      redoStack: [],
      error: null,
    });
  },

  replaceSession: (session) => {
    textEditSnapshot = null;
    set((state) => ({
      session,
      lines: session.lines,
      mode: session.mode,
      activeLineIndex: session.activeLineIndex,
      dirty: false,
      undoStack: [],
      redoStack: [],
      error: null,
      isOpen: state.isOpen,
      host: state.host,
    }));
  },

  close: () => {
    textEditSnapshot = null;
    set({ ...createInitialState() });
  },

  setMode: (mode) =>
    set((state) => ({
      mode,
      session: state.session ? { ...state.session, mode } : null,
    })),

  setActiveLine: (index) =>
    set((state) => ({
      activeLineIndex: index,
      session: state.session ? { ...state.session, activeLineIndex: index } : null,
    })),

  setPlayback: (partial) =>
    set((state) => {
      if (!state.session) return { session: null };
      return {
        session: {
          ...state.session,
          playback: { ...state.session.playback, ...partial },
        },
      };
    }),

  beginTextEdit: (index) => {
    textEditSnapshot = { lines: get().lines, index };
  },

  updateLineText: (index, text) => {
    const lines = updateLineTextUtil(get().lines, index, text);
    set((state) => ({
      lines,
      session: sessionWithLines(state.session, lines),
      dirty: true,
    }));
  },

  updateLyricsText: (text) => {
    const { lines, activeLineIndex, session } = get();
    const next = mergeLyricsText(lines, text);
    if (sameLines(lines, next)) return;

    const nextActive =
      next.length === 0
        ? -1
        : Math.min(Math.max(activeLineIndex, 0), next.length - 1);

    set({
      lines: next,
      session: session
        ? { ...session, lines: next, activeLineIndex: nextActive }
        : null,
      activeLineIndex: nextActive,
      dirty: true,
    });
  },

  commitTextEdit: () => {
    const snapshot = textEditSnapshot;
    textEditSnapshot = null;
    if (!snapshot) return;

    const { lines } = get();
    if (sameLines(snapshot.lines, lines)) return;

    set((state) => ({
      undoStack: pushHistory(state.undoStack, snapshot.lines),
      redoStack: [],
    }));
  },

  setLines: (lines, record = true) =>
    set((state) => ({
      lines,
      session: sessionWithLines(state.session, lines),
      dirty: true,
      undoStack: record ? pushHistory(state.undoStack, state.lines) : state.undoStack,
      redoStack: record ? [] : state.redoStack,
    })),

  stamp: (index, time, overwrite) => {
    const { lines } = get();
    const next = stampLine(lines, index, time, overwrite);
    if (sameLines(lines, next)) return;
    get().setLines(next, true);
  },

  stampEnd: (index, time) => {
    const { lines } = get();
    const next = stampEndLine(lines, index, time);
    if (sameLines(lines, next)) return;
    get().setLines(next, true);
  },

  clearAllTimestamps: () => {
    const { lines } = get();
    const next = clearAllLineTimes(lines);
    if (sameLines(lines, next)) return;
    get().setLines(next, true);
  },

  nudge: (index, delta, fallbackTime) => {
    const { lines } = get();
    const next = nudgeLine(lines, index, delta, fallbackTime);
    if (sameLines(lines, next)) return;
    get().setLines(next, true);
  },

  clearTime: (index) => {
    const { lines } = get();
    const next = clearLineTime(lines, index);
    if (sameLines(lines, next)) return;
    get().setLines(next, true);
  },

  insertLine: (index) => {
    get().setLines(insertLineAfter(get().lines, index), true);
  },

  removeLine: (index) => {
    get().setLines(removeLineAt(get().lines, index), true);
  },

  undo: () => {
    const { undoStack, redoStack, lines, session } = get();
    if (undoStack.length === 0) return;
    textEditSnapshot = null;
    const previous = undoStack[undoStack.length - 1];
    set({
      lines: previous,
      session: sessionWithLines(session, previous),
      undoStack: undoStack.slice(0, -1),
      redoStack: pushHistory(redoStack, lines),
      dirty: true,
    });
  },

  redo: () => {
    const { undoStack, redoStack, lines, session } = get();
    if (redoStack.length === 0) return;
    textEditSnapshot = null;
    const next = redoStack[redoStack.length - 1];
    set({
      lines: next,
      session: sessionWithLines(session, next),
      undoStack: pushHistory(undoStack, lines),
      redoStack: redoStack.slice(0, -1),
      dirty: true,
    });
  },

  markSaved: () => set({ dirty: false }),

  setError: (error) => set({ error }),

  setOpening: (isOpening) => set({ isOpening }),
}));

/** Restaura el estado vacío del estudio. Pensado para los tests. */
export function resetCalibrationStore(): void {
  textEditSnapshot = null;
  useLyricsCalibrationStore.setState({ ...createInitialState() }, false);
}
