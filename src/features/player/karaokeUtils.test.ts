import { describe, expect, it } from "vitest";
import {
  findEndAnchorIndex,
  formatArchiveTimestamp,
  formatMmSsCc,
  getInstrumentalBarScale,
  getInstrumentalTimelineState,
  getLineEndInfos,
  getSegmentFill,
  getWipeProgress,
  LINE_END_MARGIN,
  MAX_WIPE_SECONDS,
  parseTimestampInput,
  resolveEndTarget,
  splitWipeSegments,
} from "./karaokeUtils";
import type { LyricLine } from "../../services/lyricsService";
import { parseLrc } from "../../services/lyricsService";

const line = (
  time: number,
  text: string,
  kind?: LyricLine["kind"]
): LyricLine => ({ time, text, kind });

describe("formatMmSsCc", () => {
  it("formatea segundos como MM:SS.cc", () => {
    expect(formatMmSsCc(0)).toBe("00:00.00");
    expect(formatMmSsCc(65.5)).toBe("01:05.50");
    expect(formatMmSsCc(3599.5)).toBe("59:59.50");
  });

  it("devuelve el marcador vacío para valores inválidos", () => {
    expect(formatMmSsCc(-1)).toBe("--:--.--");
    expect(formatMmSsCc(Number.NaN)).toBe("--:--.--");
  });
});

describe("formatArchiveTimestamp", () => {
  it("formatea segundos como MM:SS", () => {
    expect(formatArchiveTimestamp(0)).toBe("00:00");
    expect(formatArchiveTimestamp(65)).toBe("01:05");
    expect(formatArchiveTimestamp(3599)).toBe("59:59");
  });

  it("devuelve el marcador vacío para valores inválidos", () => {
    expect(formatArchiveTimestamp(-1)).toBe("--:--");
    expect(formatArchiveTimestamp(Number.NaN)).toBe("--:--");
  });
});

describe("getInstrumentalBarScale", () => {
  it("va de llena a vacía entre inicio y fin", () => {
    expect(getInstrumentalBarScale(10, 10, 20)).toBe(1);
    expect(getInstrumentalBarScale(15, 10, 20)).toBe(0.5);
    expect(getInstrumentalBarScale(20, 10, 20)).toBe(0);
  });

  it("se mantiene acotada antes y después del pasaje", () => {
    expect(getInstrumentalBarScale(5, 10, 20)).toBe(1);
    expect(getInstrumentalBarScale(25, 10, 20)).toBe(0);
  });
});

describe("getInstrumentalTimelineState", () => {
  it("no muestra cuenta fuera de los últimos tres segundos", () => {
    const state = getInstrumentalTimelineState(12, 10, 20);
    expect(state.progress).toBeCloseTo(0.2);
    expect(state.barScale).toBeCloseTo(0.8);
    expect(state.remaining).toBe(8);
    expect(state.showCountdown).toBe(false);
    expect(state.remainingLabel).toBe("8 s");
  });

  it("muestra la cuenta y los puntos en los últimos tres segundos", () => {
    const state = getInstrumentalTimelineState(18, 10, 20);
    expect(state.remaining).toBe(2);
    expect(state.showCountdown).toBe(true);
    expect(state.filledDots).toBe(2);
    expect(state.countdownLabel).toBe(2);
  });

  it("drena puntos y etiqueta con el mismo reloj en el último segundo", () => {
    const state = getInstrumentalTimelineState(19.2, 10, 20);
    expect(state.showCountdown).toBe(true);
    expect(state.filledDots).toBe(1);
    expect(state.countdownLabel).toBe(1);
    expect(state.remainingLabel).toBe("1 s");
  });

  it("no muestra cuenta en pasajes de menos de cuatro segundos", () => {
    const state = getInstrumentalTimelineState(12, 10, 13);
    expect(state.showCountdown).toBe(false);
  });

  it("cierra la cuenta al llegar al final", () => {
    const state = getInstrumentalTimelineState(20, 10, 20);
    expect(state.remaining).toBe(0);
    expect(state.showCountdown).toBe(false);
  });
});

describe("splitWipeSegments", () => {
  it("separa palabras y espacios conservando sus índices", () => {
    const segments = splitWipeSegments("Hola  mundo");
    expect(segments).toHaveLength(3);
    expect(segments[0]).toMatchObject({
      text: "Hola",
      start: 0,
      end: 4,
      isSpace: false,
    });
    expect(segments[1]).toMatchObject({
      text: "  ",
      start: 4,
      end: 6,
      isSpace: true,
    });
    expect(segments[2]).toMatchObject({
      text: "mundo",
      start: 6,
      end: 11,
      isSpace: false,
    });
  });

  it("devuelve una lista vacía para un texto vacío", () => {
    expect(splitWipeSegments("")).toEqual([]);
  });
});

describe("getWipeProgress", () => {
  it("avanza de 0 a 1 entre inicio y fin", () => {
    expect(getWipeProgress(10, 10, 20)).toBe(0);
    expect(getWipeProgress(15, 10, 20)).toBe(0.5);
    expect(getWipeProgress(20, 10, 20)).toBe(1);
  });

  it("se mantiene acotado antes y después del verso", () => {
    expect(getWipeProgress(5, 10, 20)).toBe(0);
    expect(getWipeProgress(25, 10, 20)).toBe(1);
  });

  it("respeta el fin recibido aunque el silencio sea largo", () => {
    expect(getWipeProgress(25, 10, 40)).toBe(0.5);
    expect(getWipeProgress(40, 10, 40)).toBe(1);
  });

  it("usa el tope solo cuando no hay fin válido", () => {
    expect(getWipeProgress(10 + MAX_WIPE_SECONDS / 2, 10, null)).toBe(0.5);
    expect(getWipeProgress(10 + MAX_WIPE_SECONDS, 10, 9)).toBe(1);
  });

  it("no pinta líneas sin tiempo", () => {
    expect(getWipeProgress(30, -1, 40)).toBe(0);
  });
});

describe("getSegmentFill", () => {
  const segment = { start: 5, end: 10, isSpace: false };

  it("devuelve 0 antes de alcanzar la palabra", () => {
    expect(getSegmentFill(0, segment, 20)).toBe(0);
  });

  it("pinta la fracción correspondiente dentro de la palabra", () => {
    expect(getSegmentFill(0.35, segment, 20)).toBe(0.4);
  });

  it("devuelve 1 cuando la palabra ya quedó atrás", () => {
    expect(getSegmentFill(0.75, segment, 20)).toBe(1);
  });

  it("ignora los espacios", () => {
    expect(
      getSegmentFill(0.5, { start: 0, end: 3, isSpace: true }, 10)
    ).toBe(0);
  });
});

describe("parseTimestampInput", () => {
  it("acepta MM:SS.cc y segundos", () => {
    expect(parseTimestampInput("01:23.45")).toBe(83.45);
    expect(parseTimestampInput("01:23,45")).toBe(83.45);
    expect(parseTimestampInput("83.4")).toBe(83.4);
    expect(parseTimestampInput(" 12 ")).toBe(12);
  });

  it("devuelve -1 para entradas inválidas", () => {
    expect(parseTimestampInput("")).toBe(-1);
    expect(parseTimestampInput("abc")).toBe(-1);
    expect(parseTimestampInput("01:xx")).toBe(-1);
    expect(parseTimestampInput("01:02:03")).toBe(-1);
  });
});

describe("findEndAnchorIndex", () => {
  it("encuentra el ancla inmediatamente posterior", () => {
    const lines = [line(10, "Hola"), line(14, "", "anchor"), line(18, "Mundo")];
    expect(findEndAnchorIndex(lines, 0)).toBe(1);
  });

  it("ignora un ancla anterior o con el mismo tiempo", () => {
    const lines = [line(10, "Hola"), line(9, "", "anchor"), line(15, "", "anchor")];
    expect(findEndAnchorIndex(lines, 0)).toBe(2);
    expect(findEndAnchorIndex([line(10, "Hola"), line(10, "", "anchor")], 0)).toBe(
      -1
    );
  });

  it("no cruza a la siguiente línea cantada", () => {
    const lines = [line(10, "Hola"), line(12, "Mundo"), line(14, "", "anchor")];
    expect(findEndAnchorIndex(lines, 0)).toBe(-1);
  });
});

describe("resolveEndTarget", () => {
  const lines = [
    line(10, "Uno"),
    line(14, "", "anchor"),
    line(20, "Dos"),
    line(24, "♪", "instrumental"),
    line(30, "♫", "note"),
    line(-1, "Sin tiempo"),
  ];

  it("prefiere el verso que suena", () => {
    expect(resolveEndTarget(lines, 2, 0)).toBe(2);
  });

  it("cae al verso seleccionado si el activo es un marcador", () => {
    expect(resolveEndTarget(lines, 1, 0)).toBe(0);
    expect(resolveEndTarget(lines, 3, 2)).toBe(2);
    expect(resolveEndTarget(lines, 4, 0)).toBe(0);
  });

  it("devuelve -1 si no hay un verso válido", () => {
    expect(resolveEndTarget(lines, -1, null)).toBe(-1);
    expect(resolveEndTarget(lines, 5, null)).toBe(-1);
    expect(resolveEndTarget([], 0, 0)).toBe(-1);
  });
});

describe("getLineEndInfos", () => {
  it("usa la siguiente línea menos el margen cuando no hay ancla", () => {
    const infos = getLineEndInfos([
      line(10, "Uno"),
      line(14, "Dos"),
    ]);
    expect(infos[0].source).toBe("auto");
    expect(infos[0].next).toBe(14);
    expect(infos[0].end).toBeCloseTo(14 - LINE_END_MARGIN);
    expect(infos[1].end).toBe(14 + MAX_WIPE_SECONDS);
  });

  it("prioriza el ancla manual sobre el fin automático", () => {
    const infos = getLineEndInfos([
      line(10, "Uno"),
      line(12, "", "anchor"),
      line(20, "Dos"),
    ]);
    expect(infos[0]).toMatchObject({ source: "manual", end: 12, next: 20 });
  });

  it("acepta un ancla igual al inicio de la siguiente línea", () => {
    const infos = getLineEndInfos([
      line(10, "Uno"),
      line(20, "", "anchor"),
      line(20, "Dos"),
    ]);
    expect(infos[0]).toMatchObject({ source: "manual", end: 20 });
  });

  it("usa la duración para el último verso", () => {
    const infos = getLineEndInfos([line(10, "Uno")], 180);
    expect(infos[0]).toMatchObject({ source: "duration", end: 180 });
  });

  it("no resuelve fin para anclas ni líneas sin tiempo", () => {
    const infos = getLineEndInfos([
      line(-1, "Sin tiempo"),
      line(10, "", "anchor"),
    ]);
    expect(infos[0]).toMatchObject({ source: "none", end: null });
    expect(infos[1]).toMatchObject({ source: "none", end: null });
  });

  it("respeta el instrumental como siguiente línea", () => {
    const infos = getLineEndInfos([
      line(10, "Uno"),
      line(16, "♪", "instrumental"),
      line(30, "Dos"),
    ]);
    expect(infos[0].end).toBeCloseTo(16 - LINE_END_MARGIN);
  });

  it("lee el ancla de un LRC parseado como fin manual", () => {
    const parsed = parseLrc(
      ["[00:10.00] Uno", "[00:14.00]", "[00:30.00] Dos"].join("\n")
    );
    const infos = getLineEndInfos(parsed.lines, 180);
    expect(infos[0]).toMatchObject({ source: "manual", end: 14 });
    expect(infos[2]).toMatchObject({ source: "duration", end: 180 });
  });
});
