import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AudioMetadata } from "../types";
import type { LyricsResult } from "../services/lyricsService";

const { saveTracksMetadata, parseLyrics, fetchLyricsFromLrclib, updateTracksFromUpdates } =
  vi.hoisted(() => ({
    saveTracksMetadata: vi.fn(),
    parseLyrics: vi.fn(),
    fetchLyricsFromLrclib: vi.fn(),
    updateTracksFromUpdates: vi.fn(),
  }));

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
  convertFileSrc: (path: string) => path,
  isTauri: () => false,
}));

vi.mock("../lib/ipc", () => ({
  ipc: {
    tags: { saveTracksMetadata },
    lyrics: { parse: parseLyrics },
  },
}));

vi.mock("../services/lyricsService", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../services/lyricsService")>();
  return { ...actual, fetchLyricsFromLrclib };
});

vi.mock("./useLibraryStore", () => ({
  useLibraryStore: {
    getState: () => ({ updateTracksFromUpdates }),
  },
}));

const storage = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
  clear: () => storage.clear(),
  key: () => null,
  length: 0,
});
vi.stubGlobal("window", {
  setTimeout: vi.fn(() => 1),
  clearTimeout: vi.fn(),
  confirm: vi.fn(() => true),
});
vi.stubGlobal("alert", vi.fn());
vi.stubGlobal(
  "Audio",
  class FakeAudio {
    src = "";
    preload = "";
    crossOrigin = "";
    currentTime = 0;
    duration = 0;
    paused = true;
    volume = 1;
    addEventListener = vi.fn();
    removeEventListener = vi.fn();
    play = vi.fn(async () => {});
    pause = vi.fn();
    load = vi.fn();
  }
);

const track = (path: string, lyrics?: string): AudioMetadata =>
  ({
    path,
    filename: path.split(/[\\/]/).pop() || path,
    format: "MP3",
    lyrics,
    has_lyrics: Boolean(lyrics),
  } as AudioMetadata);

const result = (text = "A"): LyricsResult => ({
  synced: true,
  raw: `[00:01.00] ${text}`,
  lines: [{ time: 1, text }],
});

let usePlayerStore: typeof import("./usePlayerStore").usePlayerStore;

beforeEach(async () => {
  if (!usePlayerStore) {
    ({ usePlayerStore } = await import("./usePlayerStore"));
  }
  vi.clearAllMocks();
  storage.clear();
  vi.mocked(window.confirm).mockReturnValue(true);
  saveTracksMetadata.mockResolvedValue({
    total: 1,
    succeeded: 1,
    failed: 0,
    errors: [],
  });
  parseLyrics.mockResolvedValue(result());
  usePlayerStore.setState({
    currentTrack: null,
    lyrics: null,
    isLoadingLyrics: false,
    queue: [],
    queueIndex: 0,
    currentTime: 0,
  });
});

describe("fetchLyricsOnline — binding a la pista", () => {
  it("descarta la letra si la pista cambia durante la espera", async () => {
    const a = track("C:\\Musica\\a.mp3");
    const b = track("C:\\Musica\\b.mp3", "letra local de B");
    usePlayerStore.setState({ currentTrack: a, lyrics: null });

    let resolve!: (value: LyricsResult) => void;
    fetchLyricsFromLrclib.mockReturnValue(
      new Promise<LyricsResult>((r) => {
        resolve = r;
      })
    );

    const pending = usePlayerStore.getState().fetchLyricsOnline();
    usePlayerStore.setState({ currentTrack: b });
    resolve(result("A"));
    await pending;

    expect(saveTracksMetadata).not.toHaveBeenCalled();
    expect(usePlayerStore.getState().lyrics).toBeNull();
  });

  it("guarda en la pista consultada cuando no cambia", async () => {
    const a = track("C:\\Musica\\a.mp3");
    usePlayerStore.setState({ currentTrack: a, lyrics: null });
    fetchLyricsFromLrclib.mockResolvedValue(result("A"));

    await usePlayerStore.getState().fetchLyricsOnline();

    expect(saveTracksMetadata).toHaveBeenCalledTimes(1);
    expect(saveTracksMetadata.mock.calls[0][0]).toEqual([
      { path: a.path, lyrics: expect.any(String) },
    ]);
    expect(updateTracksFromUpdates).toHaveBeenCalledWith([
      expect.objectContaining({ path: a.path }),
    ]);
  });

  it("no reemplaza una letra local si el usuario cancela", async () => {
    const a = track("C:\\Musica\\a.mp3", "letra local");
    usePlayerStore.setState({
      currentTrack: a,
      lyrics: {
        synced: true,
        raw: "",
        lines: [{ time: 1, text: "letra local" }],
      },
    });
    vi.mocked(window.confirm).mockReturnValue(false);
    fetchLyricsFromLrclib.mockResolvedValue(result("A"));

    await usePlayerStore.getState().fetchLyricsOnline();

    expect(saveTracksMetadata).not.toHaveBeenCalled();
    expect(usePlayerStore.getState().lyrics?.lines[0].text).toBe("letra local");
  });
});

describe("saveSyncedLyrics — revalidación del destino", () => {
  it("rechaza un targetPath que no coincide con la pista activa", async () => {
    const a = track("C:\\Musica\\a.mp3");
    usePlayerStore.setState({ currentTrack: a });

    const ok = await usePlayerStore
      .getState()
      .saveSyncedLyrics([{ time: 1, text: "A" }], "C:\\Musica\\b.mp3");

    expect(ok).toBe(false);
    expect(saveTracksMetadata).not.toHaveBeenCalled();
  });

  it("revalida la pista después del parseo asíncrono", async () => {
    const a = track("C:\\Musica\\a.mp3");
    const b = track("C:\\Musica\\b.mp3");
    usePlayerStore.setState({ currentTrack: a });
    parseLyrics.mockImplementation(async () => {
      usePlayerStore.setState({ currentTrack: b });
      return result("A");
    });

    const ok = await usePlayerStore
      .getState()
      .saveSyncedLyrics([{ time: 1, text: "A" }], a.path);

    expect(ok).toBe(false);
    expect(saveTracksMetadata).not.toHaveBeenCalled();
  });
});
