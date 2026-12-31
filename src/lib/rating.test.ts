import { describe, expect, it } from "vitest";
import {
  formatRatingText,
  formatRatingValue,
  normalizeRating,
  ratingToFilterValue,
  ratingToHalfUnits,
  toggleRatingSelection,
} from "./rating";

describe("rating", () => {
  it("convierte y normaliza medias estrellas", () => {
    expect(ratingToHalfUnits(0)).toBe(0);
    expect(ratingToHalfUnits(-1)).toBe(0);
    expect(ratingToHalfUnits(Number.NaN)).toBe(0);
    expect(ratingToHalfUnits(0.5)).toBe(1);
    expect(ratingToHalfUnits(3.5)).toBe(7);
    expect(ratingToHalfUnits(5)).toBe(10);
    expect(ratingToHalfUnits(9)).toBe(10);
    expect(normalizeRating(3.2)).toBe(3);
    expect(normalizeRating(3.3)).toBe(3.5);
    expect(normalizeRating(0.1)).toBe(0.5);
    expect(normalizeRating(undefined)).toBe(0);
  });

  it("formatea valores numéricos compactos", () => {
    expect(formatRatingValue(0)).toBe("");
    expect(formatRatingValue(undefined)).toBe("");
    expect(formatRatingValue(4)).toBe("4");
    expect(formatRatingValue(4.0)).toBe("4");
    expect(formatRatingValue(4.5)).toBe("4.5");
    expect(formatRatingValue(0.5)).toBe("0.5");
    expect(formatRatingValue(5)).toBe("5");
  });

  it("describe las medias estrellas en texto legible", () => {
    expect(formatRatingText(0)).toBe("Sin clasificación");
    expect(formatRatingText(0.5)).toBe("Media estrella");
    expect(formatRatingText(1)).toBe("1 estrella");
    expect(formatRatingText(1.5)).toBe("1 estrella y media");
    expect(formatRatingText(2.5)).toBe("2 estrellas y media");
    expect(formatRatingText(4.5)).toBe("4 estrellas y media");
    expect(formatRatingText(5)).toBe("5 estrellas");
  });

  it("produce la clave de filtro para cada valor", () => {
    expect(ratingToFilterValue(undefined)).toBe("unrated");
    expect(ratingToFilterValue(0)).toBe("unrated");
    expect(ratingToFilterValue(3)).toBe("3");
    expect(ratingToFilterValue(3.5)).toBe("3.5");
    expect(ratingToFilterValue(5)).toBe("5");
  });

  it("alterna la selección: fija una nota nueva o quita la activa al repetirla", () => {
    expect(toggleRatingSelection(0, 3.5)).toBe(3.5);
    expect(toggleRatingSelection(4, 3.5)).toBe(3.5);
    expect(toggleRatingSelection(3.5, 3.5)).toBe(0);
    expect(toggleRatingSelection(4, 4)).toBe(0);
    expect(toggleRatingSelection(3.7, 3.5)).toBe(0);
    expect(toggleRatingSelection(0, 0)).toBe(0);
  });
});
