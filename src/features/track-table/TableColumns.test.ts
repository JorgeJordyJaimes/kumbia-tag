import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { columns, moveColumnKey } from "./TableColumns";
import type { AudioMetadata } from "../../types";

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

describe("columna Estrellas", () => {
  const ratingCol = columns.find((c) => c.key === "rating");
  const makeTrack = (rating?: number): AudioMetadata =>
    ({
      path: "C:/musica/tema.mp3",
      filename: "tema.mp3",
      format: "MP3",
      has_cover: false,
      rating,
    }) as AudioMetadata;

  it("existe una columna rating titulada Estrellas tras Energía", () => {
    const keys = columns.map((c) => String(c.key));

    expect(ratingCol?.label).toBe("Estrellas");
    expect(keys.indexOf("rating")).toBe(keys.indexOf("energy_level") + 1);
  });

  it("muestra el número de estrellas cuando la pista tiene clasificación", () => {
    const html = renderToStaticMarkup(ratingCol!.renderCell(makeTrack(4), 0));

    expect(html).toContain("Clasificación: 4 de 5 estrellas");
    expect(html.replace(/<[^>]*>/g, "")).toBe("4");
  });

  it("muestra medias estrellas como 4.5", () => {
    const html = renderToStaticMarkup(ratingCol!.renderCell(makeTrack(4.5), 0));

    expect(html).toContain("Clasificación: 4.5 de 5 estrellas");
    expect(html.replace(/<[^>]*>/g, "")).toBe("4.5");
  });

  it("deja la celda vacía cuando la pista no tiene estrellas", () => {
    for (const rating of [undefined, 0]) {
      const html = renderToStaticMarkup(ratingCol!.renderCell(makeTrack(rating), 0));

      expect(html.replace(/<[^>]*>/g, "")).toBe("");
      expect(html).not.toContain("<svg");
    }
  });
});
