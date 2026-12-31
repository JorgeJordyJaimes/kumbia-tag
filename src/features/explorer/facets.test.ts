import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import {
  FACET_ALL,
  buildFacetCounts,
  decadeOf,
  matchesFacetFilters,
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
});
