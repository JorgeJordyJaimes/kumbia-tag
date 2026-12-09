import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import { splitTracksByGenreRole } from "./genreHierarchy";

const track = (path: string, genre?: string): AudioMetadata =>
  ({ path, filename: path, format: "MP3", genre } as AudioMetadata);

describe("splitTracksByGenreRole", () => {
  it("separa el género principal del complementario conservando el orden", () => {
    const primary = track("a.mp3", "Cumbia; Chicha");
    const secondary = track("b.mp3", "Chicha; Cumbia");
    const other = track("c.mp3", "Chicha");

    const result = splitTracksByGenreRole([primary, secondary, other], "Cumbia");

    expect(result.primary.map((t) => t.path)).toEqual(["a.mp3"]);
    expect(result.secondary.map((t) => t.path)).toEqual(["b.mp3"]);
  });

  it("ignora mayúsculas y espacios sobrantes", () => {
    const result = splitTracksByGenreRole(
      [track("a.mp3", "  cumbia ; chicha")],
      " CUMBIA "
    );
    expect(result.primary).toHaveLength(1);
    expect(result.secondary).toHaveLength(0);
  });

  it("no duplica una pista aunque el género aparezca repetido", () => {
    const result = splitTracksByGenreRole(
      [track("a.mp3", "Cumbia; Chicha; cumbia")],
      "Cumbia"
    );
    expect(result.primary).toHaveLength(1);
    expect(result.secondary).toHaveLength(0);
  });

  it("devuelve grupos vacíos si no hay género seleccionado", () => {
    const result = splitTracksByGenreRole([track("a.mp3", "Cumbia")], "  ");
    expect(result.primary).toEqual([]);
    expect(result.secondary).toEqual([]);
  });
});
