import { describe, expect, it } from "vitest";
import { columns, moveColumnKey } from "./TableColumns";

describe("moveColumnKey", () => {
  const order = ["filename", "album_artist", "artist", "title"];

  it("mueve una columna hacia la derecha", () => {
    expect(moveColumnKey(order, "filename", "artist")).toEqual([
      "album_artist",
      "artist",
      "filename",
      "title",
    ]);
  });

  it("mueve una columna hacia la izquierda", () => {
    expect(moveColumnKey(order, "title", "album_artist")).toEqual([
      "filename",
      "title",
      "album_artist",
      "artist",
    ]);
  });

  it("no cambia el orden si origen y destino coinciden o faltan", () => {
    expect(moveColumnKey(order, "title", "title")).toEqual(order);
    expect(moveColumnKey(order, "missing", "title")).toEqual(order);
    expect(moveColumnKey(order, "title", "missing")).toEqual(order);
  });
});

describe("columna Director", () => {
  it("existe una columna conductor titulada Director tras Compositor", () => {
    const keys = columns.map((c) => String(c.key));
    const director = columns.find((c) => c.key === "conductor");

    expect(director?.label).toBe("Director");
    expect(keys.indexOf("conductor")).toBe(keys.indexOf("composer") + 1);
  });
});
