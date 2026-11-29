import { describe, expect, it, vi } from "vitest";
import { emitCalibrationSaved, onCalibrationSaved } from "./calibrationEvents";

describe("calibrationEvents", () => {
  it("emite y escucha el guardado", () => {
    const handler = vi.fn();
    const off = onCalibrationSaved(handler);
    emitCalibrationSaved({ path: "/a.mp3", lrc: "[00:01.00] A" });
    expect(handler).toHaveBeenCalledWith({ path: "/a.mp3", lrc: "[00:01.00] A" });
    off();
  });
});
