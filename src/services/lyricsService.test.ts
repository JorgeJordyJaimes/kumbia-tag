import { describe, expect, it } from "vitest";
import {
  classifyLyricText,
  findActiveLineIndex,
  formatLinesToLrc,
  parseLrc,
} from "./lyricsService";

describe("parseLrc — marcadores y anclas", () => {
  it("convierte un timestamp sin texto en ancla, no en pasaje instrumental", () => {
    const parsed = parseLrc(
      [
        "[00:19.41] Óyeme Leticia, óyeme Leticia",
        "[00:21.95]",
        "[00:21.95] Óyeme Leticia esta canción",
        "[00:24.10]",
        "[00:24.10] Óyeme Leticia, óyeme Leticia",
      ].join("\n")
    );

    expect(parsed.synced).toBe(true);
    expect(parsed.lines).toHaveLength(5);
    expect(parsed.lines.map((line) => line.kind)).toEqual([
      "lyric",
      "anchor",
      "lyric",
      "anchor",
      "lyric",
    ]);
    expect(parsed.lines[1].text).toBe("");
    expect(parsed.lines[3].text).toBe("");
    expect(parsed.lines.some((line) => line.kind === "instrumental")).toBe(
      false
    );
  });

  it("reconoce los marcadores explícitos ♪ y ♫", () => {
    const parsed = parseLrc("[00:01.00] ♪\n[00:05.00] ♫");
    expect(parsed.lines[0].kind).toBe("instrumental");
    expect(parsed.lines[1].kind).toBe("note");
    expect(classifyLyricText("♪")).toBe("instrumental");
    expect(classifyLyricText("♫")).toBe("note");
    expect(classifyLyricText("Hola")).toBe("lyric");
  });

  it("no consume el corte de estrofa pendiente con un ancla", () => {
    const parsed = parseLrc("A\n\n[00:05.00]\n[00:05.00]B");
    expect(parsed.lines[1].kind).toBe("anchor");
    expect(parsed.lines[1].isStanzaStart).toBe(false);
    expect(parsed.lines[2].isStanzaStart).toBe(true);
  });
});

describe("findActiveLineIndex", () => {
  it("ignora las anclas de tiempo", () => {
    const lines = parseLrc(
      [
        "[00:19.41] Uno",
        "[00:21.95]",
        "[00:21.95] Dos",
        "[00:24.10]",
        "[00:24.10] Tres",
      ].join("\n")
    ).lines;

    expect(findActiveLineIndex(lines, 21.96)).toBe(2);
    expect(findActiveLineIndex(lines, 24.11)).toBe(4);
  });
});

describe("formatLinesToLrc", () => {
  it("conserva anclas, pasajes y notas en el round-trip", () => {
    const original = parseLrc(
      [
        "[00:01.00] Uno",
        "[00:02.00]",
        "[00:03.00] ♪",
        "[00:04.00] ♫",
      ].join("\n")
    );

    const serialized = formatLinesToLrc(original.lines);
    expect(serialized).toContain("[00:01.00] Uno");
    expect(serialized).toContain("[00:02.00]\n");
    expect(serialized).toContain("[00:03.00] ♪");
    expect(serialized).toContain("[00:04.00] ♫");

    const reparsed = parseLrc(serialized);
    expect(reparsed.lines.map((line) => line.kind)).toEqual([
      "lyric",
      "anchor",
      "instrumental",
      "note",
    ]);
  });
});
