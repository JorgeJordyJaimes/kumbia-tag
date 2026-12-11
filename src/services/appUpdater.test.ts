import { describe, expect, it } from "vitest";
import { isNewerVersion } from "./appUpdater";

describe("isNewerVersion", () => {
  it("detecta un parche nuevo", () => {
    expect(isNewerVersion("0.9.1", "0.9.0")).toBe(true);
  });

  it("compara numéricamente cada componente", () => {
    expect(isNewerVersion("0.10.0", "0.9.9")).toBe(true);
    expect(isNewerVersion("1.0.0", "0.9.9")).toBe(true);
  });

  it("tolera el prefijo v y espacios", () => {
    expect(isNewerVersion(" v0.9.1 ", "0.9.0")).toBe(true);
  });

  it("devuelve false si es igual o más antigua", () => {
    expect(isNewerVersion("0.9.0", "0.9.0")).toBe(false);
    expect(isNewerVersion("0.8.9", "0.9.0")).toBe(false);
  });

  it("devuelve false ante versiones inválidas", () => {
    expect(isNewerVersion("abc", "0.9.0")).toBe(false);
    expect(isNewerVersion("0.9.1", "0.9")).toBe(false);
  });
});
