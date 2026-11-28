import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import {
  buildCategoryStats,
  getEntityDimensions,
  getLibraryTotals,
  getStatValues,
} from "./libraryStats";

function track(overrides: Partial<AudioMetadata>): AudioMetadata {
  return {
    path: overrides.path || "C:/musica/tema.mp3",
    filename: "tema.mp3",
    ...overrides,
  } as AudioMetadata;
}

const tracks = [
  track({
    path: "C:/musica/1.mp3",
    genre: "Cumbia; Chicha",
    album_artist: "Carlos; Juan",
    artist: "Los Destellos",
    year: 1980,
    publisher: "Infopesa; Sono Radio",
  }),
  track({
    path: "C:/musica/2.mp3",
    genre: "Cumbia",
    album_artist: "Carlos",
    artist: "Los Mirlos",
    year: 1981,
    publisher: "Infopesa",
  }),
  track({
    path: "C:/musica/3.mp3",
    genre: "Chicha",
    album_artist: "Juan",
    artist: "Los Destellos",
    year: 1980,
    publisher: "Sono Radio",
  }),
];

describe("getStatValues", () => {
  it("separa los valores múltiples por dimensión", () => {
    expect(getStatValues(tracks[0], "genre")).toEqual(["Cumbia", "Chicha"]);
    expect(getStatValues(tracks[0], "singer")).toEqual(["Carlos", "Juan"]);
    expect(getStatValues(tracks[0], "group")).toEqual(["Los Destellos"]);
    expect(getStatValues(tracks[0], "publisher")).toEqual([
      "Infopesa",
      "Sono Radio",
    ]);
    expect(getStatValues(tracks[0], "year")).toEqual(["1980"]);
  });
});

describe("buildCategoryStats", () => {
  const trackStats = {
    "C:/musica/1.mp3": { playCount: 3 },
    "C:/musica/2.mp3": { playCount: 1 },
    "C:/musica/3.mp3": { playCount: 0 },
  };

  it("suma reproducciones a cada valor de género", () => {
    expect(buildCategoryStats(tracks, trackStats, "genre")).toEqual([
      { name: "Cumbia", plays: 4, uniqueTracks: 2 },
      { name: "Chicha", plays: 3, uniqueTracks: 1 },
    ]);
  });

  it("cuenta pistas únicas por categoría", () => {
    expect(buildCategoryStats(tracks, trackStats, "singer")).toEqual([
      { name: "Carlos", plays: 4, uniqueTracks: 2 },
      { name: "Juan", plays: 3, uniqueTracks: 1 },
    ]);
  });

  it("agrupa por año y sello", () => {
    expect(buildCategoryStats(tracks, trackStats, "year")).toEqual([
      { name: "1980", plays: 3, uniqueTracks: 1 },
      { name: "1981", plays: 1, uniqueTracks: 1 },
    ]);
    expect(buildCategoryStats(tracks, trackStats, "publisher")).toEqual([
      { name: "Infopesa", plays: 4, uniqueTracks: 2 },
      { name: "Sono Radio", plays: 3, uniqueTracks: 1 },
    ]);
  });

  it("ignora pistas sin reproducciones", () => {
    expect(buildCategoryStats(tracks, trackStats, "group")).toEqual([
      { name: "Los Destellos", plays: 3, uniqueTracks: 1 },
      { name: "Los Mirlos", plays: 1, uniqueTracks: 1 },
    ]);
  });
});

describe("getEntityDimensions", () => {
  it("oculta la dimensión que representa el filtro actual", () => {
    expect(getEntityDimensions("album_artist")).not.toContain("singer");
    expect(getEntityDimensions("artist")).not.toContain("group");
    expect(getEntityDimensions("genre")).not.toContain("genre");
    expect(getEntityDimensions("year")).not.toContain("year");
    expect(getEntityDimensions("publisher")).not.toContain("publisher");
    expect(getEntityDimensions("album")).toEqual([
      "genre",
      "singer",
      "group",
      "year",
      "publisher",
    ]);
  });
});

describe("getLibraryTotals", () => {
  it("suma reproducciones y pistas únicas con plays", () => {
    expect(
      getLibraryTotals(tracks, {
        "C:/musica/1.mp3": { playCount: 3 },
        "C:/musica/2.mp3": { playCount: 1 },
        "C:/musica/3.mp3": { playCount: 0 },
      })
    ).toEqual({ plays: 4, uniqueTracks: 2 });
  });
});
