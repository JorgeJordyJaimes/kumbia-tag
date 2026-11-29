import { beforeEach, describe, expect, it, vi } from "vitest";
import { ipc } from "../lib/ipc";
import { saveLyricsForTrack } from "./lyricsPersistence";

vi.mock("../lib/ipc", () => ({
  ipc: { tags: { saveTracksMetadata: vi.fn() } },
}));

describe("saveLyricsForTrack", () => {
  beforeEach(() => {
    vi.mocked(ipc.tags.saveTracksMetadata).mockReset();
  });

  it("formatea el LRC y guarda en la pista indicada", async () => {
    vi.mocked(ipc.tags.saveTracksMetadata).mockResolvedValue({
      total: 1,
      succeeded: 1,
      failed: 0,
      errors: [],
    });
    const result = await saveLyricsForTrack("/musica/a.mp3", [
      { time: 1, text: "Hola" },
      { time: 2.5, text: "Mundo" },
    ]);
    expect(result.ok).toBe(true);
    expect(result.lrc).toBe("[00:01.00] Hola\n[00:02.50] Mundo");
    expect(ipc.tags.saveTracksMetadata).toHaveBeenCalledWith([
      { path: "/musica/a.mp3", lyrics: "[00:01.00] Hola\n[00:02.50] Mundo" },
    ]);
  });

  it("no escribe si la letra está vacía", async () => {
    const result = await saveLyricsForTrack("/musica/a.mp3", []);
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
    expect(ipc.tags.saveTracksMetadata).not.toHaveBeenCalled();
  });

  it("devuelve error si el reporte marca fallos por archivo", async () => {
    vi.mocked(ipc.tags.saveTracksMetadata).mockResolvedValue({
      total: 1,
      succeeded: 0,
      failed: 1,
      errors: [{ path: "/musica/a.mp3", error: "solo lectura" }],
    });
    const result = await saveLyricsForTrack("/musica/a.mp3", [
      { time: 1, text: "Hola" },
    ]);
    expect(result.ok).toBe(false);
    expect(result.error).toContain("solo lectura");
  });

  it("devuelve error si el guardado falla", async () => {
    vi.mocked(ipc.tags.saveTracksMetadata).mockRejectedValue(new Error("solo lectura"));
    const result = await saveLyricsForTrack("/musica/a.mp3", [{ time: 1, text: "Hola" }]);
    expect(result.ok).toBe(false);
    expect(result.error).toContain("solo lectura");
  });
});
