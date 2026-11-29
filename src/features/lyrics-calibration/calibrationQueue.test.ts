import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import { buildCalibrationQueue, getQueueWindow, moveQueueIndex } from "./calibrationQueue";

const track = (path: string, title: string): AudioMetadata => ({
  path,
  filename: `${title}.mp3`,
  format: "MP3",
  title,
  artist: "Artista",
  album_artist: "Cantante",
  has_cover: false,
  has_lyrics: true,
  duration_secs: 180,
});

describe("calibrationQueue", () => {
  const tracks = [track("a", "A"), track("b", "B"), track("c", "C")];

  it("prioriza la selección sobre las pistas visibles", () => {
    const result = buildCalibrationQueue({
      tracks,
      selectedPaths: new Set(["c"]),
      visiblePaths: ["a", "b"],
      currentPath: "b",
    });
    expect(result.queue.map((q) => q.path)).toEqual(["c"]);
    expect(result.startIndex).toBe(0);
  });

  it("usa las pistas visibles y encuentra el índice actual", () => {
    const result = buildCalibrationQueue({
      tracks,
      visiblePaths: ["c", "a"],
      currentPath: "a",
    });
    expect(result.queue.map((q) => q.path)).toEqual(["c", "a"]);
    expect(result.startIndex).toBe(1);
  });

  it("cae a toda la biblioteca si no hay selección ni visibles", () => {
    const result = buildCalibrationQueue({ tracks, currentPath: "b" });
    expect(result.queue.map((q) => q.path)).toEqual(["a", "b", "c"]);
    expect(result.startIndex).toBe(1);
  });

  it("no se sale de los extremos", () => {
    expect(moveQueueIndex(0, 3, -1)).toBe(0);
    expect(moveQueueIndex(2, 3, 1)).toBe(2);
    expect(moveQueueIndex(1, 3, 1)).toBe(2);
  });

  it("encuentra la pista actual con separadores normalizados", () => {
    const windowsTracks = [
      track("C:/musica/a.mp3", "A"),
      track("C:/musica/b.mp3", "B"),
    ];
    const result = buildCalibrationQueue({
      tracks: windowsTracks,
      currentPath: "C:\\musica\\b.mp3",
    });
    expect(result.startIndex).toBe(1);
  });

  it("ventanea la cola alrededor de la pista actual", () => {
    expect(getQueueWindow(50, 100)).toEqual({ start: 44, end: 57 });
    expect(getQueueWindow(0, 100)).toEqual({ start: 0, end: 13 });
    expect(getQueueWindow(99, 100)).toEqual({ start: 87, end: 100 });
  });

  it("muestra la cola completa si cabe en la ventana", () => {
    expect(getQueueWindow(3, 5)).toEqual({ start: 0, end: 5 });
    expect(getQueueWindow(0, 0)).toEqual({ start: 0, end: 0 });
  });
});
