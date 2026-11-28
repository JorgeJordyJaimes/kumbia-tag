import { describe, expect, it } from "vitest";
import type { LyricLine } from "../../services/lyricsService";
import { getStanzaIndexForLine, groupStanzas } from "./stanzaUtils";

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
});
