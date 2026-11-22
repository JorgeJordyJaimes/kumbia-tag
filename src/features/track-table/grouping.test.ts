import { describe, expect, it } from "vitest";
import { extractFolderHierarchy, tableCollator } from "./grouping";

describe("extractFolderHierarchy", () => {
  it("trata una carpeta directa bajo la raíz como carpeta madre", () => {
    const result = extractFolderHierarchy(
      "C:\\Musica\\Cumbia\\tema.mp3",
      "C:\\Musica"
    );
    expect(result.motherName).toBe("Cumbia");
    expect(result.motherPath).toBe("C:/Musica/Cumbia");
    expect(result.subPath).toBe("");
  });

  it("separa carpeta madre y subcarpeta en niveles profundos", () => {
    const result = extractFolderHierarchy(
      "C:\\Musica\\Cumbia\\1970\\tema.mp3",
      "C:\\Musica"
    );
    expect(result.motherName).toBe("Cumbia");
    expect(result.subName).toBe("1970");
    expect(result.subPath).toBe("C:/Musica/Cumbia/1970");
  });

  it("funciona con rutas fuera de la raíz o sin raíz", () => {
    const result = extractFolderHierarchy(
      "D:\\Otra\\Carpeta\\tema.flac",
      "C:\\Musica"
    );
    expect(result.motherName).toBe("Otra");
    expect(result.subName).toBe("Carpeta");
  });
});

describe("tableCollator", () => {
  it("ordena números de forma natural", () => {
    const values = ["Tema 10", "Tema 2", "Tema 1"];
    expect(values.sort(tableCollator.compare)).toEqual([
      "Tema 1",
      "Tema 2",
      "Tema 10",
    ]);
  });
});
