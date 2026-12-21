import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import {
  MIN_LYRIC_SIMILARITY,
  calculateLyricsSimilarity,
  findLyricMatches,
  normalizeLyrics,
} from "./lyricMatching";

const track = (path: string, overrides: Partial<AudioMetadata> = {}): AudioMetadata => ({
  path,
  filename: path.split("/").pop() ?? path,
  format: "MP3",
  has_cover: false,
  ...overrides,
});

const LETRA_BASE = `
[00:10.00]Querida, no me dejes solo esta noche
[00:14.00]Sin tu amor yo no puedo vivir
[00:18.00]Querida, vuelve pronto a mi lado
`;

const LETRA_VERSION = `
[00:12.00]Querida no me dejes solo esta noche
[00:16.00]Sin tu amor yo no puedo vivir
[00:20.00]Querida vuelve pronto a mi lado
`;

const LETRA_OTRA = `
[00:05.00]El tren se marcha por la carretera
[00:09.00]Las montañas verdes miran al sol
[00:13.00]Un nuevo dia empieza en el valle
`;

describe("normalizeLyrics", () => {
  it("quita acentos, puntuación, timestamps y etiquetas", () => {
    expect(normalizeLyrics("[00:10.00]Corazón, (bis) ¿por qué?\n[Coro]")).toBe(
      "corazon por que"
    );
  });
});

describe("calculateLyricsSimilarity", () => {
  it("devuelve 1 con letras equivalentes y 0 con letras sin palabras clave en común", () => {
    expect(calculateLyricsSimilarity(LETRA_BASE, LETRA_VERSION)).toBe(1);
    expect(calculateLyricsSimilarity(LETRA_BASE, LETRA_OTRA)).toBe(0);
  });
});

describe("findLyricMatches", () => {
  it("compara solo contra la letra de referencia y ordena por similitud", () => {
    const matches = findLyricMatches(LETRA_BASE, "D:/a/ref.mp3", [
      { track: track("D:/a/otra.mp3", { title: "Otra" }), lyrics: LETRA_OTRA },
      { track: track("D:/a/version.mp3", { title: "Versión" }), lyrics: LETRA_VERSION },
      { track: track("D:/a/ref.mp3", { title: "Referencia" }), lyrics: LETRA_BASE },
    ]);

    expect(matches).toHaveLength(1);
    expect(matches[0].track.path).toBe("D:/a/version.mp3");
    expect(matches[0].similarity).toBeGreaterThanOrEqual(MIN_LYRIC_SIMILARITY);
  });

  it("no usa todas las canciones de un álbum como referencia", () => {
    const albumTracks = [
      { track: track("D:/album/t2.mp3"), lyrics: LETRA_OTRA },
      { track: track("D:/album/t3.mp3"), lyrics: LETRA_VERSION },
    ];
    // Con la letra de t3 como referencia, t2 no coincide.
    expect(
      findLyricMatches(LETRA_VERSION, "D:/album/t3.mp3", albumTracks)
    ).toHaveLength(0);
    // Con la letra de t1 (base), solo coincide la versión t3.
    const matches = findLyricMatches(LETRA_BASE, "D:/album/t1.mp3", albumTracks);
    expect(matches.map((m) => m.track.path)).toEqual(["D:/album/t3.mp3"]);
  });

  it("ignora candidatos sin letra o con similitud por debajo del umbral", () => {
    const matches = findLyricMatches(LETRA_BASE, "D:/a/ref.mp3", [
      { track: track("D:/a/vacia.mp3"), lyrics: "   " },
      {
        track: track("D:/a/parcial.mp3"),
        lyrics: "Querida noche sin tu amor vivir",
      },
    ]);
    expect(matches).toHaveLength(0);
  });
});
