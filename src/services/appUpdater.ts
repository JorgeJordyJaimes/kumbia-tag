import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";

/**
 * Actualizaciones automáticas de la app (Tauri Updater).
 *
 * El endpoint y la llave pública viven en `tauri.conf.json`
 * (`plugins.updater`); cada versión publicada en GitHub Releases incluye el
 * instalador firmado y su `latest.json`. En desarrollo no se comprueba nada:
 * el binario dev no es un paquete instalable.
 */

export interface AppUpdateInfo {
  version: string;
  currentVersion: string;
  notes: string | null;
  date: string | null;
}

/** Compara versiones `x.y.z` (tolera prefijo `v`); inválidas → `false`. */
export function isNewerVersion(candidate: string, current: string): boolean {
  const parse = (value: string): number[] | null => {
    const parts = value
      .trim()
      .replace(/^v/i, "")
      .split(".")
      .map((part) => Number.parseInt(part, 10));
    if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) {
      return null;
    }
    return parts;
  };

  const next = parse(candidate);
  const now = parse(current);
  if (!next || !now) return false;

  for (let i = 0; i < 3; i++) {
    if (next[i] !== now[i]) return next[i] > now[i];
  }
  return false;
}

let pendingUpdate: Update | null = null;

function toInfo(update: Update): AppUpdateInfo {
  return {
    version: update.version,
    currentVersion: update.currentVersion,
    notes: update.body ?? null,
    date: update.date ?? null,
  };
}

/**
 * Busca una versión nueva en el endpoint configurado.
 * Devuelve `null` si no hay nada que actualizar (o en desarrollo).
 * La actualización encontrada queda pendiente para `instalarActualizacion`.
 */
export async function buscarActualizacion(): Promise<AppUpdateInfo | null> {
  if (import.meta.env.DEV) return null;

  const update = await check({ timeout: 15000 });
  pendingUpdate = update;
  return update ? toInfo(update) : null;
}

/**
 * Descarga e instala la actualización pendiente, reportando el porcentaje.
 * Al terminar intenta reiniciar la app (en Windows el propio instalador
 * cierra el proceso; si ya salió, no hay nada que reiniciar).
 */
export async function instalarActualizacion(
  onProgress?: (percent: number) => void
): Promise<void> {
  if (!pendingUpdate) throw new Error("No hay ninguna actualización pendiente");

  let total = 0;
  let downloaded = 0;
  await pendingUpdate.downloadAndInstall((event) => {
    if (event.event === "Started") {
      total = event.data.contentLength ?? 0;
      downloaded = 0;
    } else if (event.event === "Progress") {
      downloaded += event.data.chunkLength;
      if (total > 0) {
        onProgress?.(Math.min(100, Math.round((downloaded / total) * 100)));
      }
    } else if (event.event === "Finished") {
      onProgress?.(100);
    }
  });

  pendingUpdate = null;
  try {
    await relaunch();
  } catch {
    // En Windows el instalador ya cerró el proceso: la próxima apertura
    // levantará la versión nueva igualmente.
  }
}
