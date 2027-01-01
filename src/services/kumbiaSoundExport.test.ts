import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../types";
import {
  KUMBIA_SOUND_HEADERS,
  escapeCsvField,
  formatDurationMMSS,
  generateKumbiaSoundCsv,
  sanitizeCamelotKey,
} from "./kumbiaSoundExport";

describe("KUMBIA_SOUND_HEADERS", () => {
  it("mantiene el contrato de 31 columnas", () => {
    expect(KUMBIA_SOUND_HEADERS).toHaveLength(31);
    expect(KUMBIA_SOUND_HEADERS[0]).toBe("FORMATO");
    expect(KUMBIA_SOUND_HEADERS).toContain("VOZ");
    expect(KUMBIA_SOUND_HEADERS).toContain("LADO_FISICO");
  });

  it("conserva exactamente el orden de columnas del catálogo", () => {
    expect([...KUMBIA_SOUND_HEADERS]).toEqual([
      "FORMATO",
      "NUMERO_CATALOGO",
      "SELLO_DISCOGRAFICO",
      "ANO_PUBLICACION",
      "NOMBRE_ALBUM",
      "LADO_FISICO",
      "PISTA_NUMERO",
      "TITULO_CANCION",
      "GRUPO_INTERPRETE",
      "VOZ",
      "COMPOSITOR_REAL",
      "CREDITO_SOPORTE",
      "GENERO_MUSICAL",
      "DURACION_MMSS",
      "BPM",
      "TONO_CAMELOT",
      "ES_MOSAICO",
      "ES_DISCO_SPLIT",
      "ES_RECOPILATORIO",
      "ES_VARIOS_ARTISTAS",
      "ES_REEDICION",
      "ALBUM_ORIGINAL_CATALOGO",
      "SOLO_EN_45",
      "INCLUIDO_EN_LP",
      "EXTRAIDO_DE_LP",
      "LP_RELACIONADO",
      "ES_GRABACION_INEDITA",
      "SINGLE_ORIGEN_CATALOGO",
      "LETRA_TEMA",
      "NOTA_PARA_EL_AGENTE",
      "COMENTARIOS",
    ]);
  });
});

describe("generateKumbiaSoundCsv", () => {
  it("combina metadatos generales y avanzados en las columnas correctas", () => {
    const track = {
      path: "C:/musica/tema.mp3",
      filename: "tema.mp3",
      format: "MP3",
      title: "Cumbia chiclayana",
      artist: "Agrupación 2000",
      album: "Corazoncito",
      album_artist: "Ángel Urbina",
      year: 1987,
      genre: "Cumbia Norteña",
      track_number: 1,
      duration_secs: 174,
      bpm: 106.3,
      initial_key: "11A",
      comment: "Comentario general",
      catalog_number: "INF-208405",
      publisher: "Infopesa",
      composer: "Compositor General",
      lyrics: "La la la",
      release_format: "LP",
      physical_side: "A",
      vocal_lead: "Voz Principal",
      real_composer: "Compositor Real",
      support_credit: "Crédito Soporte",
      is_compilation: true,
      is_split_release: true,
      is_reissue: true,
      original_release_catalog: "LPS-001",
      is_medley: true,
      is_45_only: false,
      is_included_in_lp: true,
      is_extracted_from_lp: false,
      related_lp_catalog: "LPS-005",
      is_unreleased_recording: true,
      origin_45_catalog: "SGL-001",
      agent_notes: "Nota del agente",
    } as AudioMetadata;

    const csv = generateKumbiaSoundCsv({
      delimiter: ",",
      withBom: false,
      tracks: [track],
    });
    const [headerLine, dataLine] = csv.split("\r\n");

    expect(headerLine).toBe(KUMBIA_SOUND_HEADERS.join(","));
    const cells = dataLine.split(",");
    const valueOf = (header: (typeof KUMBIA_SOUND_HEADERS)[number]) =>
      cells[KUMBIA_SOUND_HEADERS.indexOf(header)];

    expect(valueOf("FORMATO")).toBe("LP");
    expect(valueOf("NUMERO_CATALOGO")).toBe("INF-208405");
    expect(valueOf("SELLO_DISCOGRAFICO")).toBe("Infopesa");
    expect(valueOf("ANO_PUBLICACION")).toBe("1987");
    expect(valueOf("NOMBRE_ALBUM")).toBe("Corazoncito");
    expect(valueOf("LADO_FISICO")).toBe("A");
    expect(valueOf("PISTA_NUMERO")).toBe("1");
    expect(valueOf("TITULO_CANCION")).toBe("Cumbia chiclayana");
    expect(valueOf("GRUPO_INTERPRETE")).toBe("Agrupación 2000");
    // VOZ sale del Cantante (album_artist), aunque exista un vocal_lead legado distinto.
    expect(valueOf("VOZ")).toBe("Ángel Urbina");
    expect(valueOf("COMPOSITOR_REAL")).toBe("Compositor Real");
    expect(valueOf("CREDITO_SOPORTE")).toBe("Crédito Soporte");
    expect(valueOf("GENERO_MUSICAL")).toBe("Cumbia Norteña");
    expect(valueOf("DURACION_MMSS")).toBe("02:54");
    expect(valueOf("BPM")).toBe("106");
    expect(valueOf("TONO_CAMELOT")).toBe("11A");
    expect(valueOf("ES_MOSAICO")).toBe("SI");
    expect(valueOf("ES_DISCO_SPLIT")).toBe("SI");
    expect(valueOf("ES_RECOPILATORIO")).toBe("SI");
    expect(valueOf("ES_REEDICION")).toBe("SI");
    expect(valueOf("ALBUM_ORIGINAL_CATALOGO")).toBe("LPS-001");
    expect(valueOf("INCLUIDO_EN_LP")).toBe("SI");
    expect(valueOf("LP_RELACIONADO")).toBe("LPS-005");
    expect(valueOf("ES_GRABACION_INEDITA")).toBe("SI");
    expect(valueOf("SINGLE_ORIGEN_CATALOGO")).toBe("SGL-001");
    expect(valueOf("LETRA_TEMA")).toBe("La la la");
    expect(valueOf("NOTA_PARA_EL_AGENTE")).toBe("Nota del agente");
    expect(valueOf("COMENTARIOS")).toBe("Comentario general");
    expect(cells).toHaveLength(KUMBIA_SOUND_HEADERS.length);
  });

  it("exporta VOZ desde Cantante, normaliza Instrumental y conserva el legado si falta album_artist", () => {
    const base = {
      path: "C:/musica/tema.mp3",
      filename: "tema.mp3",
      format: "MP3",
      title: "Tema",
      artist: "Grupo",
      album: "Álbum",
      year: 1980,
      genre: "Cumbia",
    } as AudioMetadata;
    const csv = generateKumbiaSoundCsv({
      delimiter: ",",
      withBom: false,
      tracks: [
        { ...base, path: "C:/a.mp3", album_artist: "INSTRUMENTAL" },
        { ...base, path: "C:/b.mp3", album_artist: "", vocal_lead: "Voz Legado" },
        { ...base, path: "C:/c.mp3", album_artist: "Cantante Real", vocal_lead: "Otro" },
      ],
    });
    const lines = csv.split("\r\n");
    const indexOfVoz = KUMBIA_SOUND_HEADERS.indexOf("VOZ");
    const vozOf = (line: string) => line.split(",")[indexOfVoz];
    expect(vozOf(lines[1])).toBe("Instrumental");
    expect(vozOf(lines[2])).toBe("Voz Legado");
    expect(vozOf(lines[3])).toBe("Cantante Real");
  });
});

describe("escapeCsvField", () => {
  it("escapa comas y comillas según RFC 4180", () => {
    expect(escapeCsvField("Hola, mundo", ",")).toBe('"Hola, mundo"');
    expect(escapeCsvField('Di "hola"', ",")).toBe('"Di ""hola"""');
  });

  it("neutraliza fórmulas de hoja de cálculo", () => {
    expect(escapeCsvField("=SUM(A1:A2)", ",")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvField("+123", ",")).toBe("'+123");
    expect(escapeCsvField("@comando", ",")).toBe("'@comando");
  });

  it("respeta el delimitador de punto y coma", () => {
    expect(escapeCsvField("Chicha; Cumbia", ";")).toBe('"Chicha; Cumbia"');
  });
});

describe("sanitizeCamelotKey", () => {
  it("normaliza claves Camelot válidas", () => {
    expect(sanitizeCamelotKey("8a")).toBe("8A");
    expect(sanitizeCamelotKey("12B")).toBe("12B");
  });

  it("deja intactos valores no reconocidos", () => {
    expect(sanitizeCamelotKey("H")).toBe("H");
    expect(sanitizeCamelotKey("")).toBe("");
  });
});

describe("formatDurationMMSS", () => {
  it("formatea duraciones con dos dígitos", () => {
    expect(formatDurationMMSS(65)).toBe("01:05");
    expect(formatDurationMMSS(0)).toBe("00:00");
    expect(formatDurationMMSS(null)).toBe("00:00");
  });
});
