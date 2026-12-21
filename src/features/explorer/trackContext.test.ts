import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import {
  getDefaultTrackContext,
  getTrackContextOptions,
  isTrackContextActive,
} from "./trackContext";

const baseTrack = (overrides: Partial<AudioMetadata> = {}): AudioMetadata => ({
  path: "D:/Musica/tema.mp3",
  filename: "tema.mp3",
  format: "MP3",
  has_cover: false,
  ...overrides,
});

describe("getTrackContextOptions", () => {
  it("propone Álbum, Grupo y Cantante en ese orden con el primer valor multivalor", () => {
    const options = getTrackContextOptions(
      baseTrack({
        album: " 1980 - El Mensaje Tropical ",
        artist: "Grupo Celeste; Los Mirlos",
        album_artist: "Abelino Benítez; Alberto Torres",
      })
    );
    expect(options).toEqual([
      { field: "album", label: "Álbum", value: "1980 - El Mensaje Tropical" },
      { field: "artist", label: "Grupo", value: "Grupo Celeste" },
      { field: "album_artist", label: "Cantante", value: "Abelino Benítez" },
    ]);
  });

  it("omite los contextos sin dato y devuelve lista vacía sin pista", () => {
    expect(getTrackContextOptions(baseTrack({ album: "   " }))).toEqual([]);
    expect(getTrackContextOptions(null)).toEqual([]);
  });

  it("elige el álbum como contexto por defecto y cae al grupo si no hay álbum", () => {
    expect(
      getDefaultTrackContext(
        baseTrack({ album: "Disco de Oro", artist: "Sonido 2000" })
      )?.field
    ).toBe("album");
    expect(
      getDefaultTrackContext(baseTrack({ artist: "Sonido 2000" }))?.field
    ).toBe("artist");
  });
});

describe("isTrackContextActive", () => {
  const option = { field: "album" as const, label: "Álbum" as const, value: "Palomita" };

  it("coincide solo si criterio y entidad activa son iguales y no es colección de género", () => {
    expect(isTrackContextActive(option, "album", "Palomita")).toBe(true);
    expect(isTrackContextActive(option, "artist", "Palomita")).toBe(false);
    expect(isTrackContextActive(option, "album", "Otro")).toBe(false);
    expect(isTrackContextActive(option, "album", "Palomita", true)).toBe(false);
  });
});
