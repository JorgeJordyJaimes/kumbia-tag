import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import {
  buildEntityProfiles,
  calculateEntityAffinity,
  getAffinityWeights,
  normalizeAffinityKey,
} from "./entityAffinity";

function track(overrides: Partial<AudioMetadata>): AudioMetadata {
  return {
    path: overrides.path || "C:/musica/tema.mp3",
    filename: "tema.mp3",
    ...overrides,
  } as AudioMetadata;
}

function albumTracks(
  album: string,
  genres: Array<[string, number]>,
  singer: string,
  publisher: string | undefined,
  year: number | undefined,
  bpm: number | undefined
): AudioMetadata[] {
  const tracks: AudioMetadata[] = [];
  let index = 0;
  for (const [genre, count] of genres) {
    for (let i = 0; i < count; i++) {
      tracks.push(
        track({
          path: `C:/musica/${album}/${index++}.mp3`,
          album,
          genre,
          album_artist: singer,
          artist: `Grupo ${album}`,
          publisher,
          year,
          bpm,
        })
      );
    }
  }
  return tracks;
}

const albumA = albumTracks(
  "A",
  [
    ["Cumbia Costeña", 8],
    ["Chicha", 2],
  ],
  "Oscar",
  "Infopesa",
  1980,
  100
);
const albumB = albumTracks(
  "B",
  [
    ["Cumbia Costeña", 7],
    ["Chicha", 3],
  ],
  "Oscar",
  "Infopesa",
  1981,
  101
);
const albumC = albumTracks(
  "C",
  [
    ["Cumbia Costeña", 1],
    ["Chicha", 9],
  ],
  "Otro",
  "Otra",
  1990,
  140
);
const albumD = albumTracks(
  "D",
  [
    ["Cumbia Costeña", 8],
    ["Chicha", 2],
  ],
  "Distinto",
  "Infopesa",
  1980,
  100
);
const allTracks = [...albumA, ...albumB, ...albumC, ...albumD];

describe("normalizeAffinityKey", () => {
  it("ignora mayúsculas, acentos y espacios sobrantes", () => {
    expect(normalizeAffinityKey("  Los Shápis ")).toBe(
      normalizeAffinityKey("los shapis")
    );
  });
});

describe("buildEntityProfiles", () => {
  it("solo crea perfiles del tipo de entidad pedido", () => {
    const albums = buildEntityProfiles(allTracks, "album");
    expect(albums.map((profile) => profile.displayKey).sort()).toEqual([
      "A",
      "B",
      "C",
      "D",
    ]);
    expect(albums.some((profile) => profile.displayKey === "Oscar")).toBe(false);
  });
});

describe("calculateEntityAffinity", () => {
  it("ordena álbumes por distribución de géneros", () => {
    const results = calculateEntityAffinity(
      "album",
      "A",
      allTracks,
      albumA,
      8
    );

    expect(results[0].key).toBe("B");
    expect(results.find((result) => result.key === "C")).toBeDefined();
    expect(results[0].score).toBeGreaterThan(
      results.find((result) => result.key === "C")!.score
    );
  });

  it("suma el cantante compartido por encima de un álbum con géneros iguales", () => {
    const results = calculateEntityAffinity(
      "album",
      "A",
      allTracks,
      albumA,
      8
    );
    const b = results.find((result) => result.key === "B")!;
    const d = results.find((result) => result.key === "D")!;

    expect(b.score).toBeGreaterThan(d.score);
  });

  it("descarta factores ausentes y no produce NaN", () => {
    const sparse = albumTracks(
      "E",
      [["Cumbia Costeña", 8]],
      "Oscar",
      undefined,
      undefined,
      undefined
    );
    const mismatch = albumTracks(
      "F",
      [["Cumbia Costeña", 8]],
      "Oscar",
      "Otra",
      undefined,
      undefined
    );
    const results = calculateEntityAffinity(
      "album",
      "A",
      [...allTracks, ...sparse, ...mismatch],
      albumA,
      8
    );
    const e = results.find((result) => result.key === "E")!;
    const f = results.find((result) => result.key === "F")!;

    expect(Number.isFinite(e.score)).toBe(true);
    expect(e.score).toBeGreaterThan(80);
    expect(e.score).toBeGreaterThan(f.score);
  });

  it("devuelve los géneros compartidos con su texto original", () => {
    const results = calculateEntityAffinity(
      "album",
      "A",
      allTracks,
      albumA,
      8
    );
    const b = results.find((result) => result.key === "B")!;

    expect(b.sharedGenres).toContain("Cumbia Costeña");
  });

  it("respeta el límite y excluye la entidad objetivo", () => {
    const results = calculateEntityAffinity("album", "A", allTracks, albumA, 2);
    expect(results).toHaveLength(2);
    expect(results.some((result) => result.key === "A")).toBe(false);
  });

  it("no compara álbumes con cantantes", () => {
    const results = calculateEntityAffinity("album", "A", allTracks, albumA, 8);
    const keys = results.map((result) => result.key);
    expect(keys).not.toContain("Oscar");
    expect(keys).not.toContain("Distinto");
  });

  it("expone los rasgos compartidos y los promedios para explicar la afinidad", () => {
    const results = calculateEntityAffinity("album", "A", allTracks, albumA, 8);
    const b = results.find((result) => result.key === "B")!;

    expect(b.sharedSingers).toContain("Oscar");
    expect(b.sharedGroups).toEqual([]);
    expect(b.sharedPublishers).toContain("Infopesa");
    expect(b.targetAverageYear).toBe(1980);
    expect(b.candidateAverageYear).toBe(1981);
    expect(b.targetAverageBpm).toBe(100);
    expect(b.candidateAverageBpm).toBe(101);
  });
});

describe("getAffinityWeights", () => {
  it("devuelve los pesos del álbum con etiquetas explicables y suman 100", () => {
    const weights = getAffinityWeights("album");

    expect(weights.map((w) => w.label)).toEqual([
      "Géneros",
      "Cantante",
      "Grupo",
      "Sello",
      "Época",
      "BPM",
    ]);
    expect(weights.reduce((sum, w) => sum + w.weight, 0)).toBe(100);
    expect(weights.find((w) => w.factor === "publishers")?.weight).toBe(10);
    expect(weights.find((w) => w.factor === "era")?.weight).toBe(15);
    expect(weights.every((w) => w.detail.length > 0)).toBe(true);
  });
});
