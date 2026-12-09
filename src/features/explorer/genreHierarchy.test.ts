import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import {
  genreRoleOfGroup,
  splitTracksByGenreRole,
  tracksWithGenre,
} from "./genreHierarchy";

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

describe("genreRoleOfGroup", () => {  it("marca la entidad como principal si alguna pista lo tiene primero", () => {
    const tracks = [
      track("a.mp3", "Cumbia; Chicha"),
      track("b.mp3", "Chicha; Cumbia"),
    ];
    expect(genreRoleOfGroup(tracks, "Cumbia")).toBe("primary");
  });

  it("marca la entidad como complementaria si solo aparece después", () => {
    const tracks = [
      track("a.mp3", "Chicha; Cumbia"),
      track("b.mp3", "Mosaico; Cumbia"),
    ];
    expect(genreRoleOfGroup(tracks, "Cumbia")).toBe("secondary");
  });

  it("devuelve null si ninguna pista contiene el género", () => {
    const tracks = [track("a.mp3", "Chicha"), track("b.mp3", "Salsa")];
    expect(genreRoleOfGroup(tracks, "Cumbia")).toBeNull();
  });

  it("ignora mayúsculas y espacios sobrantes en la entidad", () => {
    expect(genreRoleOfGroup([track("a.mp3", "  cumbia ; chicha")], "CUMBIA")).toBe(
      "primary"
    );
  });
});

describe("tracksWithGenre", () => {
  it("reúne las pistas con el género en cualquier posición", () => {
    const tracks = [
      track("a.mp3", "Cumbia; Chicha"),
      track("b.mp3", "Chicha; Cumbia"),
      track("c.mp3", "Mosaico; Chicha; Cumbia"),
      track("d.mp3", "Chicha"),
    ];
    expect(tracksWithGenre(tracks, "Cumbia").map((t) => t.path)).toEqual([
      "a.mp3",
      "b.mp3",
      "c.mp3",
    ]);
  });

  it("no repite pistas aunque lleguen duplicadas y conserva el orden", () => {
    const second = track("b.mp3", "Chicha; Cumbia");
    const first = track("a.mp3", "Cumbia");
    expect(tracksWithGenre([second, first, second], "Cumbia").map((t) => t.path)).toEqual([
      "b.mp3",
      "a.mp3",
    ]);
  });

  it("devuelve una lista vacía si no hay género seleccionado", () => {
    expect(tracksWithGenre([track("a.mp3", "Cumbia")], "   ")).toEqual([]);
  });

  it("ignora mayúsculas y espacios sobrantes", () => {
    expect(tracksWithGenre([track("a.mp3", "  cumbia ; chicha")], " CUMBIA ")).toHaveLength(1);
  });
});
