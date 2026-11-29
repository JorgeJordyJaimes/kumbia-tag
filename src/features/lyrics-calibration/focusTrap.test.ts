import { describe, expect, it } from "vitest";
import { getNextFocusableIndex } from "./focusTrap";

describe("getNextFocusableIndex", () => {
  it("avanza y vuelve al inicio al llegar al final", () => {
    expect(getNextFocusableIndex(0, 3, false)).toBe(1);
    expect(getNextFocusableIndex(2, 3, false)).toBe(0);
  });

  it("retrocede y vuelve al final al llegar al inicio", () => {
    expect(getNextFocusableIndex(2, 3, true)).toBe(1);
    expect(getNextFocusableIndex(0, 3, true)).toBe(2);
  });

  it("entra por el extremo correcto si el foco está fuera del diálogo", () => {
    expect(getNextFocusableIndex(-1, 3, false)).toBe(0);
    expect(getNextFocusableIndex(-1, 3, true)).toBe(2);
    expect(getNextFocusableIndex(9, 3, false)).toBe(0);
  });

  it("no devuelve índice sin elementos enfocables", () => {
    expect(getNextFocusableIndex(0, 0, false)).toBe(-1);
  });
});
