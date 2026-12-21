import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import { resolveLyricsReference } from "./lyricsReference";

const track = (path: string, overrides: Partial<AudioMetadata> = {}): AudioMetadata => ({
  path,
  filename: path.split("/").pop() ?? path,
  format: "MP3",
  has_cover: false,
  ...overrides,
});

describe("resolveLyricsReference", () => {
  const library = [
    track("D:/Musica/tema-a.mp3", { title: "Tema A" }),
    track("D:/Musica/tema-b.mp3", { title: "Tema B" }),
  ];

  it("prioriza la pista activa del reproductor y devuelve la copia de la biblioteca", () => {
    const current = track("d:\\musica\\TEMA-A.mp3", { title: "Tema A (player)" });
    const result = resolveLyricsReference(library, current, new Set(["D:/Musica/tema-b.mp3"]));
    expect(result?.source).toBe("player");
    expect(result?.track).toBe(library[0]);
  });

  it("usa la pista del reproductor aunque no esté en la biblioteca", () => {
    const current = track("E:/externa.mp3", { title: "Externa" });
    const result = resolveLyricsReference(library, current, new Set());
    expect(result?.source).toBe("player");
    expect(result?.track).toBe(current);
  });

  it("sin reproducción usa la selección única del Editor", () => {
    const result = resolveLyricsReference(
      library,
      null,
      new Set(["D:/Musica/tema-b.mp3"])
    );
    expect(result?.source).toBe("editor");
    expect(result?.track).toBe(library[1]);
  });

  it("sin reproducción y con selección vacía o múltiple no hay referencia", () => {
    expect(resolveLyricsReference(library, null, new Set())).toBeNull();
    expect(
      resolveLyricsReference(
        library,
        null,
        new Set(["D:/Musica/tema-a.mp3", "D:/Musica/tema-b.mp3"])
      )
    ).toBeNull();
  });
});
