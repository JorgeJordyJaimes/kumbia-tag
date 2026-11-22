import { describe, expect, it } from "vitest";
import {
  cleanSideSuffix,
  detectFormatType,
  getSingleNumberPrefix,
  getTrackGroup,
} from "./grouping";
import type { AudioMetadata } from "../../types";

const track = (overrides: Partial<AudioMetadata> = {}): AudioMetadata => ({
  path: "C:/Music/tema.mp3",
  filename: "tema.mp3",
  format: "MP3",
  has_cover: false,
  ...overrides,
});

describe("detectFormatType", () => {
  it("prioriza el campo release_format explícito", () => {
    expect(detectFormatType("Álbum", false, "", "45")).toBe("Single");
    expect(detectFormatType("Álbum", false, "", "LP")).toBe("LP");
    expect(detectFormatType("Álbum", false, "", "CASSETE")).toBe("Cassette");
    expect(detectFormatType("Álbum", false, "", "CD")).toBe("CD");
  });

  it("detecta el formato por texto cuando no hay campo explícito", () => {
    expect(detectFormatType("En vivo", false, "Cassette")).toBe("Cassette");
    expect(detectFormatType("Grandes éxitos", false, "CD")).toBe("CD");
    expect(detectFormatType("Sesión", false, "EP")).toBe("EP");
    expect(detectFormatType("Lado A", true, "")).toBe("Single");
    expect(detectFormatType("Disco de estudio", false, "")).toBe("LP");
  });
});

describe("getSingleNumberPrefix", () => {
  it("normaliza prefijos numéricos de singles", () => {
    expect(getSingleNumberPrefix("01 A1")).toBe("01");
    expect(getSingleNumberPrefix("1 - Tema")).toBe("01");
    expect(getSingleNumberPrefix("10")).toBe("10");
  });

  it("descarta años y compilaciones", () => {
    expect(getSingleNumberPrefix("1980")).toBeNull();
    expect(getSingleNumberPrefix("20 Años")).toBeNull();
    expect(getSingleNumberPrefix("10 Éxitos")).toBeNull();
    expect(getSingleNumberPrefix("")).toBeNull();
  });
});

describe("cleanSideSuffix", () => {
  it("elimina marcas de lado físico del texto", () => {
    expect(cleanSideSuffix("Tema (Lado A)")).toBe("Tema");
    expect(cleanSideSuffix("Tema - A1")).toBe("Tema");
    expect(cleanSideSuffix("Tema [B]")).toBe("Tema");
  });
});

describe("getTrackGroup", () => {
  const t = track({
    artist: "Los Destellos",
    album_artist: "Carlos Ramírez Centeno",
  });

  it("al agrupar por cantante devuelve el grupo", () => {
    expect(getTrackGroup(t, "carlos ramírez centeno", "album_artist")).toBe("Los Destellos");
  });

  it("al agrupar por grupo devuelve el cantante", () => {
    expect(getTrackGroup(t, "los destellos", "artist")).toBe("Carlos Ramírez Centeno");
  });

  it("devuelve el valor disponible si falta uno de los dos", () => {
    expect(getTrackGroup(track({ artist: "Los Mirlos" }), "", "artist")).toBe("Los Mirlos");
  });
});
