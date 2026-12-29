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

/** Convierte marcas markdown sencillas a texto plano legible en el diálogo. */
function cleanMarkdownInline(raw: string): string {
  let text = raw
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label: string, url: string) =>
      label.trim() === url.trim() ? label : `${label} (${url})`
    )
    .replace(/`([^`]+)`/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/(^|[\s(])([*_])(?=\S)(.+?)(?<=\S)\2(?=$|[\s).,;:!?])/g, "$1$3")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  text = text.replace(/[ \t]{2,}/g, " ").trim();
  return text;
}

/**
 * Convierte las notas markdown de una Release (`latest.json`) en texto plano
 * legible para el diálogo nativo de actualización: sin `#`, `**`, backticks,
 * viñetas markdown ni emojis; encabezados en mayúsculas y viñetas `•`.
 */
export function formatearNotasActualizacion(
  notes?: string | null
): string {
  if (!notes) return "";

  const out: string[] = [];
  const pushBlank = () => {
    if (out.length > 0 && out[out.length - 1] !== "") out.push("");
  };

  for (const rawLine of notes.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      pushBlank();
      continue;
    }

    // Líneas horizontales markdown (---, ***, ___)
    if (/^([-*_])(\s*\1){2,}$/.test(trimmed)) continue;

    const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const title = cleanMarkdownInline(heading[2]).replace(/[:：]\s*$/, "");
      if (!title) continue;
      // El diálogo ya muestra "Está disponible la versión vX": no repetir el título.
      if (
        level <= 2 &&
        /^kumbia\s*tag(?:\s+v?\d+(?:\.\d+)*)?$/i.test(title)
      ) {
        continue;
      }
      pushBlank();
      out.push(title.toLocaleUpperCase("es"));
      out.push("");
      continue;
    }

    const bullet = line.match(/^(\s*)[-*+]\s+(.*)$/);
    if (bullet) {
      const indent = bullet[1].length >= 2 ? "  " : "";
      const text = cleanMarkdownInline(
        bullet[2].replace(/^\[[ xX]\]\s*/, "")
      );
      if (!text) continue;
      // Evitar viñeta pegada al encabezado o al párrafo anterior sin salto.
      if (out.length > 0 && out[out.length - 1] !== "" && !out[out.length - 1].startsWith(indent + "• ")) {
        const last = out[out.length - 1];
        if (last === last.toLocaleUpperCase("es") && /[A-ZÁÉÍÓÚÑ]/.test(last) && !/[.:]$/.test(last)) {
          out.push("");
        }
      }
      out.push(`${indent}• ${text}`);
      continue;
    }

    const text = cleanMarkdownInline(trimmed.replace(/^>\s?/, ""));
    if (text) out.push(text);
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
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
