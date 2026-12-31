import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import {
  buildDiscrepancyClusterId,
  findDiscrepancies,
} from "./discrepancyService";

function makeTrack(overrides: Partial<AudioMetadata>): AudioMetadata {
  return {
    path: "C:/musica/a.mp3",
    filename: "a.mp3",
    format: "MP3",
    has_cover: false,
    ...overrides,
  };
}

describe("buildDiscrepancyClusterId", () => {
  it("es estable sin importar el orden ni los duplicados de variantes", () => {
    const a = buildDiscrepancyClusterId("genre", ["Estilo G", "Estilo A"]);
    const b = buildDiscrepancyClusterId("genre", ["Estilo A", "Estilo G", "Estilo A"]);

    expect(a).toBe(b);
    expect(a).not.toBe(buildDiscrepancyClusterId("artist", ["Estilo G", "Estilo A"]));
  });
});

describe("findDiscrepancies", () => {
  it("agrupa variantes tipográficas con un id estable ante reordenamientos", () => {
    const tracks = [
      makeTrack({ path: "C:/g1.mp3", genre: "Estilo A" }),
      makeTrack({ path: "C:/g2.mp3", genre: "Estilo A" }),
      makeTrack({ path: "C:/g3.mp3", genre: "Estilo G" }),
    ];

    const clusters = findDiscrepancies(tracks, "genre");
    expect(clusters).toHaveLength(1);
    expect(clusters[0].id).toBe(
      buildDiscrepancyClusterId("genre", ["Estilo A", "Estilo G"])
    );
    expect(clusters[0].suggestedCanonical).toBe("Estilo A");
    expect(clusters[0].variants.map((v) => [v.value, v.count])).toEqual([
      ["Estilo A", 2],
      ["Estilo G", 1],
    ]);
    expect(clusters[0].reasons.join(" ")).toContain("Posible error tipográfico");

    const reordered = findDiscrepancies([...tracks].reverse(), "genre");
    expect(reordered.map((c) => c.id)).toEqual(clusters.map((c) => c.id));

    // Otra columna no debe producir el mismo grupo
    expect(findDiscrepancies(tracks, "artist")).toEqual([]);
  });
});
