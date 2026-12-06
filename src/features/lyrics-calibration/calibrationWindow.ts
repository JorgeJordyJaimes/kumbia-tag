import { ipc, IPC_EVENTS } from "../../lib/ipc";
import type {
  CalibrationWindowSession,
} from "../../types";

/** Abre o actualiza la ventana independiente de calibración. */
export async function openCalibrationWindow(
  session: CalibrationWindowSession,
  destination: "second" | null
): Promise<void> {
  await ipc.calibration.openWindow(session, destination);
}

/** Recupera la sesión que dejó la ventana principal al abrir esta ventana. */
export async function getCalibrationWindowSession(): Promise<CalibrationWindowSession | null> {
  return ipc.calibration.getSession();
}

/** Enfoca la ventana de calibración si existe; evita una segunda sesión. */
export async function focusCalibrationWindowIfOpen(): Promise<boolean> {
  try {
    return await ipc.calibration.focusWindowIfOpen();
  } catch {
    return false;
  }
}

/** Avisa a la ventana principal de una letra guardada desde la ventana. */
export async function emitCalibrationSavedToMain(payload: {
  path: string;
  lrc: string;
}): Promise<void> {
  try {
    const { emitTo } = await import("@tauri-apps/api/event");
    await emitTo("main", IPC_EVENTS.lyricsCalibrationSaved, payload);
  } catch {
    // Fuera de Tauri no hay ventana principal que notificar.
  }
}

/** Avisa a la ventana principal de que la ventana de calibración se cerró. */
export async function emitCalibrationClosedToMain(): Promise<void> {
  try {
    const { emitTo } = await import("@tauri-apps/api/event");
    await emitTo("main", IPC_EVENTS.lyricsCalibrationClosed);
  } catch {
    // Fuera de Tauri no hay ventana principal que notificar.
  }
}

/** Cierra la ventana actual; el listener de cierre valida los cambios. */
export async function closeCurrentCalibrationWindow(): Promise<void> {
  try {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    await getCurrentWindow().close();
  } catch {
    window.close();
  }
}

/** Escucha una nueva sesión enviada por la ventana principal. */
export async function onCalibrationWindowSession(
  handler: (session: CalibrationWindowSession) => void
): Promise<() => void> {
  try {
    const { listen } = await import("@tauri-apps/api/event");
    return await listen<CalibrationWindowSession>(
      IPC_EVENTS.lyricsCalibrationSession,
      (event) => handler(event.payload)
    );
  } catch {
    return () => undefined;
  }
}

/**
 * Intercepta el cierre de la ventana. `canClose` puede ser asíncrono y
 * devuelve `false` para cancelar el cierre; el host muestra la confirmación de
 * cambios sin guardar y espera la respuesta antes de decidir.
 */
export async function onCalibrationWindowCloseRequested(
  canClose: () => boolean | Promise<boolean>
): Promise<() => void> {
  try {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    return await getCurrentWindow().onCloseRequested(async (event) => {
      if (!(await canClose())) event.preventDefault();
    });
  } catch {
    return () => undefined;
  }
}

/** `true` si hay más de un monitor disponible para abrir en la segunda pantalla. */
export async function hasSecondScreen(): Promise<boolean> {
  try {
    const { availableMonitors } = await import("@tauri-apps/api/window");
    const monitors = await availableMonitors();
    return monitors.length > 1;
  } catch {
    return false;
  }
}
