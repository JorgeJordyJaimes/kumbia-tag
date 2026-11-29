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

import { chooseCalibrationMode } from "./openCalibration";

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
