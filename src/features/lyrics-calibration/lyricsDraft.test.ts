import { describe, expect, it } from "vitest";
import type { LyricLine } from "../../services/lyricsService";
import { lineIndexAt, mergeLyricsText } from "./lyricsDraft";

const line = (time: number, text: string): LyricLine => ({ time, text });

describe("lyricsDraft", () => {
  it("calcula la línea del cursor", () => {
    expect(lineIndexAt("", 0)).toBe(0);
    expect(lineIndexAt("A", 1)).toBe(0);
    expect(lineIndexAt("A\nB", 2)).toBe(1);
    expect(lineIndexAt("A\nB\nC", 4)).toBe(2);
  });

  it("conserva los timestamps al editar el texto de una línea", () => {
    const old = [line(10, "A"), { time: 20, endTime: 25, text: "B" }];
    const next = mergeLyricsText(old, "A\nB corregida");
    expect(next[1]).toMatchObject({ time: 20, endTime: 25, text: "B corregida" });
    expect(next[0]).toBe(old[0]);
  });

  it("añade líneas al final sin tocar las existentes", () => {
    const old = [{ time: 10, endTime: 12, text: "A" }];
    const next = mergeLyricsText(old, "A\nB\nC");
    expect(next.map((item) => [item.time, item.endTime, item.text])).toEqual([
      [10, 12, "A"],
      [-1, undefined, "B"],
      [-1, undefined, "C"],
    ]);
    expect(next[0]).toBe(old[0]);
  });

  it("inserta una línea en medio sin desplazar los timestamps", () => {
    const old = [line(10, "A"), line(20, "B")];
    const next = mergeLyricsText(old, "A\nNueva\nB");
    expect(next.map((item) => [item.time, item.text])).toEqual([
      [10, "A"],
      [-1, "Nueva"],
      [20, "B"],
    ]);
    expect(next[0]).toBe(old[0]);
    expect(next[2]).toBe(old[1]);
  });

  it("elimina una línea intermedia y conserva las demás", () => {
    const old = [line(10, "A"), line(20, "B"), line(30, "C")];
    const next = mergeLyricsText(old, "A\nC");
    expect(next.map((item) => [item.time, item.text])).toEqual([
      [10, "A"],
      [30, "C"],
    ]);
    expect(next[1]).toBe(old[2]);
  });

  it("conserva el timestamp de una línea reemplazada en medio", () => {
    const old = [line(10, "A"), line(20, "B"), line(30, "C")];
    const next = mergeLyricsText(old, "A\nB corregida\nC");
    expect(next.map((item) => [item.time, item.text])).toEqual([
      [10, "A"],
      [20, "B corregida"],
      [30, "C"],
    ]);
    expect(next[1]).not.toBe(old[1]);
    expect(next[2]).toBe(old[2]);
  });

  it("convierte el texto en marcador y actualiza su tipo", () => {
    const old = [line(-1, "")];
    const next = mergeLyricsText(old, "♪");
    expect(next[0]).toMatchObject({ time: -1, text: "♪", kind: "instrumental" });
  });

  it("mantiene un ancla cuando solo cambia el texto de otras líneas", () => {
    const old: LyricLine[] = [
      { time: 5, text: "", kind: "anchor" },
      line(10, "A"),
    ];
    const next = mergeLyricsText(old, "\nA corregida");
    expect(next[0]).toMatchObject({ time: 5, text: "", kind: "anchor" });
    expect(next[1]).toMatchObject({ time: 10, text: "A corregida" });
  });

  it("vaciar el editor deja la lista sin líneas", () => {
    expect(mergeLyricsText([line(10, "A")], "")).toEqual([]);
  });

  it("no muta las líneas originales", () => {
    const old = [line(10, "A")];
    mergeLyricsText(old, "A\nB");
    expect(old).toEqual([line(10, "A")]);
  });
});
