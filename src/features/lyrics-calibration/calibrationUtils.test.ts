import { describe, expect, it } from "vitest";
import type { LyricLine } from "../../services/lyricsService";
import {
  loadCalibrationLines,
  updateLineText,
  insertLineAfter,
  removeLineAt,
  stampLine,
  nudgeLine,
  clearLineTime,
  getNextUnmarkedIndex,
  formatCalibrationTimestamp,
} from "./calibrationUtils";

const line = (time: number, text: string): LyricLine => ({ time, text });

describe("calibrationUtils", () => {
  it("carga una letra plana sin tiempos sintéticos", () => {
    const result = loadCalibrationLines({
      synced: false,
      raw: "Uno\nDos",
      lines: [line(8, "Uno"), line(12, "Dos")],
    });
    expect(result.map((l) => l.time)).toEqual([-1, -1]);
    expect(result.map((l) => l.text)).toEqual(["Uno", "Dos"]);
  });

  it("conserva tiempos al editar el texto", () => {
    const original = [{ time: 1.5, text: "Viejo", kind: "lyric" as const }];
    expect(updateLineText(original, 0, "Nuevo")[0]).toMatchObject({
      time: 1.5,
      text: "Nuevo",
      kind: "lyric",
    });
  });

  it("Enter no pisa un tiempo existente; Marcar sí", () => {
    const original = [line(10, "A")];
    expect(stampLine(original, 0, 20, false)[0].time).toBe(10);
    expect(stampLine(original, 0, 20, true)[0].time).toBe(20);
  });

  it("inserta y elimina sin mover los tiempos de las demás", () => {
    const original = [line(1, "A"), line(2, "B")];
    const inserted = insertLineAfter(original, 0);
    expect(inserted.map((l) => l.time)).toEqual([1, -1, 2]);
    expect(removeLineAt(inserted, 1).map((l) => l.time)).toEqual([1, 2]);
  });

  it("ajusta ±ms y usa el tiempo actual si la línea no tiene tiempo", () => {
    expect(nudgeLine([line(10, "A")], 0, -0.05)[0].time).toBe(9.95);
    expect(nudgeLine([line(-1, "A")], 0, 0.2, 5)[0].time).toBe(5.2);
    expect(nudgeLine([line(-1, "A")], 0, 0.2)[0].time).toBe(-1);
  });

  it("limpia un tiempo y encuentra el siguiente sin marcar", () => {
    const lines = [line(1, "A"), line(-1, "B"), line(-1, "C")];
    expect(clearLineTime(lines, 0)[0].time).toBe(-1);
    expect(getNextUnmarkedIndex(lines, 0)).toBe(1);
    expect(getNextUnmarkedIndex(lines, 2)).toBe(-1);
  });

  it("formatea el chip de tiempo en MM:SS.cc", () => {
    expect(formatCalibrationTimestamp(83.45)).toBe("01:23.45");
    expect(formatCalibrationTimestamp(-1)).toBe("--:--.--");
  });

  it("redondea centésimas y acarrea al minuto", () => {
    expect(formatCalibrationTimestamp(1.23)).toBe("00:01.23");
    expect(formatCalibrationTimestamp(9.95)).toBe("00:09.95");
    expect(formatCalibrationTimestamp(10.05)).toBe("00:10.05");
    expect(formatCalibrationTimestamp(59.999)).toBe("01:00.00");
  });
});
