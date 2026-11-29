import { describe, expect, it, vi } from "vitest";

// El módulo importa el store del reproductor, que crea su elemento de audio y
// rehidrata el volumen desde `localStorage` al evaluarse. El test solo ejercita
// una función pura, así que se sustituyen ambos globos antes de cargarlo.
vi.hoisted(() => {
  const scope = globalThis as unknown as Record<string, unknown>;

  class FakeAudio {
    src = "";
    preload = "";
    crossOrigin = "";
    currentTime = 0;
    duration = 0;
    paused = true;
    volume = 1;
    addEventListener() {}
    removeEventListener() {}
    load() {}
    pause() {}
    async play() {}
  }

  const storage = new Map<string, string>();
  scope.Audio = FakeAudio;
  scope.localStorage = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
    clear: () => storage.clear(),
    key: () => null,
    length: 0,
  };
});

import { chooseCalibrationMode, ensureCurrentTrackInQueue } from "./openCalibration";
import type { CalibrationQueueItem } from "./types";
import type { AudioMetadata } from "../../types";

describe("chooseCalibrationMode", () => {
  it("usa texto si no hay letra, sync si no hay tiempos y fine si ya los tiene", () => {
    expect(chooseCalibrationMode(null)).toBe("text");
    expect(
      chooseCalibrationMode({ synced: false, raw: "A", lines: [{ time: -1, text: "A" }] })
    ).toBe("sync");
    expect(
      chooseCalibrationMode({ synced: true, raw: "[00:01.00] A", lines: [{ time: 1, text: "A" }] })
    ).toBe("fine");
  });
});

const track = (path: string): AudioMetadata => ({
  path,
  filename: `${path}.mp3`,
  format: "MP3",
  title: path.toUpperCase(),
  artist: "Grupo",
  album_artist: "Cantante",
  has_cover: false,
  has_lyrics: true,
  duration_secs: 180,
});

const queueItem = (path: string): CalibrationQueueItem => ({
  path,
  title: path,
  artist: "",
  hasLyrics: true,
  durationSecs: 180,
});

describe("ensureCurrentTrackInQueue", () => {
  it("conserva la cola y el índice si la pista actual ya está", () => {
    const queue = [queueItem("a"), queueItem("b")];
    const result = ensureCurrentTrackInQueue(queue, 1, track("b"));

    expect(result.queue).toBe(queue);
    expect(result.startIndex).toBe(1);
  });

  it("antepone la pista actual y empieza en 0 si falta en la cola", () => {
    const queue = [queueItem("b"), queueItem("c")];
    const result = ensureCurrentTrackInQueue(queue, 0, track("a"));

    expect(result.queue.map((item) => item.path)).toEqual(["a", "b", "c"]);
    expect(result.startIndex).toBe(0);
    expect(result.queue[0]).toEqual({
      path: "a",
      title: "A",
      artist: "Cantante",
      hasLyrics: true,
      durationSecs: 180,
    });
    expect(queue).toHaveLength(2);
  });

  it("reconoce la pista actual con separadores normalizados", () => {
    const queue = [queueItem("C:/musica/b.mp3")];
    const result = ensureCurrentTrackInQueue(queue, 0, track("C:\\musica\\b.mp3"));

    expect(result.queue).toBe(queue);
    expect(result.startIndex).toBe(0);
  });

  it("no toca la cola si no hay pista actual", () => {
    const queue = [queueItem("b")];
    const result = ensureCurrentTrackInQueue(queue, 0, undefined);

    expect(result.queue).toBe(queue);
    expect(result.startIndex).toBe(0);
  });
});
