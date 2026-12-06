import { describe, expect, it } from "vitest";
import {
  classifyLyricText,
  findActiveLineIndex,
  formatLinesToLrc,
  isRemoteLyricsWithinLimit,
  MAX_REMOTE_LYRICS_CHARS,
  parseLrc,
  readJsonWithLimit,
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

  it("redondea centésimas y acarrea al minuto", () => {
    const lines = [1.23, 9.95, 10.05, 59.999].map((time) => ({
      time,
      text: "X",
    }));

    expect(formatLinesToLrc(lines).split("\n")).toEqual([
      "[00:01.23] X",
      "[00:09.95] X",
      "[00:10.05] X",
      "[01:00.00] X",
    ]);
  });

  it("serializa el fin como un ancla después de la línea", () => {
    const serialized = formatLinesToLrc([
      { time: 1, text: "Uno", endTime: 4 },
      { time: 5, text: "Dos" },
    ]);
    expect(serialized).toBe("[00:01.00] Uno\n[00:04.00]\n[00:05.00] Dos");
  });

  it("serializa un final sin inicio y un marcador sin tiempo", () => {
    const serialized = formatLinesToLrc([
      { time: -1, text: "Uno", endTime: 4 },
      { time: -1, text: "♪", kind: "instrumental" },
    ]);
    expect(serialized).toBe("Uno\n[00:04.00]\n♪");
  });
});

describe("isRemoteLyricsWithinLimit", () => {
  it("acepta una letra normal y rechaza una desproporcionada", () => {
    expect(isRemoteLyricsWithinLimit("[00:01.00] Hola")).toBe(true);
    expect(isRemoteLyricsWithinLimit("x".repeat(MAX_REMOTE_LYRICS_CHARS))).toBe(
      true
    );
    expect(
      isRemoteLyricsWithinLimit("x".repeat(MAX_REMOTE_LYRICS_CHARS + 1))
    ).toBe(false);
  });
});

describe("readJsonWithLimit", () => {
  it("lee un JSON pequeño y válido", async () => {
    const response = new Response(
      JSON.stringify({ syncedLyrics: "[00:01.00] Hola" }),
      { headers: { "content-type": "application/json" } }
    );

    await expect(readJsonWithLimit(response)).resolves.toEqual({
      syncedLyrics: "[00:01.00] Hola",
    });
  });

  it("rechaza un Content-Type que no es JSON", async () => {
    const response = new Response("<html></html>", {
      headers: { "content-type": "text/html" },
    });

    await expect(readJsonWithLimit(response)).rejects.toThrow(/Content-Type/);
  });

  it("corta un cuerpo que excede el tope de bytes", async () => {
    const response = new Response("x".repeat(1024), {
      headers: { "content-type": "application/json" },
    });

    await expect(readJsonWithLimit(response, 128)).rejects.toThrow(
      /demasiado grande/
    );
  });

  it("rechaza por Content-Length antes de leer el cuerpo", async () => {
    const response = {
      headers: new Headers({
        "content-type": "application/json",
        "content-length": "4096",
      }),
      body: null,
      text: async () => "{}",
    } as unknown as Response;

    await expect(readJsonWithLimit(response, 128)).rejects.toThrow(
      /demasiado grande/
    );
  });
});
