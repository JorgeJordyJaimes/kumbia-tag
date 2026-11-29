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

  it("los corchetes funcionan con AltGr en layouts latinoamericanos", () => {
    expect(resolveCalibrationKey({ key: "[", ctrlKey: true, altKey: true })).toBe("nudgeBack50");
    expect(resolveCalibrationKey({ key: "]", ctrlKey: true, altKey: true })).toBe("nudgeForward50");
  });

  it("cae al code físico cuando el layout no produce corchetes", () => {
    expect(resolveCalibrationKey({ key: "÷", code: "BracketLeft" })).toBe("nudgeBack50");
    expect(resolveCalibrationKey({ key: "x", code: "BracketRight" })).toBe("nudgeForward50");
  });

  it("completa el mapa de atajos fuera de inputs", () => {
    expect(resolveCalibrationKey({ key: "z", ctrlKey: true, shiftKey: true })).toBe("redo");
    expect(resolveCalibrationKey({ key: "y", ctrlKey: true })).toBe("redo");
    expect(resolveCalibrationKey({ key: "L" })).toBe("toggleLoop");
    expect(resolveCalibrationKey({ key: "Escape" })).toBe("close");
    expect(resolveCalibrationKey({ key: "s", ctrlKey: true })).toBe("save");
    expect(resolveCalibrationKey({ key: "]", shiftKey: true })).toBe("nudgeForward200");
  });

  it("solo Enter sin modificadores confirma dentro de un input", () => {
    expect(resolveCalibrationKey({ key: "Enter", target: input })).toBe("commitAndAdvance");
    expect(resolveCalibrationKey({ key: "Enter", shiftKey: true, target: input })).toBeNull();
    expect(resolveCalibrationKey({ key: "Enter", metaKey: true, target: input })).toBeNull();
  });

  it("Ctrl+S guarda con el foco en un input", () => {
    expect(resolveCalibrationKey({ key: "s", ctrlKey: true, target: input })).toBe("save");
  });

  it("Ctrl+Enter guarda con el foco en un input", () => {
    expect(resolveCalibrationKey({ key: "Enter", ctrlKey: true, target: input })).toBe("save");
  });

  it("Ctrl+Espacio marca aunque el foco esté en un input", () => {
    expect(resolveCalibrationKey({ key: " ", ctrlKey: true, target: input })).toBe(
      "stampOverwrite",
    );
  });

  it("los corchetes quedan para la edición nativa dentro de un input", () => {
    expect(resolveCalibrationKey({ key: "]", target: input })).toBeNull();
    expect(resolveCalibrationKey({ key: "[", ctrlKey: true, altKey: true, target: input })).toBeNull();
  });
});
