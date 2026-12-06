import { ipc } from "../lib/ipc";
import { formatTimeMmSsCc } from "../lib/timeFormat";

export type LyricLineKind = "lyric" | "instrumental" | "note" | "anchor";

export interface LyricLine {
  time: number; // in seconds (-1 for plain un-timed lines)
  /** Fin opcional en segundos; se serializa como una línea ancla `[mm:ss.cc]`. */
  endTime?: number;
  text: string;
  isStanzaStart?: boolean;
  kind?: LyricLineKind;
}

/** Clasifica el texto de una línea: los símbolos son marcadores explícitos. */
export function classifyLyricText(text: string): LyricLineKind {
  const trimmed = text.trim();
  if (trimmed === "♪") return "instrumental";
  if (trimmed === "♫") return "note";
  return "lyric";
}

export function isAnchorLine(line: LyricLine): boolean {
  return line.kind === "anchor" || (line.time >= 0 && line.text.trim() === "");
}

export function isInstrumentalLine(line: LyricLine): boolean {
  return line.kind === "instrumental" || line.text.trim() === "♪";
}

export function isNoteLine(line: LyricLine): boolean {
  return line.kind === "note" || line.text.trim() === "♫";
}

export interface LyricsResult {
  synced: boolean;
  lines: LyricLine[];
  raw: string;
}

/**
 * Parses LRC format or plain text lyrics into an array of timed lyric lines.
 * Supports standard and non-standard timestamps:
 * [00:12.45], [00:12,45], [00:12:45], [00:12], [01:00:12.45]
 * Preserves exact line-by-line document order. If lines are split or added without timestamps,
 * they are preserved with time: -1 rather than discarded.
 * If no timestamps are present in the entire text (plain lyrics), interpolates times along trackDuration.
 */
export function parseLrc(content: string, trackDuration?: number): LyricsResult {
  if (!content || !content.trim()) {
    return { synced: false, lines: [], raw: "" };
  }

  const rawLines = content.split(/\r?\n/);
  const resultLines: LyricLine[] = [];
  const timeRegex = /\[(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.:,](\d{1,3}))?\]/g;
  let hasValidTimestamps = false;
  let pendingStanzaBreak = false;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (resultLines.length > 0) {
        pendingStanzaBreak = true;
      }
      continue;
    }

    // Ignore metadata headers like [ar:Artist], [ti:Title], [al:Album], [by:Creator], etc.
    if (/^\[[a-zA-Z]{2,8}:/i.test(trimmed)) {
      continue;
    }

    const matches = Array.from(trimmed.matchAll(timeRegex));
    if (matches.length > 0) {
      hasValidTimestamps = true;
      const text = trimmed.replace(timeRegex, "").trim();
      const kind: LyricLineKind =
        text === "" ? "anchor" : classifyLyricText(text);
      let stanzaStart = kind === "anchor" ? false : pendingStanzaBreak;

      for (const m of matches) {
        const hours = m[1] ? parseInt(m[1], 10) : 0;
        const minutes = parseInt(m[2], 10);
        const seconds = parseInt(m[3], 10);
        const millisStr = m[4] || "0";
        const millis = parseFloat(`0.${millisStr}`);
        const totalSeconds = parseFloat((hours * 3600 + minutes * 60 + seconds + millis).toFixed(2));

        resultLines.push({
          time: totalSeconds,
          text,
          isStanzaStart: stanzaStart,
          kind,
        });
        stanzaStart = false;
      }

      // Un ancla de tiempo no consume el corte de estrofa pendiente: el
      // siguiente verso cantado es el que debe abrir la estrofa.
      if (kind !== "anchor") {
        pendingStanzaBreak = false;
      }
    } else {
      // Line without timestamp (e.g. verse added or split post-sync)
      resultLines.push({
        time: -1,
        text: trimmed,
        isStanzaStart: pendingStanzaBreak,
        kind: classifyLyricText(trimmed),
      });
      pendingStanzaBreak = false;
    }
  }

  if (resultLines.length === 0) {
    return { synced: false, lines: [], raw: content };
  }

  // Caso 1: Si no hay ningún timestamp en toda la canción (letra plana sin sincronizar)
  if (!hasValidTimestamps) {
    const dur = trackDuration && trackDuration > 0 ? trackDuration : 180;
    const intro = Math.min(8, dur * 0.05);
    const outro = Math.min(8, dur * 0.05);
    const vocalDuration = Math.max(1, dur - intro - outro);
    const step = resultLines.length > 0 ? vocalDuration / resultLines.length : 1;

    const fallbackLines: LyricLine[] = resultLines.map((l, i) => ({
      time: parseFloat((intro + i * step).toFixed(2)),
      text: l.text,
      isStanzaStart: l.isStanzaStart,
      kind: l.kind,
    }));

    return {
      synced: false,
      lines: fallbackLines,
      raw: content,
    };
  }

  // Caso 2: Total o parcialmente sincronizada. Preserva el orden secuencial del documento.
  return {
    synced: true,
    lines: resultLines,
    raw: content,
  };
}

/**
 * Intenta parsear la letra en el núcleo nativo de Rust. Si el IPC no está
 * disponible (tests, navegador) o el comando falla, cae al parser TypeScript.
 * El render del karaoke no cambia: sigue siendo DOM + CSS.
 */
export async function parseLrcNative(
  content: string,
  trackDuration?: number
): Promise<LyricsResult> {
  try {
    return await ipc.lyrics.parse(content, trackDuration);
  } catch {
    return parseLrc(content, trackDuration);
  }
}

/**
 * Finds the currently active lyric line index with millisecond precision
 * and customizable visual anticipation offset (default 150ms).
 * Correctly handles lines with time: -1 (un-timed lines do not trigger activation).
 */
export function findActiveLineIndex(
  lines: LyricLine[],
  currentTime: number,
  offsetSec = 0.15
): number {
  if (!lines || lines.length === 0) return -1;
  const adjustedTime = currentTime + offsetSec;

  let activeIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (isAnchorLine(line)) continue;
    if (line.time >= 0 && line.time <= adjustedTime) {
      activeIndex = i;
    }
  }
  return activeIndex;
}

/**
 * Formats an array of LyricLine objects into standard LRC file format text.
 * Preserves un-timed lines (time < 0) as plain text without falsifying timestamps.
 */
export function formatLinesToLrc(lines: LyricLine[]): string {
  const parts: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (i > 0 && l.isStanzaStart) {
      parts.push(""); // Línea en blanco separadora de estrofas
    }

    const endTime =
      typeof l.endTime === "number" && Number.isFinite(l.endTime)
        ? l.endTime
        : null;

    if (typeof l.time !== "number" || l.time < 0 || isNaN(l.time)) {
      // Trabajo en progreso: una línea puede tener final sin inicio. Se guarda
      // el texto y, después, el ancla de fin; al cargar se vuelve a asociar.
      // Sin texto no hay a qué asociar el ancla (se pegaría a la línea
      // anterior), así que se conserva el renglón en blanco sin ese final.
      parts.push(l.text);
      if (l.text.trim() !== "" && endTime !== null && endTime >= 0) {
        parts.push(`[${formatTimeMmSsCc(endTime)}]`);
      }
    } else {
      const totalSec = Math.max(0, l.time);
      const tag = `[${formatTimeMmSsCc(totalSec)}]`;
      if (isAnchorLine(l) || l.text.trim() === "") {
        parts.push(tag);
      } else {
        parts.push(`${tag} ${l.text}`);
        // El fin de una línea se guarda como un ancla inmediatamente después,
        // que es el formato que ya entiende el parser y el visor de karaoke.
        if (endTime !== null && endTime >= totalSec) {
          parts.push(`[${formatTimeMmSsCc(Math.max(0, endTime))}]`);
        }
      }
    }
  }
  return parts.join("\n");
}

/**
 * Tope de la letra remota aceptada. Una letra normal ronda 2-8 KB; 64 KB deja
 * margen para temas largos sin permitir que una respuesta remota amplifique la
 * cardinalidad del parser ni el tamaño de la etiqueta.
 */
export const MAX_REMOTE_LYRICS_CHARS = 64 * 1024;

/** Tope del cuerpo JSON de LRCLIB (2 MB). */
export const MAX_REMOTE_JSON_BYTES = 2 * 1024 * 1024;

export function isRemoteLyricsWithinLimit(text: string): boolean {
  return text.length <= MAX_REMOTE_LYRICS_CHARS;
}

/**
 * Lee un cuerpo JSON con tope de bytes, `Content-Type` validado y corte durante
 * la lectura del stream. Evita que `res.json()` bufferice una respuesta enorme.
 */
export async function readJsonWithLimit(
  response: Response,
  maxBytes: number = MAX_REMOTE_JSON_BYTES
): Promise<unknown> {
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    throw new Error("Respuesta remota sin Content-Type JSON");
  }

  const contentLength = response.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new Error("Respuesta remota demasiado grande");
  }

  if (!response.body) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) {
      throw new Error("Respuesta remota demasiado grande");
    }
    return JSON.parse(text);
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new Error("Respuesta remota demasiado grande");
      }
      chunks.push(value);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // El lector ya quedó cancelado.
    }
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(merged));
}

/**
 * Searches and fetches synchronized or plain lyrics from LRCLIB (free open API).
 */
export async function fetchLyricsFromLrclib(
  artist: string,
  title: string,
  album?: string,
  trackDuration?: number,
  signal?: AbortSignal
): Promise<LyricsResult | null> {
  const cleanTitle = (title || "").trim();
  const cleanArtist = (artist || "").trim();

  if (!cleanTitle && !cleanArtist) return null;

  try {
    // 1. Try exact match first
    const params = new URLSearchParams();
    if (cleanTitle) params.append("track_name", cleanTitle);
    if (cleanArtist) params.append("artist_name", cleanArtist);
    if (album) params.append("album_name", album.trim());

    const directUrl = `https://lrclib.net/api/get?${params.toString()}`;
    const directRes = await fetch(directUrl, { signal });

    if (directRes.ok) {
      const data = (await readJsonWithLimit(directRes)) as {
        syncedLyrics?: unknown;
        plainLyrics?: unknown;
      } | null;
      const lrcContent =
        typeof data?.syncedLyrics === "string"
          ? data.syncedLyrics
          : typeof data?.plainLyrics === "string"
          ? data.plainLyrics
          : null;
      if (lrcContent && isRemoteLyricsWithinLimit(lrcContent)) {
        return parseLrcNative(lrcContent, trackDuration);
      }
    }

    // 2. Fallback to search if exact match returned 404
    const query = `${cleanArtist} ${cleanTitle}`.trim();
    const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`;
    const searchRes = await fetch(searchUrl, { signal });

    if (searchRes.ok) {
      const results = await readJsonWithLimit(searchRes);
      if (Array.isArray(results) && results.length > 0) {
        // Pick the first result that has synced or plain lyrics
        const best =
          results.find(
            (r) =>
              typeof r === "object" &&
              r !== null &&
              typeof (r as { syncedLyrics?: unknown }).syncedLyrics === "string"
          ) || results[0];
        const candidate = best as {
          syncedLyrics?: unknown;
          plainLyrics?: unknown;
        };
        const lrcContent =
          typeof candidate?.syncedLyrics === "string"
            ? candidate.syncedLyrics
            : typeof candidate?.plainLyrics === "string"
            ? candidate.plainLyrics
            : null;
        if (lrcContent && isRemoteLyricsWithinLimit(lrcContent)) {
          return parseLrcNative(lrcContent, trackDuration);
        }
      }
    }
  } catch (err) {
    console.warn("Error fetching lyrics from LRCLIB:", err);
  }

  return null;
}
