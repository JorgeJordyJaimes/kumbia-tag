import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../types";
import {
  buildLibraryMetadataStats,
  getPrimaryGenre,
  isLyricsExcludedGenre,
  normalizeReleaseFormat,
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
    expect(stats.lyricsTotal).toBe(3);
    expect(stats.excludedLyricsTracks).toBe(0);
    expect(stats.withCover).toBe(2);
    expect(stats.withoutCover).toBe(1);
  });

  it("clasifica cada pista por su género principal y ordena por menor porcentaje de letras", () => {
    const stats = buildLibraryMetadataStats([
      // Cumbia: 1 de 4 con letra (25 %)
      track({ genre: "Cumbia", has_lyrics: true }),
      track({ genre: "Cumbia" }),
      track({ genre: "Cumbia" }),
      track({ genre: "Cumbia" }),
      // Norteña: 1 de 3 con letra (33 %) y Chicha: 2 de 2 (100 %, se excluye)
      track({ genre: "Norteña" }),
      track({ genre: "Norteña" }),
      track({ genre: "Chicha", has_lyrics: true }),
      track({ genre: "Chicha", has_lyrics: true }),
      // Multivalor: cuenta solo en el género principal (Norteña), sin duplicar la pista
      track({ genre: "Norteña; Cumbia", has_lyrics: true }),
    ]);

    expect(stats.genreLyricsStats.map((g) => ({
      genre: g.genre,
      total: g.total,
      withLyrics: g.withLyrics,
      withoutLyrics: g.withoutLyrics,
      lyricsPercent: g.lyricsPercent,
    }))).toEqual([
      { genre: "Chicha", total: 2, withLyrics: 2, withoutLyrics: 0, lyricsPercent: 100 },
      { genre: "Cumbia", total: 4, withLyrics: 1, withoutLyrics: 3, lyricsPercent: 25 },
      { genre: "Norteña", total: 3, withLyrics: 1, withoutLyrics: 2, lyricsPercent: 33 },
    ]);
    expect(stats.genresWithLeastLyrics.map((g) => g.genre)).toEqual([
      "Cumbia",
      "Norteña",
    ]);
    expect(stats.genresWithLeastLyrics[0]).toMatchObject({
      total: 4,
      withLyrics: 1,
      withoutLyrics: 3,
      lyricsPercent: 25,
    });
    expect(stats.genresWithLeastLyrics[1]).toMatchObject({
      total: 3,
      withLyrics: 1,
      withoutLyrics: 2,
      lyricsPercent: 33,
    });
    // La suma de totales por género coincide con las pistas evaluadas (sin duplicar)
    expect(stats.genreLyricsStats.reduce((sum, g) => sum + g.total, 0)).toBe(9);
  });

  it("excluye por completo los géneros sin letra de las estadísticas de letras", () => {
    const tracks = [
      track({ genre: "Balada", has_lyrics: true }),
      track({ genre: "rock" }), // minúsculas: se normaliza
      track({ genre: "Baión", has_lyrics: true }), // con tilde: se normaliza
      track({ genre: "Instrumental" }),
      track({ genre: "Bolero", has_lyrics: true }),
      track({ genre: "Pandilla" }),
      track({ genre: "Cumbia", has_lyrics: true }),
      track({ genre: "Cumbia" }),
      track({ genre: "Chicha; Cumbia", has_lyrics: true }),
      track({ genre: "Instrumental; Cumbia" }), // género principal excluido
    ];
    const stats = buildLibraryMetadataStats(tracks);

    expect(stats.total).toBe(10);
    expect(stats.allWithLyrics).toBe(5);
    expect(stats.allWithoutLyrics).toBe(5);
    expect(stats.lyricsTotal).toBe(3);
    expect(stats.withLyrics).toBe(2);
    expect(stats.withoutLyrics).toBe(1);
    expect(stats.excludedLyricsTracks).toBe(7);
    expect(stats.genreLyricsStats).toEqual([
      {
        genre: "Chicha",
        total: 1,
        withLyrics: 1,
        withoutLyrics: 0,
        lyricsPercent: 100,
      },
      {
        genre: "Cumbia",
        total: 2,
        withLyrics: 1,
        withoutLyrics: 1,
        lyricsPercent: 50,
      },
    ]);
    expect(stats.genresWithLeastLyrics.map((g) => g.genre)).toEqual(["Cumbia"]);
    for (const excluded of ["Balada", "Baion", "Pandilla", "Rock", "Bolero", "Instrumental"]) {
      expect(isLyricsExcludedGenre(excluded)).toBe(true);
    }
    expect(isLyricsExcludedGenre("Cumbia")).toBe(false);
    expect(getPrimaryGenre(track({ genre: "Chicha; Cumbia" }))).toBe("Chicha");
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
    expect(stats.groupCoverStats.find((g) => g.group === "Grupo C")).toMatchObject({
      total: 1,
      withCover: 1,
      withoutCover: 0,
      coverPercent: 100,
    });
  });

  it("agrupa álbumes sin duplicar pistas y desglosa formatos solo con metadato explícito", () => {
    const tracks: AudioMetadata[] = [
      // Álbum LP completo (2 pistas, 2 con portada -> 1 álbum)
      track({
        path: "C:/Musica/Grupo Uno/1980 - Obra Azul/01.mp3",
        album: "Obra Azul",
        artist: "Grupo Uno",
        release_format: "LP",
        has_cover: true,
      }),
      track({
        path: "C:/Musica/Grupo Uno/1980 - Obra Azul/02.mp3",
        album: "Obra Azul",
        artist: "Grupo Uno",
        release_format: "LP",
        has_cover: true,
      }),
      // Álbum LP parcialmente cubierto (una pista sin portada)
      track({
        path: "C:/Musica/Grupo Uno/1981 - Obra Roja/01.mp3",
        album: "Obra Roja",
        artist: "Grupo Uno",
        release_format: "LP",
        has_cover: true,
      }),
      track({
        path: "C:/Musica/Grupo Uno/1981 - Obra Roja/02.mp3",
        album: "Obra Roja",
        artist: "Grupo Uno",
        has_cover: false,
      }),
      // El nombre menciona LP, pero no hay release_format: fuera del desglose por formato
      track({
        path: "C:/Musica/Grupo Uno/1982 - Obra LP Sin Metadato/01.mp3",
        album: "Obra LP Sin Metadato",
        artist: "Grupo Uno",
        has_cover: false,
      }),
      // Single 45 completo
      track({
        path: "C:/Musica/Grupo Dos/Single/01 A1.mp3",
        album: "Sencillo 45",
        artist: "Grupo Dos",
        release_format: "45",
        has_cover: true,
      }),
      track({
        path: "C:/Musica/Grupo Dos/Single/01 B1.mp3",
        album: "Sencillo 45",
        artist: "Grupo Dos",
        release_format: "45",
        has_cover: true,
      }),
      // Formatos contradictorios: no se infiere ni se incluye en el desglose
      track({
        path: "C:/Musica/Grupo Dos/Conflicto/01.mp3",
        album: "Sencillo conflictivo",
        artist: "Grupo Dos",
        release_format: "45",
        has_cover: true,
      }),
      track({
        path: "C:/Musica/Grupo Dos/Conflicto/02.mp3",
        album: "Sencillo conflictivo",
        artist: "Grupo Dos",
        release_format: "LP",
        has_cover: true,
      }),
      // Otros formatos con alias normalizados
      track({
        path: "C:/Musica/Grupo Tres/Mini/01.mp3",
        album: "Mini Especial",
        artist: "Grupo Tres",
        release_format: "MINI LP",
        has_cover: false,
      }),
      track({
        path: "C:/Musica/Grupo Tres/EP/01.mp3",
        album: "Grabado EP",
        artist: "Grupo Tres",
        release_format: "EP",
        has_cover: true,
      }),
      track({
        path: "C:/Musica/Grupo Tres/Casete/01.mp3",
        album: "Casete Viejo",
        artist: "Grupo Tres",
        release_format: "CASSETE",
        has_cover: true,
      }),
      track({
        path: "C:/Musica/Grupo Tres/CD/01.mp3",
        album: "Disco Compacto",
        artist: "Grupo Tres",
        release_format: "CD",
        has_cover: false,
      }),
    ];

    const stats = buildLibraryMetadataStats(tracks);
    const albumByTitle = (title: string) =>
      stats.albumCoverStats.find((a) => a.album === title);

    // Cada álbum se cuenta una sola vez; las pistas se agregan en su interior
    expect(stats.albumCoverStats).toHaveLength(9);
    expect(albumByTitle("Obra Azul")).toMatchObject({
      album: "Obra Azul",
      group: "Grupo Uno",
      total: 2,
      withCover: 2,
      withoutCover: 0,
      coverPercent: 100,
      format: "LP",
    });
    expect(albumByTitle("Obra Roja")).toMatchObject({
      total: 2,
      withCover: 1,
      withoutCover: 1,
      coverPercent: 50,
      format: "LP",
    });
    expect(albumByTitle("Obra LP Sin Metadato")?.format).toBeUndefined();
    expect(albumByTitle("Sencillo conflictivo")?.format).toBeUndefined();

    // LP: 1 completo + 1 pendiente (sin contar el álbum sin metadato ni el conflictivo)
    expect(stats.formatCoverage).toEqual([
      { format: "LP", completed: 1, pending: 1, total: 2, completionPercent: 50 },
      { format: "45", completed: 1, pending: 0, total: 1, completionPercent: 100 },
      { format: "EP", completed: 1, pending: 0, total: 1, completionPercent: 100 },
      { format: "Mini LP", completed: 0, pending: 1, total: 1, completionPercent: 0 },
      { format: "Cassette", completed: 1, pending: 0, total: 1, completionPercent: 100 },
      { format: "CD", completed: 0, pending: 1, total: 1, completionPercent: 0 },
    ]);

    const grupoUno = stats.groupCoverStats.find((g) => g.group === "Grupo Uno");
    expect(grupoUno).toMatchObject({
      total: 5,
      withCover: 3,
      withoutCover: 2,
      coverPercent: 60,
    });
  });

  it("une lados A/B de un mismo single 45 por su prefijo numérico", () => {
    const tracks = [
      track({
        path: "C:/Musica/Grupo Dos/45s/01 - A1.mp3",
        album: "01 A1",
        artist: "Grupo Dos",
        release_format: "45",
        has_cover: true,
      }),
      track({
        path: "C:/Musica/Grupo Dos/45s/01 - B1.mp3",
        album: "01 B1",
        artist: "Grupo Dos",
        release_format: "45",
        has_cover: true,
      }),
    ];
    const stats = buildLibraryMetadataStats(tracks);

    expect(stats.albumCoverStats).toHaveLength(1);
    expect(stats.albumCoverStats[0]).toMatchObject({
      album: "01",
      total: 2,
      withCover: 2,
      withoutCover: 0,
      coverPercent: 100,
      format: "45",
    });
    expect(stats.formatCoverage).toEqual([
      { format: "45", completed: 1, pending: 0, total: 1, completionPercent: 100 },
    ]);
  });

  it("normaliza solo formatos explícitos conocidos y deja null si faltan", () => {
    expect(normalizeReleaseFormat("lp")).toBe("LP");
    expect(normalizeReleaseFormat("45")).toBe("45");
    expect(normalizeReleaseFormat("SINGLE")).toBe("45");
    expect(normalizeReleaseFormat("Mini LP")).toBe("Mini LP");
    expect(normalizeReleaseFormat("minilp")).toBe("Mini LP");
    expect(normalizeReleaseFormat("CASSETE")).toBe("Cassette");
    expect(normalizeReleaseFormat("cd")).toBe("CD");
    expect(normalizeReleaseFormat("EP")).toBe("EP");
    expect(normalizeReleaseFormat("   ")).toBeNull();
    expect(normalizeReleaseFormat(undefined)).toBeNull();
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
    expect(buildLibraryMetadataStats([track({})], 5).genreLyricsStats[0].genre).toBe(
      NO_GENRE_LABEL
    );
  });

  it("devuelve listas vacías cuando todo está completo o no hay pistas", () => {
    const complete = buildLibraryMetadataStats([
      track({ genre: "Cumbia", artist: "Grupo A", has_lyrics: true, has_cover: true }),
    ]);

    expect(complete.genresWithLeastLyrics).toEqual([]);
    expect(complete.groupsWithMostMissingCover).toEqual([]);
    expect(complete.formatCoverage).toEqual([]);
    expect(complete.genreLyricsStats).toEqual([
      { genre: "Cumbia", total: 1, withLyrics: 1, withoutLyrics: 0, lyricsPercent: 100 },
    ]);
    expect(complete.albumCoverStats).toHaveLength(1);
    expect(complete.albumCoverStats[0]).toMatchObject({
      total: 1,
      withCover: 1,
      withoutCover: 0,
      coverPercent: 100,
    });

    const empty = buildLibraryMetadataStats([]);
    expect(empty).toMatchObject({
      total: 0,
      withLyrics: 0,
      lyricsTotal: 0,
      excludedLyricsTracks: 0,
      allWithLyrics: 0,
      allWithoutLyrics: 0,
      withCover: 0,
      genresWithLeastLyrics: [],
      genreLyricsStats: [],
      groupsWithMostMissingCover: [],
      groupCoverStats: [],
      albumCoverStats: [],
      formatCoverage: [],
    });
  });
});
