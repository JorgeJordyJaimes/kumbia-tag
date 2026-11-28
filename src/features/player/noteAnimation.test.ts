import { describe, expect, it } from "vitest";
import { getNoteAnimationParams, getNoteVisual } from "./noteAnimation";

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
