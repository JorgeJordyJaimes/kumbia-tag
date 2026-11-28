import { describe, expect, it } from "vitest";
import {
  formatArchiveTimestamp,
  formatMmSsCc,
  getInstrumentalBarScale,
  getInstrumentalTimelineState,
  getSegmentFill,
  getWipeProgress,
  MAX_WIPE_SECONDS,
  splitWipeSegments,
} from "./karaokeUtils";

describe("formatMmSsCc", () => {
  it("formatea segundos como MM:SS.cc", () => {
    expect(formatMmSsCc(0)).toBe("00:00.00");
    expect(formatMmSsCc(65.5)).toBe("01:05.50");
    expect(formatMmSsCc(3599.5)).toBe("59:59.50");
  });

  it("devuelve el marcador vacío para valores inválidos", () => {
    expect(formatMmSsCc(-1)).toBe("--:--.--");
    expect(formatMmSsCc(Number.NaN)).toBe("--:--.--");
  });
});

describe("formatArchiveTimestamp", () => {
  it("formatea segundos como MM:SS", () => {
    expect(formatArchiveTimestamp(0)).toBe("00:00");
    expect(formatArchiveTimestamp(65)).toBe("01:05");
    expect(formatArchiveTimestamp(3599)).toBe("59:59");
  });

  it("devuelve el marcador vacío para valores inválidos", () => {
    expect(formatArchiveTimestamp(-1)).toBe("--:--");
    expect(formatArchiveTimestamp(Number.NaN)).toBe("--:--");
  });
});

describe("getInstrumentalBarScale", () => {
  it("va de llena a vacía entre inicio y fin", () => {
    expect(getInstrumentalBarScale(10, 10, 20)).toBe(1);
    expect(getInstrumentalBarScale(15, 10, 20)).toBe(0.5);
    expect(getInstrumentalBarScale(20, 10, 20)).toBe(0);
  });

  it("se mantiene acotada antes y después del pasaje", () => {
    expect(getInstrumentalBarScale(5, 10, 20)).toBe(1);
    expect(getInstrumentalBarScale(25, 10, 20)).toBe(0);
  });
});

describe("getInstrumentalTimelineState", () => {
  it("no muestra cuenta fuera de los últimos tres segundos", () => {
    const state = getInstrumentalTimelineState(12, 10, 20);
    expect(state.progress).toBeCloseTo(0.2);
    expect(state.barScale).toBeCloseTo(0.8);
    expect(state.remaining).toBe(8);
    expect(state.showCountdown).toBe(false);
    expect(state.remainingLabel).toBe("8 s");
  });

  it("muestra la cuenta y los puntos en los últimos tres segundos", () => {
    const state = getInstrumentalTimelineState(18, 10, 20);
    expect(state.remaining).toBe(2);
    expect(state.showCountdown).toBe(true);
    expect(state.filledDots).toBe(2);
    expect(state.countdownLabel).toBe(2);
  });

  it("drena puntos y etiqueta con el mismo reloj en el último segundo", () => {
    const state = getInstrumentalTimelineState(19.2, 10, 20);
    expect(state.showCountdown).toBe(true);
    expect(state.filledDots).toBe(1);
    expect(state.countdownLabel).toBe(1);
    expect(state.remainingLabel).toBe("1 s");
  });

  it("no muestra cuenta en pasajes de menos de cuatro segundos", () => {
    const state = getInstrumentalTimelineState(12, 10, 13);
    expect(state.showCountdown).toBe(false);
  });

  it("cierra la cuenta al llegar al final", () => {
    const state = getInstrumentalTimelineState(20, 10, 20);
    expect(state.remaining).toBe(0);
    expect(state.showCountdown).toBe(false);
  });
});

describe("splitWipeSegments", () => {
  it("separa palabras y espacios conservando sus índices", () => {
    const segments = splitWipeSegments("Hola  mundo");
    expect(segments).toHaveLength(3);
    expect(segments[0]).toMatchObject({
      text: "Hola",
      start: 0,
      end: 4,
      isSpace: false,
    });
    expect(segments[1]).toMatchObject({
      text: "  ",
      start: 4,
      end: 6,
      isSpace: true,
    });
    expect(segments[2]).toMatchObject({
      text: "mundo",
      start: 6,
      end: 11,
      isSpace: false,
    });
  });

  it("devuelve una lista vacía para un texto vacío", () => {
    expect(splitWipeSegments("")).toEqual([]);
  });
});

describe("getWipeProgress", () => {
  it("avanza de 0 a 1 entre inicio y fin", () => {
    expect(getWipeProgress(10, 10, 20)).toBe(0);
    expect(getWipeProgress(15, 10, 20)).toBe(0.5);
    expect(getWipeProgress(20, 10, 20)).toBe(1);
  });

  it("se mantiene acotado antes y después del verso", () => {
    expect(getWipeProgress(5, 10, 20)).toBe(0);
    expect(getWipeProgress(25, 10, 20)).toBe(1);
  });

  it("aplica el tope cuando el fin está en un silencio largo", () => {
    expect(getWipeProgress(15, 10, 40)).toBeCloseTo(0.5);
    expect(getWipeProgress(10 + MAX_WIPE_SECONDS, 10, 40)).toBe(1);
  });

  it("usa el tope cuando no hay fin válido", () => {
    expect(getWipeProgress(10 + MAX_WIPE_SECONDS / 2, 10, null)).toBe(0.5);
    expect(getWipeProgress(10 + MAX_WIPE_SECONDS, 10, 9)).toBe(1);
  });

  it("no pinta líneas sin tiempo", () => {
    expect(getWipeProgress(30, -1, 40)).toBe(0);
  });
});

describe("getSegmentFill", () => {
  const segment = { start: 5, end: 10, isSpace: false };

  it("devuelve 0 antes de alcanzar la palabra", () => {
    expect(getSegmentFill(0, segment, 20)).toBe(0);
  });

  it("pinta la fracción correspondiente dentro de la palabra", () => {
    expect(getSegmentFill(0.35, segment, 20)).toBe(0.4);
  });

  it("devuelve 1 cuando la palabra ya quedó atrás", () => {
    expect(getSegmentFill(0.75, segment, 20)).toBe(1);
  });

  it("ignora los espacios", () => {
    expect(
      getSegmentFill(0.5, { start: 0, end: 3, isSpace: true }, 10)
    ).toBe(0);
  });
});
