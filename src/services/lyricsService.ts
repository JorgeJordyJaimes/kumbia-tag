export interface LyricLine {
  time: number; // in seconds (-1 for plain un-timed lines)
  text: string;
}

export interface LyricsResult {
  synced: boolean;
  lines: LyricLine[];
  raw: string;
}

/**
 * Parses LRC format text into an array of timed lyric lines.
 * Example LRC input:
 * [00:12.45] En la colina verde
 * [00:16.80] Busco un consuelo para mi dolor
 */
export function parseLrc(content: string): LyricsResult {
  if (!content || !content.trim()) {
    return { synced: false, lines: [], raw: "" };
  }

  const rawLines = content.split(/\r?\n/);
  const timedLines: LyricLine[] = [];
  const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  let hasValidTimestamps = false;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // Check if line contains one or more timestamps
    const matches = Array.from(trimmed.matchAll(timeRegex));
    if (matches.length > 0) {
      hasValidTimestamps = true;
      const text = trimmed.replace(timeRegex, "").trim();

      for (const m of matches) {
        const minutes = parseInt(m[1], 10);
        const seconds = parseInt(m[2], 10);
        const millisStr = m[3] || "0";
        const millis = parseFloat(`0.${millisStr}`);
        const totalSeconds = minutes * 60 + seconds + millis;

        timedLines.push({
          time: totalSeconds,
          text: text || "♪",
        });
      }
    } else {
      // Line without timestamp (e.g. metadata tags like [ti:Title] or plain text)
      if (!trimmed.startsWith("[")) {
        timedLines.push({
          time: -1,
          text: trimmed,
        });
      }
    }
  }

  // Sort timed lines chronologically
  timedLines.sort((a, b) => {
    if (a.time === -1 && b.time === -1) return 0;
    if (a.time === -1) return 1;
    if (b.time === -1) return -1;
    return a.time - b.time;
  });

  return {
    synced: hasValidTimestamps,
    lines: timedLines,
    raw: content,
  };
}

/**
 * Searches and fetches synchronized or plain lyrics from LRCLIB (free open API).
 */
export async function fetchLyricsFromLrclib(
  artist: string,
  title: string,
  album?: string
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
    const directRes = await fetch(directUrl);

    if (directRes.ok) {
      const data = await directRes.json();
      const lrcContent = data.syncedLyrics || data.plainLyrics;
      if (lrcContent) {
        return parseLrc(lrcContent);
      }
    }

    // 2. Fallback to search if exact match returned 404
    const query = `${cleanArtist} ${cleanTitle}`.trim();
    const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`;
    const searchRes = await fetch(searchUrl);

    if (searchRes.ok) {
      const results = await searchRes.json();
      if (Array.isArray(results) && results.length > 0) {
        // Pick the first result that has synced or plain lyrics
        const best = results.find((r: any) => r.syncedLyrics) || results[0];
        const lrcContent = best.syncedLyrics || best.plainLyrics;
        if (lrcContent) {
          return parseLrc(lrcContent);
        }
      }
    }
  } catch (err) {
    console.warn("Error fetching lyrics from LRCLIB:", err);
  }

  return null;
}
