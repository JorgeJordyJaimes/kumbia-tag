import { ipc } from "../lib/ipc";
import { formatLinesToLrc, type LyricLine } from "./lyricsService";

export interface SaveLyricsResult {
  ok: boolean;
  lrc: string;
  error?: string;
}

/**
 * Formatea las líneas de letra y las persiste en la pista indicada.
 * Es una operación de bajo nivel: no valida la pista activa ni actualiza
 * estado reactivo. Eso queda en manos de quien la invoca.
 */
export async function saveLyricsForTrack(
  path: string,
  lines: LyricLine[]
): Promise<SaveLyricsResult> {
  if (lines.length === 0) {
    return { ok: false, lrc: "", error: "La letra está vacía" };
  }

  const lrc = formatLinesToLrc(lines);

  try {
    const report = await ipc.tags.saveTracksMetadata([{ path, lyrics: lrc }]);
    if (report.failed > 0) {
      return {
        ok: false,
        lrc,
        error: report.errors[0]?.error ?? "No se pudo guardar la letra",
      };
    }
    return { ok: true, lrc };
  } catch (error) {
    return { ok: false, lrc, error: String(error) };
  }
}
