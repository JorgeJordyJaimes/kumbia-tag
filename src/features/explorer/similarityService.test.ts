import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import { calculateSimilarArtists } from "./similarityService";

function track(overrides: Partial<AudioMetadata>): AudioMetadata {
  return {
    path: overrides.path || "C:/musica/tema.mp3",
    filename: "tema.mp3",
    ...overrides,
  } as AudioMetadata;
}

describe("calculateSimilarArtists con metadatos multivalor", () => {
  const tracks = [
    track({
      path: "C:/musica/1.mp3",
      album_artist: "A; B",
      artist: "Grupo 1",
      genre: "Cumbia; Chicha",
      publisher: "Infopesa; Sono Radio",
      year: 1980,
      bpm: 100,
    }),
    track({
      path: "C:/musica/2.mp3",
      album_artist: "C",
      artist: "Grupo 2",
      genre: "Cumbia",
      publisher: "Infopesa",
      year: 1981,
      bpm: 101,
    }),
  ];

  it("crea un perfil por cada cantante separado por punto y coma", () => {
    const result = calculateSimilarArtists(
      "A",
      tracks,
      5,
      "album_artist"
    );
    const names = result.map((item) => item.artistName);

    expect(names).toContain("B");
    expect(names).toContain("C");
    expect(result.find((item) => item.artistName === "B")?.trackCount).toBe(1);
  });

  it("comparte géneros y sellos separados, no el texto compuesto", () => {
    const result = calculateSimilarArtists(
      "A",
      tracks,
      5,
      "album_artist"
    );
    const b = result.find((item) => item.artistName === "B");

    expect(b?.sharedGenres).toContain("cumbia");
    expect(b?.sharedPublishers).toContain("infopesa");
    expect(b?.sharedGenres).not.toContain("cumbia; chicha");
  });
});
