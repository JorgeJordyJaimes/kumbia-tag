import { describe, it, expect } from "vitest";
import { parseMikComment, findMikCommentIssues } from "./mikCommentCleaner";
import type { AudioMetadata } from "../../types";

describe("parseMikComment", () => {
  it("limpia comentarios exclusivos de Mixed In Key dejando cadena vacía", () => {
    const res = parseMikComment("11A - Energy 5");
    expect(res.matched).toBe(true);
    expect(res.extractedKey).toBe("11A");
    expect(res.extractedEnergy).toBe(5);
    expect(res.cleanedComment).toBe("");
  });

  it("preserva notas originales antepuestas por Mixed In Key", () => {
    const res = parseMikComment("6A - Energy 5 - Versión en acordeón - En vivo");
    expect(res.matched).toBe(true);
    expect(res.extractedKey).toBe("6A");
    expect(res.extractedEnergy).toBe(5);
    expect(res.cleanedComment).toBe("Versión en acordeón - En vivo");
  });

  it("normaliza claves Camelot con cero inicial y acepta notación musical", () => {
    const camelot = parseMikComment("08A - Energy 10 - Grabación 1984");
    expect(camelot.matched).toBe(true);
    expect(camelot.extractedKey).toBe("8A");
    expect(camelot.extractedEnergy).toBe(10);
    expect(camelot.cleanedComment).toBe("Grabación 1984");

    const musical = parseMikComment("F#m - Energy 7 - Lado B");
    expect(musical.matched).toBe(true);
    expect(musical.extractedKey).toBe("F#m");
    expect(musical.extractedEnergy).toBe(7);
    expect(musical.cleanedComment).toBe("Lado B");
  });

  it("soporta modo append al final y múltiples pasadas de MIK", () => {
    const appended = parseMikComment("Versión original - 4A - Energy 6");
    expect(appended.matched).toBe(true);
    expect(appended.extractedKey).toBe("4A");
    expect(appended.extractedEnergy).toBe(6);
    expect(appended.cleanedComment).toBe("Versión original");

    const doublePass = parseMikComment("5A - Energy 5 - 5A - Energy 5 - El intro lo hace Ramón");
    expect(doublePass.matched).toBe(true);
    expect(doublePass.extractedKey).toBe("5A");
    expect(doublePass.extractedEnergy).toBe(5);
    expect(doublePass.cleanedComment).toBe("El intro lo hace Ramón");
  });

  it("no altera comentarios normales que no siguen el formato Mixed In Key", () => {
    const normal = parseMikComment("Versión en acordeón con mucha energía");
    expect(normal.matched).toBe(false);
    expect(normal.cleanedComment).toBe("Versión en acordeón con mucha energía");
  });
});

describe("findMikCommentIssues", () => {
  it("detecta pistas afectadas e indica si requieren sincronizar energy_level", () => {
    const tracks: AudioMetadata[] = [
      {
        path: "C:/Music/tema1.mp3",
        filename: "tema1.mp3",
        format: "MP3",
        title: "Tema 1",
        artist: "Los Mirlos",
        comment: "8A - Energy 6 - Nota original",
        initial_key: "8A",
        has_cover: false,
      },
      {
        path: "C:/Music/tema2.mp3",
        filename: "tema2.mp3",
        format: "MP3",
        title: "Tema 2",
        comment: "Solo comentario normal",
        has_cover: false,
      },
    ];

    const issues = findMikCommentIssues(tracks);
    expect(issues).toHaveLength(1);
    expect(issues[0].extractedEnergy).toBe(6);
    expect(issues[0].cleanedComment).toBe("Nota original");
    expect(issues[0].needsEnergyTagSync).toBe(true);
    expect(issues[0].needsKeyTagSync).toBe(false);
  });
});
