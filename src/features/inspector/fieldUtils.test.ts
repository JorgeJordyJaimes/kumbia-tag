import { describe, expect, it } from "vitest";
import { getCommonBool, getCommonValue } from "./fieldUtils";
import { VARIOS_SIN_CAMBIAR } from "../../lib/constants";
import type { AudioMetadata } from "../../types";

const track = (overrides: Partial<AudioMetadata> = {}): AudioMetadata => ({
  path: "C:/Music/tema.mp3",
  filename: "tema.mp3",
  format: "MP3",
  has_cover: false,
  ...overrides,
});

describe("getCommonValue", () => {
  it("devuelve el valor cuando todas las pistas coinciden", () => {
    const tracks = [track({ genre: "Chicha" }), track({ genre: "Chicha" })];
    expect(getCommonValue(tracks, (t) => t.genre)).toBe("Chicha");
  });

  it("devuelve el marcador de discrepancia cuando difieren", () => {
    const tracks = [track({ genre: "Chicha" }), track({ genre: "Cumbia" })];
    expect(getCommonValue(tracks, (t) => t.genre)).toBe(VARIOS_SIN_CAMBIAR);
  });

  it("normaliza ausentes y cadenas con espacios", () => {
    const tracks = [track({ genre: undefined }), track({ genre: "   " })];
    expect(getCommonValue(tracks, (t) => t.genre)).toBe("");
  });
});

describe("getCommonBool", () => {
  it("devuelve true solo si todas las pistas lo tienen activo", () => {
    const tracks = [track({ is_compilation: true }), track({ is_compilation: true })];
    expect(getCommonBool(tracks, (t) => t.is_compilation)).toBe(true);
  });

  it("resuelve false ante discrepancia", () => {
    const tracks = [track({ is_compilation: true }), track({ is_compilation: false })];
    expect(getCommonBool(tracks, (t) => t.is_compilation)).toBe(false);
  });
});
