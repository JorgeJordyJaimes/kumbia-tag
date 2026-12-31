import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import {
  FACET_ALL,
  buildFacetCounts,
  decadeOf,
  formatYearRangeLabel,
  getYearBounds,
  isUsableYear,
  matchesFacetFilters,
  matchesYearRange,
  ratingFilterValues,
  withActiveFacet,
} from "./facets";

function track(overrides: Partial<AudioMetadata>): AudioMetadata {
  return {
    path: overrides.path || "C:/musica/tema.mp3",
    filename: "tema.mp3",
    title: "Tema",
    artist: "Grupo",
    album_artist: "Cantante",
    album: "Álbum",
    ...overrides,
  } as AudioMetadata;
}

const filters = {
  genre: FACET_ALL,
  decade: FACET_ALL,
  publisher: FACET_ALL,
  rating: FACET_ALL,
};

describe("facets", () => {
  it("deriva la década canónica y descarta años inválidos", () => {
    expect(decadeOf(1973)).toBe("1970s");
    expect(decadeOf(2000)).toBe("2000s");
    expect(decadeOf(1900)).toBe("1900s");
    expect(decadeOf(undefined)).toBeNull();
    expect(decadeOf(0)).toBeNull();
    expect(decadeOf(1899)).toBeNull();
  });

  it("combina género, década y sello", () => {
    const cumbia70 = track({ genre: "Cumbia", year: 1974, publisher: "Infopesa" });
    const cumbia80 = track({ genre: "Cumbia", year: 1982, publisher: "Infopesa" });
    const chicha70 = track({ genre: "Chicha", year: 1978, publisher: "Infopesa" });

    expect(matchesFacetFilters(cumbia70, filters)).toBe(true);
    expect(
      matchesFacetFilters(cumbia70, { genre: "Cumbia", decade: "1970s", publisher: FACET_ALL, rating: FACET_ALL })
    ).toBe(true);
    expect(
      matchesFacetFilters(cumbia80, { genre: "Cumbia", decade: "1970s", publisher: FACET_ALL, rating: FACET_ALL })
    ).toBe(false);
    expect(
      matchesFacetFilters(chicha70, { genre: "Cumbia", decade: FACET_ALL, publisher: FACET_ALL, rating: FACET_ALL })
    ).toBe(false);
  });

  it("omite la faceta que se está calculando", () => {
    const cumbia70 = track({ genre: "Cumbia", year: 1974, publisher: "Infopesa" });
    const other = track({ genre: "Chicha", year: 1982, publisher: "Otro" });
    const active = { genre: "Cumbia", decade: "1970s", publisher: "Infopesa", rating: FACET_ALL };

    expect(matchesFacetFilters(cumbia70, active, "genre")).toBe(true);
    expect(matchesFacetFilters(other, active, "genre")).toBe(false);
    expect(matchesFacetFilters(other, active, "decade")).toBe(false);
  });

  it("cuenta cada faceta sobre las otras dos", () => {
    const tracks = [
      track({ genre: "Cumbia", year: 1974, publisher: "Infopesa" }),
      track({ genre: "Cumbia", year: 1978, publisher: "Infopesa" }),
      track({ genre: "Chicha", year: 1982, publisher: "Otro" }),
      track({ genre: "Cumbia", year: 1982, publisher: "Otro" }),
    ];

    expect(buildFacetCounts(tracks, filters, "decade")).toEqual([
      { name: "1970s", count: 2 },
      { name: "1980s", count: 2 },
    ]);
    expect(buildFacetCounts(tracks, filters, "genre")).toEqual([
      { name: "Cumbia", count: 3 },
      { name: "Chicha", count: 1 },
    ]);
    expect(
      buildFacetCounts(tracks, { ...filters, decade: "1970s" }, "publisher")
    ).toEqual([{ name: "Infopesa", count: 2 }]);
  });

  it("ignora pistas sin el dato de la faceta", () => {
    const tracks = [
      track({ genre: "Cumbia", year: 1974 }),
      track({ genre: "", year: undefined, publisher: "" }),
    ];
    expect(buildFacetCounts(tracks, filters, "decade")).toEqual([
      { name: "1970s", count: 1 },
    ]);
    expect(buildFacetCounts(tracks, filters, "publisher")).toEqual([]);
  });

  it("separa valores múltiples por punto y coma en género y sello", () => {
    const tracks = [
      track({
        genre: "Cumbia; Chicha",
        year: 1974,
        publisher: "Infopesa; Sono Radio",
      }),
      track({ genre: "Cumbia", year: 1974, publisher: "Infopesa" }),
    ];

    expect(buildFacetCounts(tracks, filters, "genre")).toEqual([
      { name: "Cumbia", count: 2 },
      { name: "Chicha", count: 1 },
    ]);
    expect(buildFacetCounts(tracks, filters, "publisher")).toEqual([
      { name: "Infopesa", count: 2 },
      { name: "Sono Radio", count: 1 },
    ]);

    const multi = tracks[0];
    expect(
      matchesFacetFilters(multi, {
        genre: "Chicha",
        decade: FACET_ALL,
        publisher: FACET_ALL,
        rating: FACET_ALL,
      })
    ).toBe(true);
    expect(
      matchesFacetFilters(multi, {
        genre: "Chicha",
        decade: FACET_ALL,
        publisher: "Sono Radio",
        rating: FACET_ALL,
      })
    ).toBe(true);
  });

  it("filtra por estrellas, medias estrellas, favoritas (4★+) y sin clasificación", () => {
    expect(ratingFilterValues(5)).toEqual(["5", "favorites"]);
    expect(ratingFilterValues(4.5)).toEqual(["4.5", "favorites"]);
    expect(ratingFilterValues(4)).toEqual(["4", "favorites"]);
    expect(ratingFilterValues(3.5)).toEqual(["3.5"]);
    expect(ratingFilterValues(3)).toEqual(["3"]);
    expect(ratingFilterValues(2.5)).toEqual(["2.5"]);
    expect(ratingFilterValues(1.5)).toEqual(["1.5"]);
    expect(ratingFilterValues(0.5)).toEqual(["0.5"]);
    expect(ratingFilterValues(undefined)).toEqual(["unrated"]);
    expect(ratingFilterValues(0)).toEqual(["unrated"]);

    const tracks = [
      track({ path: "C:/5.mp3", rating: 5, genre: "Cumbia" }),
      track({ path: "C:/4.5.mp3", rating: 4.5, genre: "Cumbia" }),
      track({ path: "C:/4.mp3", rating: 4, genre: "Cumbia" }),
      track({ path: "C:/3.mp3", rating: 3, genre: "Chicha" }),
      track({ path: "C:/0.5.mp3", rating: 0.5, genre: "Chicha" }),
      track({ path: "C:/0.mp3", genre: "Chicha" }),
    ];
    expect(
      tracks.filter((t) =>
        matchesFacetFilters(t, { ...filters, rating: "favorites" })
      )
    ).toHaveLength(3);
    expect(
      tracks.filter((t) =>
        matchesFacetFilters(t, { ...filters, rating: "4.5" })
      )
    ).toHaveLength(1);
    expect(
      tracks.filter((t) =>
        matchesFacetFilters(t, { ...filters, rating: "0.5" })
      )
    ).toHaveLength(1);
    expect(
      tracks.filter((t) =>
        matchesFacetFilters(t, { ...filters, rating: "3" })
      )
    ).toHaveLength(1);
    expect(
      tracks.filter((t) =>
        matchesFacetFilters(t, { ...filters, rating: "unrated" })
      )
    ).toHaveLength(1);
    expect(
      buildFacetCounts(tracks, { ...filters, rating: FACET_ALL }, "rating")
    ).toEqual([
      { name: "favorites", count: 3 },
      { name: "0.5", count: 1 },
      { name: "3", count: 1 },
      { name: "4", count: 1 },
      { name: "4.5", count: 1 },
      { name: "5", count: 1 },
      { name: "unrated", count: 1 },
    ]);
  });

  it("conserva la opción activa aunque quede en cero", () => {
    expect(withActiveFacet([{ name: "1970s", count: 2 }], "1980s")).toEqual([
      { name: "1980s", count: 0 },
      { name: "1970s", count: 2 },
    ]);
    expect(withActiveFacet([{ name: "1970s", count: 2 }], FACET_ALL)).toEqual([
      { name: "1970s", count: 2 },
    ]);
  });

  it("filtra por año exacto, intervalo, límites abiertos y excluye pistas sin año cuando hay filtro", () => {
    const y1968 = track({ year: 1968 });
    const y1972 = track({ year: 1972 });
    const y1974 = track({ year: 1974 });
    const y1975 = track({ year: 1975 });
    const noYear = track({ year: undefined });
    const all = [y1968, y1972, y1974, y1975, noYear];

    expect(isUsableYear(1972)).toBe(true);
    expect(isUsableYear(0)).toBe(false);
    expect(isUsableYear(Number.NaN)).toBe(false);
    expect(isUsableYear(999)).toBe(false);
    expect(isUsableYear(undefined)).toBe(false);

    expect(getYearBounds(all)).toEqual({ min: 1968, max: 1975 });
    expect(getYearBounds([noYear])).toBeNull();

    // Sin filtro: todas, incluidas las pistas sin año.
    expect(all.filter((t) => matchesFacetFilters(t, filters))).toHaveLength(5);
    expect(matchesYearRange(undefined, null, null)).toBe(true);

    // Intervalo 1968–1974
    const inRange = { ...filters, yearMin: 1968, yearMax: 1974 };
    expect(all.filter((t) => matchesFacetFilters(t, inRange))).toEqual([
      y1968,
      y1972,
      y1974,
    ]);
    expect(matchesFacetFilters(noYear, inRange)).toBe(false);

    // Año concreto 1972
    const exact = { ...filters, yearMin: 1972, yearMax: 1972 };
    expect(all.filter((t) => matchesFacetFilters(t, exact))).toEqual([y1972]);

    // Límites abiertos
    expect(
      all.filter((t) => matchesFacetFilters(t, { ...filters, yearMin: 1974 }))
    ).toEqual([y1974, y1975]);
    expect(
      all.filter((t) =>
        matchesFacetFilters(t, {
          genre: FACET_ALL,
          decade: FACET_ALL,
          publisher: FACET_ALL,
          rating: FACET_ALL,
          yearMax: 1972,
        })
      )
    ).toEqual([y1968, y1972]);

    expect(formatYearRangeLabel(1972, 1972)).toBe("Año 1972");
    expect(formatYearRangeLabel(1968, 1974)).toBe("1968–1974");
    expect(formatYearRangeLabel(null, null, { min: 1968, max: 2024 })).toBe(
      "Todos los años (1968–2024)"
    );
    expect(formatYearRangeLabel(null, 1974, { min: 1968, max: 2024 })).toBe(
      "1968–1974"
    );
    expect(formatYearRangeLabel(1980, null, { min: 1968, max: 2024 })).toBe(
      "1980–2024"
    );
  });

  it("combina año con grupo y álbum y calcula opciones dinámicas según el universo activo", () => {
    const tracks = [
      track({
        path: "C:/a.mp3",
        artist: "Grupo A",
        album: "Álbum X",
        genre: "Cumbia",
        year: 1972,
      }),
      track({
        path: "C:/b.mp3",
        artist: "Grupo A",
        album: "Álbum Y",
        genre: "Chicha",
        year: 1980,
      }),
      track({
        path: "C:/c.mp3",
        artist: "Grupo B",
        album: "Álbum Z",
        genre: "Cumbia",
        year: 1972,
      }),
      track({
        path: "C:/d.mp3",
        artist: "Grupo A; Grupo C",
        album: "Álbum X",
        genre: "Chicha",
        year: 1972,
      }),
    ];

    const only1972 = { ...filters, yearMin: 1972, yearMax: 1972 };
    expect(buildFacetCounts(tracks, only1972, "group")).toEqual([
      { name: "Grupo A", count: 2 },
      { name: "Grupo B", count: 1 },
      { name: "Grupo C", count: 1 },
    ]);
    expect(buildFacetCounts(tracks, only1972, "album")).toEqual([
      { name: "Álbum X", count: 2 },
      { name: "Álbum Z", count: 1 },
    ]);
    expect(buildFacetCounts(tracks, only1972, "genre")).toEqual([
      { name: "Cumbia", count: 2 },
      { name: "Chicha", count: 1 },
    ]);

    // Al elegir Grupo A, los álbumes/géneros posteriores solo muestran lo suyo
    const only1972GroupA = { ...only1972, group: "Grupo A" };
    expect(buildFacetCounts(tracks, only1972GroupA, "album")).toEqual([
      { name: "Álbum X", count: 2 },
    ]);
    expect(buildFacetCounts(tracks, only1972GroupA, "genre")).toEqual([
      { name: "Chicha", count: 1 },
      { name: "Cumbia", count: 1 },
    ]);
    expect(
      tracks.filter((t) => matchesFacetFilters(t, only1972GroupA))
    ).toHaveLength(2);

    // Elegir un álbum restringe los grupos disponibles
    const only1972AlbumX = { ...only1972, album: "Álbum X" };
    expect(buildFacetCounts(tracks, only1972AlbumX, "group")).toEqual([
      { name: "Grupo A", count: 2 },
      { name: "Grupo C", count: 1 },
    ]);
    expect(
      tracks.filter((t) => matchesFacetFilters(t, only1972AlbumX))
    ).toHaveLength(2);

    // El filtro de grupo respeta valores múltiples separados por `;`
    expect(
      matchesFacetFilters(tracks[3], { ...filters, group: "Grupo C" })
    ).toBe(true);
    expect(
      matchesFacetFilters(tracks[3], { ...filters, group: "Grupo B" })
    ).toBe(false);
    expect(
      matchesFacetFilters(tracks[0], { ...filters, album: "Álbum X" })
    ).toBe(true);
    expect(
      matchesFacetFilters(tracks[1], { ...filters, album: "Álbum X" })
    ).toBe(false);
  });
});
