import { describe, expect, it } from "vitest";
import type { LyricLine } from "../../services/lyricsService";
import {
  analyzeInstrumentalGaps,
  getDisplayState,
  getNoteAnimationParams,
  getNoteVisual,
  isNoteVisible,
} from "./instrumentalGap";

const linesFrom = (times: number[]): LyricLine[] =>
  times.map((time, index) => ({
    time,
    text: `verso ${index + 1}`,
  }));

describe("analyzeInstrumentalGaps", () => {
  it("no detecta huecos cuando la letra fluye sin pausas largas", () => {
    const lines = linesFrom([0, 3, 6, 9, 12]);
    const analysis = analyzeInstrumentalGaps(lines, 15, true);
    expect(analysis.gaps).toEqual([]);
    expect(analysis.tail).toBeNull();
    expect(analysis.threshold).toBe(8);
  });

  it("detecta un hueco de 9 s y descarta uno de 7 s", () => {
    const nineSeconds = analyzeInstrumentalGaps(
      linesFrom([0, 3, 6, 9, 18]),
      20,
      true
    );
    expect(nineSeconds.gaps).toEqual([{ lineIndex: 3, since: 9, until: 18 }]);

    const sevenSeconds = analyzeInstrumentalGaps(
      linesFrom([0, 3, 6, 9, 16]),
      20,
      true
    );
    expect(sevenSeconds.gaps).toEqual([]);
  });

  it("con una sola línea nunca hay hueco ni cola", () => {
    const analysis = analyzeInstrumentalGaps(linesFrom([5]), 100, true);
    expect(analysis.gaps).toEqual([]);
    expect(analysis.tail).toBeNull();
  });

  it("ignora la última línea sin tiempo para la mediana y la cola", () => {
    const lines: LyricLine[] = [
      ...linesFrom([0, 3, 6, 9]),
      { time: -1, text: "sin tiempo" },
    ];
    const analysis = analyzeInstrumentalGaps(lines, 185, true);
    expect(analysis.lastTimedIndex).toBe(3);
    expect(analysis.tail).toEqual({ lineIndex: 3, since: 9 });
  });

  it("detecta la cola de 41 s en una canción de 185 s cuya letra termina en 144 s", () => {
    const analysis = analyzeInstrumentalGaps(
      linesFrom([0, 3, 6, 144]),
      185,
      true
    );
    expect(analysis.tail).toEqual({ lineIndex: 3, since: 144 });
  });

  it("no detecta nada si el documento no está sincronizado", () => {
    const analysis = analyzeInstrumentalGaps(
      linesFrom([0, 3, 6, 144]),
      185,
      false
    );
    expect(analysis.gaps).toEqual([]);
    expect(analysis.tail).toBeNull();
  });
});

describe("getDisplayState", () => {
  it("devuelve Active fuera de huecos y cola", () => {
    const lines = linesFrom([0, 3, 6, 9, 12]);
    expect(getDisplayState(7, lines, 15, true)).toEqual({
      kind: "active",
      index: 2,
    });
  });

  it("devuelve Gap dentro del hueco y Active al entrar el siguiente verso", () => {
    const lines = linesFrom([0, 3, 6, 9, 18]);
    expect(getDisplayState(10, lines, 20, true)).toEqual({
      kind: "gap",
      since: 9,
      until: 18,
    });
    expect(getDisplayState(18, lines, 20, true).kind).toBe("active");
  });

  it("devuelve Tail desde el último verso hasta el final", () => {
    const lines = linesFrom([0, 3, 6, 144]);
    expect(getDisplayState(144, lines, 185, true)).toEqual({
      kind: "tail",
      since: 144,
    });
    expect(getDisplayState(150, lines, 185, true)).toEqual({
      kind: "tail",
      since: 144,
    });
    expect(getDisplayState(185, lines, 185, true)).toEqual({
      kind: "tail",
      since: 144,
    });

    // Sin hueco previo: antes del último verso el estado sigue siendo Active.
    const smoothTail = linesFrom([0, 3, 6, 9, 10]);
    expect(getDisplayState(9.5, smoothTail, 100, true).kind).toBe("active");
    expect(getDisplayState(10, smoothTail, 100, true)).toEqual({
      kind: "tail",
      since: 10,
    });
  });

  it("nunca devuelve nota si la letra no está sincronizada", () => {
    const lines = linesFrom([0, 3, 6, 144]);
    expect(getDisplayState(150, lines, 185, false).kind).toBe("active");
  });

  it("es determinista para el mismo instante", () => {
    const lines = linesFrom([0, 3, 6, 144]);
    const first = getDisplayState(150, lines, 185, true);
    const second = getDisplayState(150, lines, 185, true);
    expect(first).toEqual(second);
  });

  it("recalcula desde cero al cambiar de canción", () => {
    const firstSong = linesFrom([0, 3, 6, 144]);
    const secondSong = linesFrom([0, 3, 6, 9]);
    expect(getDisplayState(150, firstSong, 185, true).kind).toBe("tail");
    expect(getDisplayState(150, secondSong, 12, true).kind).toBe("active");
  });
});

describe("isNoteVisible", () => {
  it("espera el hold antes de mostrar la nota en un hueco", () => {
    const gap = { kind: "gap", since: 9, until: 18 } as const;
    expect(isNoteVisible(10, gap)).toBe(false);
    expect(isNoteVisible(12.5, gap)).toBe(true);
    expect(isNoteVisible(18, gap)).toBe(false);
  });

  it("en la cola espera el hold y se queda hasta el final", () => {
    const tail = { kind: "tail", since: 144 } as const;
    expect(isNoteVisible(146, tail)).toBe(false);
    expect(isNoteVisible(147.5, tail)).toBe(true);
    expect(isNoteVisible(185, tail)).toBe(true);
  });

  it("nunca muestra la nota en estado activo", () => {
    expect(isNoteVisible(100, { kind: "active", index: 3 })).toBe(false);
  });
});

describe("getNoteAnimationParams", () => {
  it("usa 4 s y amplitud 0.04 sin BPM válido", () => {
    expect(getNoteAnimationParams(undefined)).toEqual({
      periodMs: 4000,
      amplitude: 0.04,
    });
    expect(getNoteAnimationParams(0)).toEqual({
      periodMs: 4000,
      amplitude: 0.04,
    });
    expect(getNoteAnimationParams(400)).toEqual({
      periodMs: 4000,
      amplitude: 0.04,
    });
    expect(getNoteAnimationParams(Number.NaN)).toEqual({
      periodMs: 4000,
      amplitude: 0.04,
    });
  });

  it("convierte un BPM válido en período de 60000 / BPM", () => {
    expect(getNoteAnimationParams(120)).toEqual({
      periodMs: 500,
      amplitude: 0.06,
    });
  });
});

describe("getNoteVisual", () => {
  it("entra desde 0.85 y opacidad 0 hasta 1 y 1 en 300 ms", () => {
    const start = getNoteVisual(10, 10, 120);
    expect(start.opacity).toBe(0);
    expect(start.scale).toBeCloseTo(0.85, 5);

    const afterEntry = getNoteVisual(10.3, 10, 120);
    expect(afterEntry.opacity).toBe(1);
    expect(afterEntry.scale).toBeGreaterThan(0.99);
  });

  it("late con la seno del BPM sin acumular error", () => {
    const peak = getNoteVisual(10 + 0.75, 10, 120); // 1.5 períodos de 0.5 s
    expect(peak.scale).toBeCloseTo(1.06, 5);

    const again = getNoteVisual(10 + 0.75, 10, 120);
    expect(again).toEqual(peak);
  });

  it("usa la amplitud reducida sin BPM", () => {
    const peak = getNoteVisual(10 + 6, 10, undefined); // 1.5 períodos de 4 s
    expect(peak.scale).toBeCloseTo(1.04, 5);
  });
});
