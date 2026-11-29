import { describe, expect, it } from "vitest";
import {
  base64Size,
  formatLimitMb,
  MAX_CLIPBOARD_BYTES,
  textSize,
} from "./clipboardLimits";

describe("clipboardLimits", () => {
  it("calcula tamaños de campos base64 y texto", () => {
    expect(base64Size("AAAA")).toBe(4);
    expect(base64Size(null)).toBe(0);
    expect(textSize("Hola")).toBe(4);
    expect(textSize(undefined)).toBe(0);
  });

  it("formatea el límite en MB", () => {
    expect(formatLimitMb(MAX_CLIPBOARD_BYTES)).toBe("64 MB");
  });
});
