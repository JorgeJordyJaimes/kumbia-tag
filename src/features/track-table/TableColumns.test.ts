import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  columns,
  moveColumnKey,
  EMPTY_CELL_SYMBOL,
  EmptyCell,
  ADVANCED_FLAG_COLUMN_KEYS,
} from "./TableColumns";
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

  it("deja la celda vacía con el guion normalizado cuando la pista no tiene estrellas", () => {
    for (const rating of [undefined, 0]) {
      const html = renderToStaticMarkup(ratingCol!.renderCell(makeTrack(rating), 0));

      expect(html.replace(/<[^>]*>/g, "")).toBe(EMPTY_CELL_SYMBOL);
      expect(html).not.toContain("<svg");
    }
  });
});

describe("columnas de metadatos avanzados", () => {
  const byKey = new Map(columns.map((c) => [String(c.key), c]));
  const baseTrack = (overrides: Partial<AudioMetadata> = {}): AudioMetadata =>
    ({
      path: "C:/musica/tema.mp3",
      filename: "tema.mp3",
      format: "MP3",
      has_cover: false,
      ...overrides,
    }) as AudioMetadata;

  const expectedFlags: Array<[string, string, keyof AudioMetadata]> = [
    ["is_compilation", "Recopilatorio", "is_compilation"],
    ["is_various_artists", "Varios Artistas", "is_various_artists"],
    ["is_split_release", "Disco Split", "is_split_release"],
    ["is_reissue", "Reedición", "is_reissue"],
    ["is_medley", "Mosaico", "is_medley"],
    ["is_unreleased_recording", "Grabación inédita", "is_unreleased_recording"],
  ];

  it("expone las columnas de banderas con su etiqueta y la clave de migración", () => {
    for (const [key, label] of expectedFlags) {
      expect(byKey.get(key)?.label).toBe(label);
      expect(ADVANCED_FLAG_COLUMN_KEYS).toContain(key);
    }
    expect(byKey.get("origin_45_catalog")?.label).toBe("Catálogo de referencia");
    expect(ADVANCED_FLAG_COLUMN_KEYS).toContain("origin_45_catalog");
  });

  it("muestra 'Sí' cuando la bandera está activa y el guion único cuando está desactivada o ausente", () => {
    for (const [key, , field] of expectedFlags) {
      const col = byKey.get(key)!;
      const activeHtml = renderToStaticMarkup(
        col.renderCell(baseTrack({ [field]: true } as Partial<AudioMetadata>), 0)
      );
      expect(activeHtml).toContain("Sí");
      expect(activeHtml).not.toContain(EMPTY_CELL_SYMBOL);

      for (const value of [false, undefined]) {
        const emptyHtml = renderToStaticMarkup(
          col.renderCell(baseTrack({ [field]: value } as Partial<AudioMetadata>), 0)
        );
        expect(emptyHtml.replace(/<[^>]*>/g, "")).toBe(EMPTY_CELL_SYMBOL);
        expect(emptyHtml).not.toContain("Sí");
      }
    }
  });

  it("muestra el catálogo de referencia solo cuando la grabación no es inédita", () => {
    const col = byKey.get("origin_45_catalog")!;

    const normal = renderToStaticMarkup(
      col.renderCell(
        baseTrack({ is_unreleased_recording: false, origin_45_catalog: "SGL-001" }),
        0
      )
    );
    expect(normal).toContain("SGL-001");

    const unreleased = renderToStaticMarkup(
      col.renderCell(
        baseTrack({ is_unreleased_recording: true, origin_45_catalog: "SGL-001" }),
        0
      )
    );
    expect(unreleased.replace(/<[^>]*>/g, "")).toBe(EMPTY_CELL_SYMBOL);
    expect(unreleased).not.toContain("SGL-001");

    const missing = renderToStaticMarkup(
      col.renderCell(baseTrack({ is_unreleased_recording: false }), 0)
    );
    expect(missing.replace(/<[^>]*>/g, "")).toBe(EMPTY_CELL_SYMBOL);
  });

  it("renombra Soporte a Formato y la extensión de audio a Extensión", () => {
    expect(byKey.get("release_format")?.label).toBe("Formato");
    expect(byKey.get("format")?.label).toBe("Extensión");
  });

  it("usa el mismo componente EmptyCell (un solo guion) en todas las columnas vacías", () => {
    const emptyTrack = baseTrack({
      filename: "",
      album_artist: "",
      artist: "",
      title: "",
      album: "",
      genre: "",
      composer: "",
      conductor: "",
      catalog_number: "",
      publisher: "",
      comment: "",
      lyrics: "",
      release_format: "",
      physical_side: "",
      vocal_lead: "",
      real_composer: "",
      support_credit: "",
      agent_notes: "",
      format: undefined,
    });
    // Todos los campos vacíos comparten el mismo componente EmptyCell: un solo
    // glifo, tamaño, color y atributo `data-empty-cell` en cualquier columna.
    const expectedMarkup = renderToStaticMarkup(React.createElement(EmptyCell));
    expect(expectedMarkup).toContain(EMPTY_CELL_SYMBOL);
    expect(expectedMarkup).toContain('data-empty-cell="true"');
    const expectedClass =
      "font-mono text-[11px] leading-none text-slate-500 dark:text-slate-400 select-none";

    for (const col of columns) {
      const html = renderToStaticMarkup(col.renderCell(emptyTrack, 0));
      expect(html).toContain('data-empty-cell="true"');
      expect(html).toContain(expectedClass);
      expect(html.replace(/<[^>]*>/g, "")).toBe(EMPTY_CELL_SYMBOL);
    }
  });
});
