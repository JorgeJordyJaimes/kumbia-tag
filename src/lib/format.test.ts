import { describe, expect, it } from "vitest";
import { formatDuration } from "./format";

describe("formatDuration", () => {
  it("formatea segundos como M:SS", () => {
    expect(formatDuration(5)).toBe("0:05");
    expect(formatDuration(65)).toBe("1:05");
  });

  it("devuelve el marcador vacío para cero o valores inválidos", () => {
    expect(formatDuration(0)).toBe("--:--");
    expect(formatDuration(undefined)).toBe("--:--");
    expect(formatDuration(-10)).toBe("--:--");
  });
});
