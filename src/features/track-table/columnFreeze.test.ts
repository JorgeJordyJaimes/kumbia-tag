import { describe, expect, it } from "vitest";
import {
  computePinnedOffsets,
  getLastPinnedColumnKey,
  parsePinnedColumnKeys,
} from "./columnFreeze";

const activeColumns = [
  { key: "filename", defaultWidth: 220 },
  { key: "album_artist", defaultWidth: 150 },
  { key: "title", defaultWidth: 200 },
  { key: "comment", defaultWidth: 180 },
];

describe("fijación opcional de columnas", () => {
  it("no fija ninguna columna mientras la función está desactivada", () => {
    const pinned = new Set(["filename", "title"]);
    expect(computePinnedOffsets(activeColumns, {}, pinned, false).size).toBe(0);
    expect(getLastPinnedColumnKey(activeColumns, pinned, false)).toBeNull();
  });

  it("agrupa las columnas fijadas a la izquierda en el orden activo", () => {
    const offsets = computePinnedOffsets(
      activeColumns,
      {},
      new Set(["filename", "title"]),
      true
    );

    expect(Array.from(offsets.entries())).toEqual([
      ["filename", 0],
      ["title", 220],
    ]);
  });

  it("admite varias columnas aunque no sean contiguas", () => {
    const offsets = computePinnedOffsets(
      activeColumns,
      {},
      new Set(["album_artist", "comment"]),
      true
    );

    expect(Array.from(offsets.entries())).toEqual([
      ["album_artist", 0],
      ["comment", 150],
    ]);
  });

  it("respeta los anchos personalizados al acumular desplazamientos", () => {
    const offsets = computePinnedOffsets(
      activeColumns,
      { filename: 300, album_artist: 100 },
      new Set(["filename", "album_artist", "title"]),
      true
    );

    expect(Array.from(offsets.entries())).toEqual([
      ["filename", 0],
      ["album_artist", 300],
      ["title", 400],
    ]);
  });

  it("identifica la última columna fijada visible para el separador", () => {
    const pinned = new Set(["filename", "title", "comment"]);
    expect(getLastPinnedColumnKey(activeColumns, pinned, true)).toBe("comment");
    expect(getLastPinnedColumnKey(activeColumns, new Set(), true)).toBeNull();
  });

  it("descarta claves desconocidas o datos corruptos al restaurar la preferencia", () => {
    const valid = new Set(["filename", "title"]);
    expect(parsePinnedColumnKeys('["filename","title"]', valid)).toEqual(
      new Set(["filename", "title"])
    );
    expect(parsePinnedColumnKeys('["filename","unknown",42]', valid)).toEqual(
      new Set(["filename"])
    );
    expect(parsePinnedColumnKeys("no-es-json", valid).size).toBe(0);
    expect(parsePinnedColumnKeys('{"filename":true}', valid).size).toBe(0);
    expect(parsePinnedColumnKeys(null, valid).size).toBe(0);
  });
});
