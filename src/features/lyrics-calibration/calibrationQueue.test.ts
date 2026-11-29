import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import { buildCalibrationQueue, moveQueueIndex } from "./calibrationQueue";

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
});
