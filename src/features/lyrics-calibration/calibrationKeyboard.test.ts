import { describe, expect, it } from "vitest";
import { isTextInputTarget, resolveCalibrationKey } from "./calibrationKeyboard";

const input = { tagName: "INPUT" } as unknown as EventTarget;

describe("calibrationKeyboard", () => {
  it("no captura Espacio dentro de un input", () => {
    expect(isTextInputTarget(input)).toBe(true);
    expect(resolveCalibrationKey({ key: " ", target: input })).toBeNull();
  });

  it("F2 marca aunque el foco esté en un input", () => {
    expect(resolveCalibrationKey({ key: "F2", target: input })).toBe("stampOverwrite");
  });

  it("Ctrl+Z dentro de un input es el nativo", () => {
    expect(resolveCalibrationKey({ key: "z", ctrlKey: true, target: input })).toBeNull();
  });

  it("fuera de un input, Ctrl+Z es undo de sesión", () => {
    expect(resolveCalibrationKey({ key: "z", ctrlKey: true })).toBe("undo");
  });

  it("mapea Espacio, Enter, guardar y ajustes", () => {
    expect(resolveCalibrationKey({ key: " " })).toBe("playPause");
    expect(resolveCalibrationKey({ key: "Enter" })).toBe("commitAndAdvance");
    expect(resolveCalibrationKey({ key: "Enter", ctrlKey: true })).toBe("save");
    expect(resolveCalibrationKey({ key: "[" })).toBe("nudgeBack50");
    expect(resolveCalibrationKey({ key: "]", shiftKey: true })).toBe("nudgeForward200");
  });
});
