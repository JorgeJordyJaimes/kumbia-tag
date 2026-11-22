import { describe, expect, it } from "vitest";
import {
  KUMBIA_SOUND_HEADERS,
  escapeCsvField,
  formatDurationMMSS,
  sanitizeCamelotKey,
} from "./kumbiaSoundExport";

describe("KUMBIA_SOUND_HEADERS", () => {
  it("mantiene el contrato de 31 columnas", () => {
    expect(KUMBIA_SOUND_HEADERS).toHaveLength(31);
    expect(KUMBIA_SOUND_HEADERS[0]).toBe("FORMATO");
    expect(KUMBIA_SOUND_HEADERS).toContain("VOZ");
    expect(KUMBIA_SOUND_HEADERS).toContain("LADO_FISICO");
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
