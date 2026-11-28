import { describe, expect, it } from "vitest";
import { formatMultiValue, splitMultiValue } from "./multiValue";

describe("splitMultiValue", () => {
  it("separa por punto y coma y recorta espacios", () => {
    expect(splitMultiValue("Cumbia; Chicha ; Cumbia Sonidera")).toEqual([
      "Cumbia",
      "Chicha",
      "Cumbia Sonidera",
    ]);
  });

  it("admite el punto y coma de ancho completo", () => {
    expect(splitMultiValue("Infopesa；Sono Radio")).toEqual([
      "Infopesa",
      "Sono Radio",
    ]);
  });

  it("elimina vacíos y duplicados sin distinguir mayúsculas", () => {
    expect(splitMultiValue("Cumbia;  ; cumbia; Chicha")).toEqual([
      "Cumbia",
      "Chicha",
    ]);
  });

  it("devuelve una lista vacía para valores ausentes o vacíos", () => {
    expect(splitMultiValue(undefined)).toEqual([]);
    expect(splitMultiValue(null)).toEqual([]);
    expect(splitMultiValue("   ;  ")).toEqual([]);
  });

  it("formatea con un separador visual", () => {
    expect(formatMultiValue("Cumbia; Chicha")).toBe("Cumbia · Chicha");
    expect(formatMultiValue(undefined)).toBe("");
  });
});
