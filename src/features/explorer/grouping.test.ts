import { describe, expect, it } from "vitest";
import {
  cleanSideSuffix,
  detectFormatType,
  getSingleNumberPrefix,
  getTrackGroup,
  getTrackGroupValues,
  getEntityLabels,
  buildAllTracksByKey,
  buildReleaseDiscKey,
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

describe("getEntityLabels", () => {
  it("etiqueta la pestaña de contenido según la entidad", () => {
    expect(getEntityLabels("album_artist").contentTab).toBe("Discografía");
    expect(getEntityLabels("artist").contentTab).toBe("Discografía");
    expect(getEntityLabels("album").contentTab).toBe("Contenido");
    expect(getEntityLabels("genre").contentTab).toBe("Producciones");
    expect(getEntityLabels("year").contentTab).toBe("Producciones");
    expect(getEntityLabels("publisher").contentTab).toBe("Producciones");
    expect(getEntityLabels("bpm").singular).toBe("BPM");
    expect(getEntityLabels("key").singular).toBe("Camelot");
    expect(getEntityLabels("energy").singular).toBe("Energía");
  });
});

describe("buildReleaseDiscKey", () => {
  const base = {
    rawAlbum: "Reviviendo lo Máximo",
    entityKey: "Grupo Celeste",
    entityKind: "artist" as const,
    isGenericAlbum: false,
    folder: "E:/Musica/Grupo Celeste/1980 - Reviviendo lo Maximo",
    singleBaseName: "Viento",
  };

  it("une el álbum completo al navegar por Grupo aunque cambie el album_artist por pista", () => {
    const alfonzo = buildReleaseDiscKey({
      ...base,
      groupName: 'Alfonso Escalante Quispe "Chacal"',
    });
    const carlos = buildReleaseDiscKey({
      ...base,
      groupName: 'Carlos Yap Aristizabal "Jeremías"',
    });
    expect(alfonzo).toBe(carlos);
  });

  it("también une ambos lados de un 45 con cantantes distintos al navegar por Grupo", () => {
    const ladoA = buildReleaseDiscKey({
      ...base,
      rawAlbum: "01 A1",
      singleNumberPrefix: "01",
      groupName: 'Alfonso Escalante Quispe "Chacal"',
    });
    const ladoB = buildReleaseDiscKey({
      ...base,
      rawAlbum: "01 B1",
      singleNumberPrefix: "01",
      groupName: 'Carlos Yap Aristizabal "Jeremías"',
    });
    expect(ladoA).toBe(ladoB);
  });

  it("mantiene separadas producciones homónimas de artistas distintos en facetas generales", () => {
    const grupoA = buildReleaseDiscKey({
      ...base,
      rawAlbum: "Grandes Éxitos",
      entityKey: "Cumbia",
      entityKind: "genre",
      groupName: "Los Mirlos",
    });
    const grupoB = buildReleaseDiscKey({
      ...base,
      rawAlbum: "Grandes Éxitos",
      entityKey: "Cumbia",
      entityKind: "genre",
      groupName: "Los Destellos",
    });
    expect(grupoA).not.toBe(grupoB);
  });
});

describe("getTrackGroupValues", () => {
  it("incluye el bucket Sin especificar cuando falta el dato", () => {
    const map = buildAllTracksByKey(
      [
        track({ path: "C:/sin-anio.mp3", year: undefined }),
        track({ path: "C:/con-anio.mp3", year: 1980 }),
      ],
      "year"
    );

    expect(map.get("(Sin especificar)")).toHaveLength(1);
    expect(map.get("1980")).toHaveLength(1);
  });

  it("separa géneros, cantantes, grupos y sellos por punto y coma", () => {
    expect(
      getTrackGroupValues(track({ genre: "Cumbia; Chicha" }), "genre")
    ).toEqual(["Cumbia", "Chicha"]);
    expect(
      getTrackGroupValues(
        track({ album_artist: "Carlos; Juan" }),
        "album_artist"
      )
    ).toEqual(["Carlos", "Juan"]);
    expect(
      getTrackGroupValues(track({ artist: "Los Destellos; Los Mirlos" }), "artist")
    ).toEqual(["Los Destellos", "Los Mirlos"]);
    expect(
      getTrackGroupValues(track({ publisher: "Infopesa; Sono Radio" }), "publisher")
    ).toEqual(["Infopesa", "Sono Radio"]);
  });

  it("mantiene un solo valor para álbum y año", () => {
    expect(getTrackGroupValues(track({ album: "Corazoncito" }), "album")).toEqual([
      "Corazoncito",
    ]);
    expect(getTrackGroupValues(track({ year: 1987 }), "year")).toEqual(["1987"]);
  });

  it("agrupa por BPM, Camelot y energía", () => {
    expect(getTrackGroupValues(track({ bpm: 108.94 }), "bpm")).toEqual([
      "108.9",
    ]);
    expect(
      getTrackGroupValues(track({ initial_key: " 4A " }), "key")
    ).toEqual(["4A"]);
    expect(getTrackGroupValues(track({ energy_level: 7 }), "energy")).toEqual([
      "7",
    ]);
  });

  it("omite BPM, Camelot y energía cuando faltan", () => {
    expect(getTrackGroupValues(track({ bpm: 0 }), "bpm")).toEqual([]);
    expect(getTrackGroupValues(track({ initial_key: "  " }), "key")).toEqual([]);
    expect(getTrackGroupValues(track({ energy_level: 0 }), "energy")).toEqual([]);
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

  it("separa varios artistas y cantantes por punto y coma", () => {
    const multi = track({
      artist: "Los Destellos; Los Mirlos",
      album_artist: "Carlos; Juan",
    });

    expect(getTrackGroup(multi, "los mirlos", "artist")).toBe("Carlos");
    expect(getTrackGroup(multi, "juan", "album_artist")).toBe("Los Destellos");
    expect(getTrackGroup(multi, "carlos", "album_artist")).toBe("Los Destellos");
  });
});
