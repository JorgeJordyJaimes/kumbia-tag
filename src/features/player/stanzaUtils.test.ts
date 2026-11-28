import { describe, expect, it } from "vitest";
import {
  isAnchorLine,
  isNoteLine,
  parseLrc,
  type LyricLine,
} from "../../services/lyricsService";
import { getStanzaIndexForLine, groupStanzas } from "./stanzaUtils";

const contentSize = (stanza: { lines: LyricLine[] }): number =>
  stanza.lines.filter(
    (line) => !isAnchorLine(line) && !isNoteLine(line)
  ).length;

const RECUERDOS_GRUPO_CELESTE = `[00:28.25] Cuando por la mañana se oye un lamento
[00:32.67] Y mis ojos me dicen que es solo el viento
[00:36.92] Cuando por la mañana se oye un lamento
[00:41.46] Y mis ojos me dicen que es solo el viento
[00:45.99] Me acuerdo de las tardes
[00:48.11] Esas tardes hermosas
[00:50.50] Junto a tu bello cuerpo
[00:52.78] Y tus ojos de diosa
[00:55.02] Tiene que volver
[00:57.03] El tiempo aquel
[00:59.28] En que éramos uno los dos
[01:02.74] Y tiene que volver
[01:04.73] El tiempo aquel
[01:07.26] En que éramos uno los dos
[01:18.93] Y es el Grupo Celeste para todo el Perú
[01:45.81] Cuando por la mañana se oye un lamento
[01:50.06] Y mis ojos me dicen que es solo el viento
[01:54.59] Cuando por la mañana se oye un lamento
[01:59.15] Y mis ojos me dicen que es solo el viento
[02:03.43] Me acuerdo de las tardes
[02:05.79] Esas tardes hermosas
[02:07.95] Junto a tu bello cuerpo
[02:10.03] Y tus ojos de diosa
[02:12.21] Tiene que volver
[02:14.28] El tiempo aquel
[02:16.74] En que éramos uno los dos
[02:19.93] Y tiene que volver
[02:21.99] El tiempo aquel
[02:24.46] En que éramos uno los dos`;

const line = (
  time: number,
  text: string,
  isStanzaStart = false
): LyricLine => ({ time, text, isStanzaStart });

describe("groupStanzas", () => {
  it("respeta los cortes explícitos de estrofa", () => {
    const grouping = groupStanzas([
      line(0, "A"),
      line(2, "B", true),
      line(4, "C"),
    ]);

    expect(grouping.stanzas).toHaveLength(2);
    expect(grouping.lineToStanza).toEqual([0, 1, 1]);
    expect(grouping.stanzas[1].hasExplicitStart).toBe(true);
  });

  it("corta por pausas cuando no hay cortes explícitos", () => {
    const grouping = groupStanzas([
      line(0, "A"),
      line(1, "B"),
      line(2, "C"),
      line(10, "D"),
      line(11, "E"),
      line(12, "F"),
    ]);

    expect(grouping.stanzas).toHaveLength(2);
    expect(grouping.stanzas[0].lines.map((l) => l.text)).toEqual([
      "A",
      "B",
      "C",
    ]);
    expect(grouping.stanzas[1].lines.map((l) => l.text)).toEqual([
      "D",
      "E",
      "F",
    ]);
    expect(grouping.lineToStanza).toEqual([0, 0, 0, 1, 1, 1]);
  });

  it("no corta cuando las pausas son normales", () => {
    const grouping = groupStanzas([
      line(0, "A"),
      line(1, "B"),
      line(2, "C"),
      line(3, "D"),
    ]);

    expect(grouping.stanzas).toHaveLength(1);
    expect(grouping.stanzas[0].lines).toHaveLength(4);
  });

  it("convierte cada pasaje instrumental en su propia estrofa", () => {
    const grouping = groupStanzas([
      line(0, "A"),
      line(2, "♪"),
      line(4, "B"),
    ]);

    expect(grouping.stanzas).toHaveLength(3);
    expect(grouping.stanzas[1].isInstrumental).toBe(true);
    expect(grouping.lineToStanza).toEqual([0, 1, 2]);
  });

  it("mantiene las líneas sin tiempo en la estrofa anterior", () => {
    const grouping = groupStanzas([
      line(0, "A"),
      line(-1, "B"),
      line(10, "C"),
      line(11, "D"),
      line(12, "E"),
      line(13, "F"),
    ]);

    expect(grouping.stanzas).toHaveLength(2);
    expect(grouping.stanzas[0].lines.map((l) => l.text)).toEqual(["A", "B"]);
    expect(grouping.lineToStanza).toEqual([0, 0, 1, 1, 1, 1]);
  });

  it("limita las estrofas a seis líneas", () => {
    const lines = Array.from({ length: 8 }, (_, i) =>
      line(i, `L${i}`)
    );
    const grouping = groupStanzas(lines);

    expect(grouping.stanzas.every((stanza) => stanza.lines.length <= 6)).toBe(
      true
    );
    expect(
      grouping.stanzas.reduce((total, stanza) => total + stanza.lines.length, 0)
    ).toBe(8);
  });

  it("agrupa por bloques de seis cuando la letra no está sincronizada", () => {
    const lines = Array.from({ length: 8 }, (_, i) =>
      line(i, `L${i}`)
    );
    const grouping = groupStanzas(lines, false);

    expect(grouping.stanzas).toHaveLength(2);
    expect(grouping.stanzas[0].lines).toHaveLength(6);
    expect(grouping.stanzas[1].lines).toHaveLength(2);
  });

  it("calcula inicio y fin de estrofa", () => {
    const grouping = groupStanzas([
      line(0, "A"),
      line(5, "B", true),
    ]);

    expect(grouping.stanzas[0].startTime).toBe(0);
    expect(grouping.stanzas[0].endTime).toBe(5);
    expect(grouping.stanzas[1].startTime).toBe(5);
    expect(grouping.stanzas[1].endTime).toBeNull();
  });

  it("devuelve un mapa inverso seguro", () => {
    const grouping = groupStanzas([
      line(0, "A"),
      line(5, "B", true),
    ]);

    expect(getStanzaIndexForLine(grouping, 0)).toBe(0);
    expect(getStanzaIndexForLine(grouping, 1)).toBe(1);
    expect(getStanzaIndexForLine(grouping, -1)).toBe(-1);
    expect(getStanzaIndexForLine(grouping, 99)).toBe(-1);
  });

  it("maneja una letra vacía", () => {
    const grouping = groupStanzas([]);

    expect(grouping.stanzas).toEqual([]);
    expect(grouping.lineToStanza).toEqual([]);
  });

  it("no crea estrofas con anclas de tiempo", () => {
    const grouping = groupStanzas([
      line(19.41, "Óyeme Leticia"),
      line(21.95, ""),
      line(21.95, "esta canción"),
      line(24.1, ""),
      line(24.1, "óyeme Leticia"),
    ]);

    expect(grouping.stanzas).toHaveLength(1);
    expect(grouping.stanzas[0].lines).toHaveLength(5);
    expect(grouping.lineToStanza).toEqual([0, 0, 0, 0, 0]);
  });

  it("mantiene la nota dentro de la estrofa sin crear un bloque", () => {
    const grouping = groupStanzas([
      line(0, "A"),
      line(1, "B"),
      line(2, "♫"),
      line(3, "C"),
    ]);

    expect(grouping.stanzas).toHaveLength(1);
    expect(grouping.stanzas[0].lines.map((l) => l.text)).toEqual([
      "A",
      "B",
      "♫",
      "C",
    ]);
    expect(grouping.lineToStanza).toEqual([0, 0, 0, 0]);
  });

  it("no cuenta anclas ni notas para el tope de seis versos", () => {
    const lines = [
      line(0, "A"),
      line(1, ""),
      line(2, "B"),
      line(3, "♫"),
      line(4, "C"),
      line(5, ""),
      line(6, "D"),
      line(7, "E"),
      line(8, "♫"),
      line(9, "F"),
    ];
    const grouping = groupStanzas(lines);

    expect(grouping.stanzas).toHaveLength(1);
    expect(grouping.stanzas[0].lines).toHaveLength(10);
  });

  it("calibra una letra real sin fragmentos de una línea en mitad de una estrofa", () => {
    const parsed = parseLrc(RECUERDOS_GRUPO_CELESTE);
    const grouping = groupStanzas(parsed.lines, parsed.synced);

    expect(grouping.stanzas.map(contentSize)).toEqual([
      4, 3, 4, 3, 1, 4, 3, 4, 3,
    ]);
    expect(grouping.stanzas.every((stanza) => contentSize(stanza) <= 6)).toBe(
      true
    );
  });

  it("parte una estrofa larga aunque empiece después de otra estrofa", () => {
    const lines = [
      line(0, "Intro"),
      line(1, "Intro 2", true),
      ...Array.from({ length: 9 }, (_, i) => line(10 + i * 2, `L${i}`)),
    ];
    const grouping = groupStanzas(lines);

    expect(grouping.stanzas.every((stanza) => stanza.lines.length <= 6)).toBe(
      true
    );
  });
});
