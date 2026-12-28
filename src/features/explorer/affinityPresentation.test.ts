import { describe, expect, it } from "vitest";
import type { EntityAffinityResult } from "./entityAffinity";
import { buildAffinityMatches } from "./affinityPresentation";

function result(
  overrides: Partial<EntityAffinityResult> = {}
): EntityAffinityResult {
  return {
    key: "B",
    normalizedKey: "b",
    score: 91,
    trackCount: 12,
    sharedGenres: [],
    sharedPublishers: [],
    sharedArtists: [],
    sharedSingers: [],
    sharedGroups: [],
    sharedAlbums: [],
    targetAverageYear: null,
    candidateAverageYear: null,
    targetAverageBpm: null,
    candidateAverageBpm: null,
    ...overrides,
  };
}

describe("buildAffinityMatches", () => {
  it("resume los rasgos compartidos de dos álbumes", () => {
    const rows = buildAffinityMatches(
      result({
        sharedGenres: ["Cumbia Amazónica", "Cumbia Ritmo"],
        sharedSingers: ["Ángel Alejandro Urbina Celis"],
        sharedGroups: ["Agrupación 2000"],
        sharedPublishers: ["Infopesa"],
        sharedAlbums: ["Otro álbum"],
        targetAverageYear: 1987,
        candidateAverageYear: 1989,
        targetAverageBpm: 106,
        candidateAverageBpm: 104.5,
      }),
      "album"
    );

    expect(rows.map((row) => row.label)).toEqual([
      "Géneros",
      "Cantante",
      "Grupo",
      "Sello",
      "Época",
      "BPM",
    ]);
    expect(rows[0].value).toBe("Cumbia Amazónica · Cumbia Ritmo");
    expect(rows[4].value).toBe("1987 ≈ 1989 (Δ 2 años)");
    expect(rows[5].value).toBe("106.0 ≈ 104.5 (Δ 1.5)");
  });

  it("solo muestra factores con peso para el tipo de entidad", () => {
    const sharedAlbums = ["Álbum X"];
    const albumRows = buildAffinityMatches(
      result({ sharedAlbums }),
      "album"
    );
    expect(albumRows.some((row) => row.label === "Álbumes")).toBe(false);

    const artistRows = buildAffinityMatches(
      result({ sharedAlbums }),
      "artist"
    );
    expect(artistRows.find((row) => row.label === "Álbumes")?.value).toBe(
      "Álbum X"
    );
  });

  it("acorta listas largas y conserva el detalle completo en el title", () => {
    const rows = buildAffinityMatches(
      result({
        sharedGenres: ["A", "B", "C", "D", "E"],
      }),
      "album"
    );
    expect(rows[0].value).toBe("A · B · C · D +1");
    expect(rows[0].title).toBe("A · B · C · D · E");
  });

  it("omite filas vacías y usa singular para un año de diferencia", () => {
    expect(buildAffinityMatches(result(), "album")).toEqual([]);

    const rows = buildAffinityMatches(
      result({ targetAverageYear: 1980, candidateAverageYear: 1981 }),
      "album"
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].value).toBe("1980 ≈ 1981 (Δ 1 año)");
  });
});
