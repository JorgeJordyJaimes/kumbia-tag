import { beforeEach, describe, expect, it } from "vitest";
import {
  resetCalibrationStore,
  useLyricsCalibrationStore,
} from "./useLyricsCalibrationStore";
import type { CalibrationSession } from "../features/lyrics-calibration/types";

const session = (): CalibrationSession => ({
  queue: [{ path: "a", title: "A", artist: "X", hasLyrics: true, durationSecs: 180 }],
  index: 0,
  track: {
    path: "a",
    filename: "a.mp3",
    format: "MP3",
    has_cover: false,
    has_lyrics: true,
  },
  lines: [{ time: 10, text: "A" }],
  mode: "sync",
  activeLineIndex: 0,
  playback: { currentTime: 0, rate: 1, loop: null },
});

describe("useLyricsCalibrationStore", () => {
  beforeEach(() => resetCalibrationStore());

  it("abre una sesión y marca dirty al editar", () => {
    useLyricsCalibrationStore.getState().open(session());
    expect(useLyricsCalibrationStore.getState().isOpen).toBe(true);
    useLyricsCalibrationStore.getState().updateLineText(0, "B");
    expect(useLyricsCalibrationStore.getState().lines[0].text).toBe("B");
    expect(useLyricsCalibrationStore.getState().dirty).toBe(true);
  });

  it("agrupa la edición de texto en un solo paso de undo", () => {
    useLyricsCalibrationStore.getState().open(session());
    const s = useLyricsCalibrationStore.getState();
    s.beginTextEdit(0);
    s.updateLineText(0, "B");
    s.updateLineText(0, "BC");
    s.commitTextEdit();
    useLyricsCalibrationStore.getState().undo();
    expect(useLyricsCalibrationStore.getState().lines[0].text).toBe("A");
  });

  it("actualiza la letra completa conservando timestamps y agrupa el undo", () => {
    const withTwo = session();
    withTwo.lines = [
      { time: 10, endTime: 12, text: "A" },
      { time: 20, text: "B" },
    ];
    useLyricsCalibrationStore.getState().open(withTwo);
    const s = useLyricsCalibrationStore.getState();

    s.beginTextEdit(-1);
    s.updateLyricsText("A corregida\nB\nNueva");
    s.updateLyricsText("A corregida\nB corregida\nNueva");
    s.commitTextEdit();

    expect(
      useLyricsCalibrationStore.getState().lines.map((line) => [
        line.time,
        line.endTime,
        line.text,
      ])
    ).toEqual([
      [10, 12, "A corregida"],
      [20, undefined, "B corregida"],
      [-1, undefined, "Nueva"],
    ]);

    useLyricsCalibrationStore.getState().undo();
    expect(useLyricsCalibrationStore.getState().lines[0].text).toBe("A");
    expect(useLyricsCalibrationStore.getState().lines[0].time).toBe(10);
  });

  it("ajusta la línea activa al acortar la letra desde el editor", () => {
    const withTwo = session();
    withTwo.lines = [
      { time: 10, text: "A" },
      { time: 20, text: "B" },
    ];
    withTwo.activeLineIndex = 1;
    useLyricsCalibrationStore.getState().open(withTwo);
    useLyricsCalibrationStore.getState().updateLyricsText("A");
    expect(useLyricsCalibrationStore.getState().activeLineIndex).toBe(0);
    useLyricsCalibrationStore.getState().updateLyricsText("");
    expect(useLyricsCalibrationStore.getState().activeLineIndex).toBe(-1);
  });

  it("no pisa tiempos existentes al marcar sin overwrite", () => {
    useLyricsCalibrationStore.getState().open(session());
    useLyricsCalibrationStore.getState().stamp(0, 30, false);
    expect(useLyricsCalibrationStore.getState().lines[0].time).toBe(10);
    useLyricsCalibrationStore.getState().stamp(0, 30, true);
    expect(useLyricsCalibrationStore.getState().lines[0].time).toBe(30);
  });

  it("limpia dirty al guardar", () => {
    useLyricsCalibrationStore.getState().open(session());
    useLyricsCalibrationStore.getState().updateLineText(0, "B");
    useLyricsCalibrationStore.getState().markSaved();
    expect(useLyricsCalibrationStore.getState().dirty).toBe(false);
  });

  it("marca el final sin tocar el inicio y lo deshace", () => {
    useLyricsCalibrationStore.getState().open(session());
    useLyricsCalibrationStore.getState().stampEnd(0, 15);
    expect(useLyricsCalibrationStore.getState().lines[0]).toMatchObject({
      time: 10,
      endTime: 15,
    });
    useLyricsCalibrationStore.getState().undo();
    expect(useLyricsCalibrationStore.getState().lines[0].endTime).toBeUndefined();
  });

  it("borra todos los timestamps de todas las líneas", () => {
    const withTwo = session();
    withTwo.lines = [
      { time: 1, endTime: 3, text: "A" },
      { time: 5, text: "B" },
    ];
    useLyricsCalibrationStore.getState().open(withTwo);
    useLyricsCalibrationStore.getState().clearAllTimestamps();
    expect(
      useLyricsCalibrationStore
        .getState()
        .lines.map((line) => [line.time, line.endTime])
    ).toEqual([
      [-1, undefined],
      [-1, undefined],
    ]);
  });
});
