import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../types";
import {
  buildLibraryMetadataStats,
  NO_GENRE_LABEL,
  NO_GROUP_LABEL,
} from "./libraryMetadataStats";

function track(overrides: Partial<AudioMetadata> = {}): AudioMetadata {
  return {
    path: "C:/musica/tema.mp3",
    filename: "tema.mp3",
    format: "MP3",
    has_cover: false,
    ...overrides,
  };
}

describe("buildLibraryMetadataStats", () => {
  it("cuenta pistas con letra y con imagen usando flags o contenido inline", () => {
    const stats = buildLibraryMetadataStats([
      track({ has_lyrics: true, has_cover: true }),
      track({ lyrics: "La la la", cover_base64: "abc" }),
      track({ lyrics: "   " }),
    ]);

    expect(stats.total).toBe(3);
    expect(stats.withLyrics).toBe(2);
    expect(stats.withoutLyrics).toBe(1);
    expect(stats.withCover).toBe(2);
    expect(stats.withoutCover).toBe(1);
  });

  it("ordena los géneros por menor porcentaje de letras y cuenta multivalor", () => {
    const stats = buildLibraryMetadataStats([
      // Cumbia: 1 de 4 con letra (25 %)
      track({ genre: "Cumbia", has_lyrics: true }),
      track({ genre: "Cumbia" }),
      track({ genre: "Cumbia" }),
      track({ genre: "Cumbia" }),
      // Norteña: 0 de 2 (0 %) y Chicha: 2 de 2 (100 %, se excluye)
      track({ genre: "Norteña" }),
      track({ genre: "Norteña" }),
      track({ genre: "Chicha", has_lyrics: true }),
      track({ genre: "Chicha", has_lyrics: true }),
      // Multivalor: suma a Norteña (1/3) y a Cumbia (2/5)
      track({ genre: "Norteña; Cumbia", has_lyrics: true }),
    ]);

    expect(stats.genresWithLeastLyrics.map((g) => g.genre)).toEqual([
      "Norteña",
      "Cumbia",
    ]);
    expect(stats.genresWithLeastLyrics[0]).toMatchObject({
      total: 3,
      withLyrics: 1,
      withoutLyrics: 2,
      lyricsPercent: 33,
    });
    expect(stats.genresWithLeastLyrics[1]).toMatchObject({
      total: 5,
      withLyrics: 2,
      withoutLyrics: 3,
      lyricsPercent: 40,
    });
  });

  it("ordena los grupos por cantidad de pistas sin imagen y usa Sin grupo", () => {
    const stats = buildLibraryMetadataStats([
      track({ artist: "Grupo A", has_cover: true }),
      track({ artist: "Grupo A", has_cover: true }),
      track({ artist: "Grupo A" }), // 1 sin imagen
      track({ artist: "Grupo B" }), // 2 sin imagen
      track({ artist: "Grupo B" }),
      track({ artist: "Grupo C", has_cover: true }), // completo: se excluye
      track({}),
      track({}), // Sin grupo: 2 sin imagen
    ]);

    expect(stats.groupsWithMostMissingCover.map((g) => g.group)).toEqual([
      "Grupo B",
      NO_GROUP_LABEL,
      "Grupo A",
    ]);
    expect(stats.groupsWithMostMissingCover[0]).toMatchObject({
      total: 2,
      withCover: 0,
      withoutCover: 2,
      coverPercent: 0,
    });
    expect(stats.groupsWithMostMissingCover[1]).toMatchObject({
      total: 2,
      withCover: 0,
      withoutCover: 2,
      coverPercent: 0,
    });
    expect(stats.groupsWithMostMissingCover[2]).toMatchObject({
      total: 3,
      withCover: 2,
      withoutCover: 1,
      coverPercent: 67,
    });
  });

  it("usa Sin género cuando falta el género y respeta el límite de la lista", () => {
    const stats = buildLibraryMetadataStats(
      [
        track({ genre: "A" }),
        track({ genre: "B" }),
        track({ genre: "C" }),
        track({}),
      ],
      2
    );

    expect(stats.genresWithLeastLyrics).toHaveLength(2);
    expect(stats.genresWithLeastLyrics.map((g) => g.genre)).toEqual([
      "A",
      "B",
    ]);
    expect(
      buildLibraryMetadataStats([track({})], 5).genresWithLeastLyrics[0].genre
    ).toBe(NO_GENRE_LABEL);
  });

  it("devuelve listas vacías cuando todo está completo o no hay pistas", () => {
    const complete = buildLibraryMetadataStats([
      track({ genre: "Cumbia", artist: "Grupo A", has_lyrics: true, has_cover: true }),
    ]);

    expect(complete.genresWithLeastLyrics).toEqual([]);
    expect(complete.groupsWithMostMissingCover).toEqual([]);

    const empty = buildLibraryMetadataStats([]);
    expect(empty).toMatchObject({
      total: 0,
      withLyrics: 0,
      withCover: 0,
      genresWithLeastLyrics: [],
      groupsWithMostMissingCover: [],
    });
  });
});
