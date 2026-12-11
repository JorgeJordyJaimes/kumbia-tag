import { describe, expect, it } from "vitest";
import { getPreloadedEntityImage } from "./entityImages";

describe("getPreloadedEntityImage", () => {
  it("resuelve un sello del lote por su clave exacta", () => {
    const url = getPreloadedEntityImage("publisher", "Infopesa");
    expect(url).toBeTruthy();
    expect(url).toContain(".webp");
  });

  it("tolera acentos y mayúsculas (Horoscopo ≡ Horóscopo)", () => {
    expect(getPreloadedEntityImage("publisher", "Horoscopo")).toBeTruthy();
    expect(getPreloadedEntityImage("publisher", "HORÓSCOPO")).toBeTruthy();
  });

  it("tolera la variante con espacio (Sono Radio ≡ Sonoradio)", () => {
    expect(getPreloadedEntityImage("publisher", "Sono Radio")).toBeTruthy();
  });

  it("devuelve null si la entidad no está en el lote o el tipo no coincide", () => {
    expect(getPreloadedEntityImage("publisher", "Sello Inexistente XYZ")).toBeNull();
    expect(getPreloadedEntityImage("singer", "Infopesa")).toBeNull();
    expect(getPreloadedEntityImage("group", "Infopesa")).toBeNull();
    expect(getPreloadedEntityImage("publisher", "  ")).toBeNull();
  });
});
