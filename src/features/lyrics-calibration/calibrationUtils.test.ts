import { describe, expect, it } from "vitest";
import { formatLinesToLrc, parseLrc, type LyricLine } from "../../services/lyricsService";
import {
  loadCalibrationLines,
  updateLineText,
  insertLineAfter,
  removeLineAt,
  stampLine,
  stampEndLine,
  nudgeLine,
  clearLineTime,
  clearAllLineTimes,
  insertMarkerAfter,
  planCloseGaps,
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

  it("reconstruye los renglones vacíos como espacios editables", () => {
    const result = loadCalibrationLines({
      synced: true,
      raw: "",
      lines: [
        { time: 1, text: "Uno", kind: "lyric" },
        { time: 5, text: "Dos", kind: "lyric", isStanzaStart: true },
      ],
    });
    expect(result.map((l) => l.text)).toEqual(["Uno", "", "Dos"]);
    expect(result[1]).toMatchObject({ time: -1, text: "" });
    expect(result[2].isStanzaStart).toBe(false);
  });

  it("conserva tiempos al editar el texto", () => {
    const original = [{ time: 1.5, text: "Viejo", kind: "lyric" as const }];
    expect(updateLineText(original, 0, "Nuevo")[0]).toMatchObject({
      time: 1.5,
      text: "Nuevo",
      kind: "lyric",
    });
  });

  it("actualiza el tipo al editar el texto de un marcador", () => {
    const marker = [{ time: 3, text: "♪", kind: "instrumental" as const }];
    expect(updateLineText(marker, 0, "♪ coro")[0]).toMatchObject({
      time: 3,
      text: "♪ coro",
      kind: "lyric",
    });
    expect(updateLineText([line(4, "Hola")], 0, "♫")[0]).toMatchObject({
      time: 4,
      text: "♫",
      kind: "note",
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

  it("pliega el ancla LRC en el final de la línea anterior", () => {
    const result = loadCalibrationLines({
      synced: true,
      raw: "[00:01.00] Uno\n[00:04.00]\n[00:05.00] Dos",
      lines: [
        { time: 1, text: "Uno", kind: "lyric" },
        { time: 4, text: "", kind: "anchor" },
        { time: 5, text: "Dos", kind: "lyric" },
      ],
    });
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ time: 1, endTime: 4, text: "Uno" });
    expect(result[1]).toMatchObject({ time: 5, text: "Dos" });
  });

  it("pliega un ancla de fin en una línea sin inicio", () => {
    const result = loadCalibrationLines({
      synced: true,
      raw: "",
      lines: [
        { time: -1, text: "A", kind: "lyric" },
        { time: 5, text: "", kind: "anchor" },
      ],
    });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ time: -1, endTime: 5, text: "A" });
  });

  it("marca inicio y final de forma independiente", () => {
    const original = [line(1, "A")];
    const withEnd = stampEndLine(original, 0, 4);
    expect(withEnd[0]).toMatchObject({ time: 1, endTime: 4 });
    expect(stampEndLine(withEnd, 0, 0.5)[0].endTime).toBe(4);
  });

  it("marca el final sin exigir un inicio", () => {
    const original = [line(-1, "A")];
    expect(stampEndLine(original, 0, 4)[0]).toMatchObject({
      time: -1,
      endTime: 4,
    });
  });

  it("deriva los inicios del flujo solo finales sin tocar la primera línea", () => {
    const original = [
      { time: 2, endTime: 4, text: "A" },
      { time: -1, endTime: 8, text: "B" },
      { time: -1, endTime: 12, text: "C" },
    ];
    const plan = planCloseGaps(original);
    expect(plan.lines.map((l) => [l.time, l.endTime])).toEqual([
      [2, 4],
      [4.02, 8],
      [8.02, 12],
    ]);
    expect(plan.changes).toHaveLength(2);
    expect(plan.changes.every((change) => change.target === "start")).toBe(true);
    expect(plan.unresolved).toEqual([]);
    expect(plan.largeGaps).toEqual([]);
  });

  it("deja la primera línea sin inicio y la informa para marcarla a mano", () => {
    const original = [
      { time: -1, endTime: 4, text: "A" },
      { time: -1, endTime: 8, text: "B" },
    ];
    const plan = planCloseGaps(original);
    expect(plan.lines.map((l) => [l.time, l.endTime])).toEqual([
      [-1, 4],
      [4.02, 8],
    ]);
    expect(plan.changes).toEqual([
      { index: 1, target: "start", from: -1, to: 4.02 },
    ]);
    expect(plan.unresolved).toEqual([0]);
  });

  it("ignora los espacios vacíos de estrofa al derivar la cadena", () => {
    const original = [
      { time: 1, endTime: 4, text: "A" },
      { time: -1, text: "" },
      { time: -1, endTime: 8, text: "B" },
    ];
    const plan = planCloseGaps(original);
    expect(plan.lines.map((l) => [l.time, l.endTime])).toEqual([
      [1, 4],
      [-1, undefined],
      [4.02, 8],
    ]);
    expect(plan.changes).toEqual([
      { index: 2, target: "start", from: -1, to: 4.02 },
    ]);
    expect(plan.unresolved).toEqual([]);
  });

  it("estira un final para cerrar un hueco pequeño ya existente", () => {
    const original = [
      { time: 1, endTime: 4, text: "A" },
      { time: 4.3, text: "B" },
    ];
    const plan = planCloseGaps(original);
    expect(plan.lines.map((l) => [l.time, l.endTime])).toEqual([
      [1, 4.28],
      [4.3, undefined],
    ]);
    expect(plan.changes).toEqual([{ index: 0, target: "end", from: 4, to: 4.28 }]);
  });

  it("deja intactos los huecos grandes y conserva el inicio existente", () => {
    const original = [
      { time: 1, endTime: 4, text: "A" },
      { time: 6, text: "B" },
    ];
    const plan = planCloseGaps(original);
    expect(plan.lines[0].endTime).toBe(4);
    expect(plan.lines[1].time).toBe(6);
    expect(plan.changes).toEqual([]);
    expect(plan.largeGaps).toEqual([1]);
  });

  it("informa las líneas que siguen con final pero sin inicio", () => {
    const original = [
      { time: 1, endTime: 4, text: "A" },
      { time: -1, endTime: 8, text: "B" },
      { time: -1, text: "C" },
    ];
    const plan = planCloseGaps(original);
    expect(plan.lines[1].time).toBe(4.02);
    // C no tiene final: no puede recibir inicio y no cuenta como final huérfano.
    expect(plan.unresolved).toEqual([]);

    const noPreviousEnd = [
      { time: 1, text: "A" },
      { time: -1, endTime: 8, text: "B" },
    ];
    expect(planCloseGaps(noPreviousEnd).unresolved).toEqual([1]);
  });

  it("no deriva un inicio que quedaría después del final de su propia línea", () => {
    const original = [
      { time: 2, endTime: 10, text: "A" },
      { time: -1, endTime: 8, text: "B" },
    ];
    const plan = planCloseGaps(original);
    expect(plan.lines[0].time).toBe(2);
    expect(plan.lines[1].time).toBe(-1);
    expect(plan.unresolved).toEqual([1]);
  });

  it("si el inicio supera al final, descarta el final", () => {
    const original = [{ time: 1, endTime: 3, text: "A" }];
    expect(stampLine(original, 0, 4, true)[0]).toMatchObject({
      time: 4,
      endTime: undefined,
    });
  });

  it("borra inicio y final de una línea y de toda la letra", () => {
    const lines = [
      { time: 1, endTime: 3, text: "A" },
      { time: 5, endTime: 8, text: "B" },
    ];
    expect(clearLineTime(lines, 0)[0]).toMatchObject({
      time: -1,
      endTime: undefined,
    });
    expect(clearAllLineTimes(lines).map((l) => [l.time, l.endTime])).toEqual([
      [-1, undefined],
      [-1, undefined],
    ]);
  });

  it("convierte un espacio vacío en un marcador sin añadir otra fila", () => {
    const original = [{ time: -1, text: "" }];
    const next = insertMarkerAfter(original, 0, "note");
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ time: -1, text: "♫", kind: "note" });
    expect(next[0].endTime).toBeUndefined();
  });

  it("convierte en el sitio un espacio que ya tiene final y conserva el final", () => {
    const original = [{ time: -1, endTime: 6, text: "" }];
    const next = insertMarkerAfter(original, 0, "instrumental");
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({
      time: -1,
      endTime: 6,
      text: "♪",
      kind: "instrumental",
    });
  });

  it("inserta debajo cuando la fila es un ancla de tiempo", () => {
    const original = [{ time: 4, text: "" }];
    const next = insertMarkerAfter(original, 0, "note");
    expect(next.map((l) => l.text)).toEqual(["", "♫"]);
    expect(next[1]).toMatchObject({ time: -1, kind: "note" });
  });

  it("conserva la identidad de las líneas no editadas al teclear", () => {
    const original = [line(1, "A"), line(2, "B"), line(3, "C")];
    const next = updateLineText(original, 1, "B2");
    expect(next[0]).toBe(original[0]);
    expect(next[2]).toBe(original[2]);
    expect(next[1]).not.toBe(original[1]);
    expect(next[1].text).toBe("B2");
  });

  it("inserta un marcador justo debajo sin asignarle tiempo", () => {
    const original = [line(1, "A"), line(2, "B")];
    const next = insertMarkerAfter(original, 0, "instrumental");
    expect(next.map((l) => l.text)).toEqual(["A", "♪", "B"]);
    expect(next.map((l) => l.time)).toEqual([1, -1, 2]);
    expect(next[1].endTime).toBeUndefined();
    expect(next[1].kind).toBe("instrumental");
    expect(original.map((l) => l.text)).toEqual(["A", "B"]);
  });

  it("conserva finales sin inicio y marcadores sin tiempo al guardar y recargar", () => {
    const original: LyricLine[] = [
      { time: -1, text: "Uno", endTime: 4 },
      { time: -1, text: "♪", kind: "instrumental" },
      { time: 9, text: "Dos", endTime: 12 },
      { time: 13, text: "Tres" },
    ];

    const reloaded = loadCalibrationLines(parseLrc(formatLinesToLrc(original), 60));
    expect(reloaded).toHaveLength(4);
    expect(reloaded[0]).toMatchObject({ time: -1, endTime: 4, text: "Uno" });
    expect(reloaded[1]).toMatchObject({
      time: -1,
      text: "♪",
      kind: "instrumental",
    });
    expect(reloaded[1].endTime).toBeUndefined();
    expect(reloaded[2]).toMatchObject({ time: 9, endTime: 12, text: "Dos" });
    expect(reloaded[3]).toMatchObject({ time: 13, text: "Tres" });
    expect(reloaded[3].endTime).toBeUndefined();
  });
});
