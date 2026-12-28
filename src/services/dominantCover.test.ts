import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AudioMetadata } from "../types";

const { readDominantCoverThumbnail } = vi.hoisted(() => ({
  readDominantCoverThumbnail: vi.fn(),
}));

vi.mock("../lib/ipc", () => ({
  ipc: { tags: { readDominantCoverThumbnail } },
}));

import {
  clearDominantCoverCache,
  getCachedDominantCoverThumbnail,
  getDominantCoverThumbnail,
  hasCoverCandidates,
  selectCoverCandidatePaths,
} from "./dominantCover";

function track(path: string, overrides: Partial<AudioMetadata> = {}): AudioMetadata {
  return {
    path,
    filename: path.split("/").pop() || path,
    format: "MP3",
    has_cover: true,
    ...overrides,
  };
}

describe("dominantCover", () => {
  beforeEach(() => {
    clearDominantCoverCache();
    readDominantCoverThumbnail.mockReset();
  });

  it("selecciona rutas únicas de pistas con carátula o base64", () => {
    const tracks = [
      track("C:/a.mp3"),
      track("C:/b.mp3", { has_cover: false, cover_base64: "abc" }),
      track("C:/a.mp3"),
      track("C:/c.mp3", { has_cover: false }),
    ];

    expect(hasCoverCandidates(tracks)).toBe(true);
    expect(selectCoverCandidatePaths(tracks)).toEqual(["C:/a.mp3", "C:/b.mp3"]);
    expect(hasCoverCandidates([track("C:/d.mp3", { has_cover: false })])).toBe(false);
  });

  it("no invoca al backend si ninguna pista tiene carátula", async () => {
    expect(
      await getDominantCoverThumbnail([track("C:/a.mp3", { has_cover: false })])
    ).toBeNull();
    expect(readDominantCoverThumbnail).not.toHaveBeenCalled();
  });

  it("deduplica peticiones, cachea el resultado y acepta el mismo conjunto en otro orden", async () => {
    readDominantCoverThumbnail.mockResolvedValue("BASE64");
    const first = [track("C:/b.mp3"), track("C:/a.mp3")];
    const second = [track("C:/a.mp3"), track("C:/b.mp3")];

    const [one, two] = await Promise.all([
      getDominantCoverThumbnail(first),
      getDominantCoverThumbnail(second),
    ]);
    expect(one).toBe("BASE64");
    expect(two).toBe("BASE64");
    expect(readDominantCoverThumbnail).toHaveBeenCalledTimes(1);
    expect(getCachedDominantCoverThumbnail(first)).toBe("BASE64");

    expect(await getDominantCoverThumbnail(first)).toBe("BASE64");
    expect(readDominantCoverThumbnail).toHaveBeenCalledTimes(1);
  });

  it("cae a null y lo cachea si el backend falla", async () => {
    readDominantCoverThumbnail.mockRejectedValue(new Error("fallo"));
    const tracks = [track("C:/a.mp3")];

    expect(await getDominantCoverThumbnail(tracks)).toBeNull();
    expect(getCachedDominantCoverThumbnail(tracks)).toBeNull();
    expect(await getDominantCoverThumbnail(tracks)).toBeNull();
    expect(readDominantCoverThumbnail).toHaveBeenCalledTimes(1);
  });
});
