import { describe, expect, it } from "vitest";
import { formatArchiveTimestamp, formatMmSsCc } from "./karaokeUtils";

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
