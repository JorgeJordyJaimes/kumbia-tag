import { describe, expect, it } from "vitest";
import { isSamePath } from "./pathMatch";

describe("isSamePath", () => {
  it("ignora separadores y mayúsculas en rutas de Windows", () => {
    expect(isSamePath("C:\\Musica\\Tema.mp3", "c:/musica/tema.MP3")).toBe(true);
    expect(isSamePath("D:\\Cumbia\\a.flac", "D:/Cumbia/a.flac")).toBe(true);
  });

  it("distingue rutas distintas", () => {
    expect(isSamePath("C:\\Musica\\a.mp3", "C:\\Musica\\b.mp3")).toBe(false);
    expect(isSamePath("C:\\Musica\\a.mp3", "D:\\Musica\\a.mp3")).toBe(false);
  });

  it("devuelve false si falta una ruta", () => {
    expect(isSamePath(undefined, "C:\\a.mp3")).toBe(false);
    expect(isSamePath("C:\\a.mp3", null)).toBe(false);
    expect(isSamePath("", "")).toBe(false);
  });
});
