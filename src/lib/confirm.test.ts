import { beforeEach, describe, expect, it, vi } from "vitest";

const { isTauri, tauriConfirm } = vi.hoisted(() => ({
  isTauri: vi.fn(),
  tauriConfirm: vi.fn(),
}));

vi.mock("@tauri-apps/api/core", () => ({ isTauri }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ confirm: tauriConfirm }));

import { confirmAction } from "./confirm";

const browserConfirm = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("window", { confirm: browserConfirm });
});

describe("confirmAction", () => {
  it("usa window.confirm fuera de Tauri", async () => {
    isTauri.mockReturnValue(false);
    browserConfirm.mockReturnValue(false);

    await expect(confirmAction("¿Seguir?")).resolves.toBe(false);

    expect(browserConfirm).toHaveBeenCalledWith("¿Seguir?");
    expect(tauriConfirm).not.toHaveBeenCalled();
  });

  it("espera el diálogo nativo dentro de Tauri", async () => {
    isTauri.mockReturnValue(true);
    tauriConfirm.mockResolvedValue(true);

    await expect(
      confirmAction("¿Seguir?", { title: "Kumbia", kind: "warning" })
    ).resolves.toBe(true);

    expect(browserConfirm).not.toHaveBeenCalled();
    expect(tauriConfirm).toHaveBeenCalledWith(
      "¿Seguir?",
      expect.objectContaining({ title: "Kumbia", kind: "warning" })
    );
  });

  it("cancela la acción si el diálogo nativo falla", async () => {
    isTauri.mockReturnValue(true);
    tauriConfirm.mockRejectedValue(new Error("diálogo no disponible"));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(confirmAction("¿Seguir?")).resolves.toBe(false);

    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
