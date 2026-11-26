import { describe, expect, it } from "vitest";
import {
  computeAuroraEnergy,
  getAuroraGlow,
  getAuroraPulse,
} from "./auroraEnergy";

const filled = (length: number, value: number) =>
  new Uint8Array(length).fill(value);

describe("computeAuroraEnergy", () => {
  it("devuelve cero sin datos", () => {
    expect(computeAuroraEnergy(null)).toEqual({ bass: 0, mid: 0, high: 0 });
    expect(computeAuroraEnergy(undefined)).toEqual({ bass: 0, mid: 0, high: 0 });
    expect(computeAuroraEnergy(new Uint8Array(0))).toEqual({
      bass: 0,
      mid: 0,
      high: 0,
    });
  });

  it("normaliza 255 como 1 en la banda de graves", () => {
    const data = new Uint8Array(128);
    data.fill(255, 0, 10);
    const energy = computeAuroraEnergy(data);
    expect(energy.bass).toBeCloseTo(1, 5);
    expect(energy.mid).toBe(0);
    expect(energy.high).toBe(0);
  });

  it("calcula medias parciales por banda", () => {
    const data = new Uint8Array(128);
    data.fill(128, 0, 10);
    data.fill(255, 10, 48);
    const energy = computeAuroraEnergy(data);
    expect(energy.bass).toBeCloseTo(128 / 255, 5);
    expect(energy.mid).toBeCloseTo(1, 5);
    expect(energy.high).toBe(0);
  });

  it("tolera espectros cortos", () => {
    const energy = computeAuroraEnergy(filled(5, 255));
    expect(energy.bass).toBeCloseTo(1, 5);
    expect(energy.mid).toBe(0);
    expect(energy.high).toBe(0);
  });
});

describe("getAuroraPulse / getAuroraGlow", () => {
  it("en silencio queda en reposo", () => {
    const silence = { bass: 0, mid: 0, high: 0 };
    expect(getAuroraPulse(silence)).toBe(1);
    expect(getAuroraGlow(silence)).toBeCloseTo(0.86, 5);
  });

  it("con música intensa crece y se limita a 1", () => {
    const strong = { bass: 1, mid: 1, high: 1 };
    expect(getAuroraPulse(strong)).toBeCloseTo(1.07, 5);
    expect(getAuroraGlow(strong)).toBe(1);
  });
});
