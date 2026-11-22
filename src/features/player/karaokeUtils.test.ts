import { describe, expect, it } from "vitest";
import {
  formatArchiveTimestamp,
  formatMmSsCc,
  getInstrumentalBarScale,
  getInstrumentalTimelineState,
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
