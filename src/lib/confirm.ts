import { isTauri } from "@tauri-apps/api/core";
import { confirm as tauriConfirm } from "@tauri-apps/plugin-dialog";

export interface ConfirmActionOptions {
  title?: string;
  kind?: "info" | "warning" | "error";
  okLabel?: string;
  cancelLabel?: string;
}

/**
 * Confirmación asíncrona compatible con Tauri y con el navegador.
 *
 * El plugin `dialog` de Tauri sustituye `window.confirm` por una función
 * asíncrona, de modo que usarlo de forma síncrona (`if (!confirm(...))`)
 * devuelve siempre un valor verdadero y la acción continúa aunque el usuario
 * pulse Cancelar. Este helper espera la respuesta real del diálogo nativo y
 * solo cae al `confirm` del navegador fuera de Tauri (tests o web).
 */
export async function confirmAction(
  message: string,
  options: ConfirmActionOptions = {}
): Promise<boolean> {
  if (!isTauri()) return window.confirm(message);

  try {
    return await tauriConfirm(message, {
      title: options.title ?? "Kumbia Tag",
      kind: options.kind ?? "warning",
      okLabel: options.okLabel ?? "Aceptar",
      cancelLabel: options.cancelLabel ?? "Cancelar",
    });
  } catch (error) {
    // Si el diálogo nativo falla, se cancela la acción destructiva en lugar de
    // continuar sin confirmación.
    console.error("No se pudo mostrar la confirmación:", error);
    return false;
  }
}
