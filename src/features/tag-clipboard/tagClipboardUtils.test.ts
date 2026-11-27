import { describe, it, expect } from "vitest";
import {
  buildBatchPasteUpdates,
  buildPasteUpdateForPair,
  DEFAULT_TAG_PASTE_OPTIONS,
  reorderItem,
  sortItemsForClipboard,
  type CopiedTrackSnapshot,
} from "./tagClipboardUtils";
import type { AudioMetadata } from "../../types";

function makeTrack(overrides: Partial<AudioMetadata>): AudioMetadata {
  return {
    path: "C:/Album/track.mp3",
    filename: "track.mp3",
    format: "MP3",
    has_cover: false,
    ...overrides,
  };
}

describe("sortItemsForClipboard", () => {
  it("ordena de forma natural por nombre de archivo (1, 2, ..., 10)", () => {
    const items = [
      makeTrack({ path: "C:/a/10 - Diez.flac", filename: "10 - Diez.flac" }),
      makeTrack({ path: "C:/a/2 - Dos.flac", filename: "2 - Dos.flac" }),
      makeTrack({ path: "C:/a/1 - Uno.flac", filename: "1 - Uno.flac" }),
    ];

    const sorted = sortItemsForClipboard(items, (t) => t, "filename");
    expect(sorted.map((t) => t.filename)).toEqual([
      "1 - Uno.flac",
      "2 - Dos.flac",
      "10 - Diez.flac",
    ]);
  });

  it("respeta el orden visual de la tabla cuando se elige modo table", () => {
    const t1 = makeTrack({ path: "C:/a/b.mp3", filename: "b.mp3" });
    const t2 = makeTrack({ path: "C:/a/a.mp3", filename: "a.mp3" });

    const sorted = sortItemsForClipboard([t2, t1], (t) => t, "table", [
      "C:/a/b.mp3",
      "C:/a/a.mp3",
    ]);
    expect(sorted.map((t) => t.path)).toEqual(["C:/a/b.mp3", "C:/a/a.mp3"]);
  });
});

describe("reorderItem", () => {
  it("mueve un elemento manteniendo el resto intacto", () => {
    expect(reorderItem(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
  });
});

describe("buildBatchPasteUpdates", () => {
  it("empareja en orden MP3 hacia FLAC/WAV copiando metadatos, DJ, letra y carátula", () => {
    const sources: CopiedTrackSnapshot[] = [
      {
        metadata: makeTrack({
          path: "C:/Album/01.mp3",
          filename: "01.mp3",
          title: "La Danza del Petrolero",
          artist: "Los Mirlos",
          album: "Lo Mejor",
          album_artist: "Jorge Rodríguez",
          year: 1978,
          track_number: 1,
          total_tracks: 12,
          bpm: 106.3,
          initial_key: "11A",
          energy_level: 6,
          lyrics: "[00:12.00] En la selva...",
          release_format: "LP",
          physical_side: "A",
          has_cover: true,
        }),
        coverBase64: "BASE64_COVER_IMG",
      },
      {
        metadata: makeTrack({
          path: "C:/Album/02.mp3",
          filename: "02.mp3",
          title: "Sonido Amazónico",
          track_number: 2,
        }),
        coverBase64: null,
      },
    ];

    const targets: AudioMetadata[] = [
      makeTrack({ path: "C:/Album/01.flac", filename: "01.flac", format: "FLAC" }),
      makeTrack({ path: "C:/Album/02.wav", filename: "02.wav", format: "WAV" }),
    ];

    const updates = buildBatchPasteUpdates(sources, targets, DEFAULT_TAG_PASTE_OPTIONS);
    expect(updates).toHaveLength(2);

    expect(updates[0]).toMatchObject({
      path: "C:/Album/01.flac",
      title: "La Danza del Petrolero",
      artist: "Los Mirlos",
      album_artist: "Jorge Rodríguez",
      year: 1978,
      track_number: 1,
      total_tracks: 12,
      bpm: 106.3,
      initial_key: "11A",
      energy_level: 6,
      lyrics: "[00:12.00] En la selva...",
      cover_bytes_base64: "BASE64_COVER_IMG",
      release_format: "LP",
      physical_side: "A",
    });

    expect(updates[1]).toMatchObject({
      path: "C:/Album/02.wav",
      title: "Sonido Amazónico",
      track_number: 2,
      cover_bytes_base64: "REMOVE",
    });
  });

  it("permite desactivar bloques selectivamente (ej. sin carátula ni limpiar vacíos)", () => {
    const source: CopiedTrackSnapshot = {
      metadata: makeTrack({ title: "Solo Título" }),
      coverBase64: "IMG",
    };

    const update = buildPasteUpdateForPair(source, "C:/Album/dest.flac", {
      ...DEFAULT_TAG_PASTE_OPTIONS,
      includeCover: false,
      includeDj: false,
      clearEmptyFields: false,
    });

    expect(update.title).toBe("Solo Título");
    expect(update.cover_bytes_base64).toBeUndefined();
    expect(update.bpm).toBeUndefined();
    expect(update.artist).toBeUndefined();
  });

  it("maneja valores null serializados desde Rust sin lanzar TypeError", () => {
    const rustNullMetadata = {
      ...makeTrack({ title: "Ven a mis brazos" }),
      artist: null,
      album: null,
      initial_key: null,
      lyrics: null,
      bpm: null,
      energy_level: null,
      is_compilation: null,
    } as unknown as AudioMetadata;

    const update = buildPasteUpdateForPair(
      { metadata: rustNullMetadata, coverBase64: null },
      "C:/Album/A6 - Ven a mis brazos.flac",
      DEFAULT_TAG_PASTE_OPTIONS
    );

    expect(update.title).toBe("Ven a mis brazos");
    expect(update.artist).toBe("");
    expect(update.initial_key).toBe("");
    expect(update.lyrics).toBe("");
    expect(update.bpm).toBe(0);
    expect(update.energy_level).toBe(0);
    expect(update.is_compilation).toBe(false);
  });
});
