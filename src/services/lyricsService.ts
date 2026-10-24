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
 * Parses LRC format or plain text lyrics into an array of timed lyric lines.
 * Supports standard and non-standard timestamps:
 * [00:12.45], [00:12,45], [00:12:45], [00:12], [01:00:12.45]
 * If no timestamps are present (plain text lyrics), interpolates times along trackDuration.
 */
export function parseLrc(content: string, trackDuration?: number): LyricsResult {
  if (!content || !content.trim()) {
    return { synced: false, lines: [], raw: "" };
  }

  const rawLines = content.split(/\r?\n/);
  const timedLines: LyricLine[] = [];
  const plainLines: string[] = [];
  const timeRegex = /\[(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.:,](\d{1,3}))?\]/g;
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
        const hours = m[1] ? parseInt(m[1], 10) : 0;
        const minutes = parseInt(m[2], 10);
        const seconds = parseInt(m[3], 10);
        const millisStr = m[4] || "0";
        const millis = parseFloat(`0.${millisStr}`);
        const totalSeconds = hours * 3600 + minutes * 60 + seconds + millis;

        timedLines.push({
          time: totalSeconds,
          text: text || "♪",
        });
      }
    } else {
      // Line without timestamp (ignore metadata headers like [ar:Artist], [ti:Title])
      if (!/^\[[a-zA-Z]{2,8}:/i.test(trimmed)) {
        plainLines.push(trimmed);
      }
    }
  }

  if (hasValidTimestamps && timedLines.length > 0) {
    // Sort timed lines chronologically
    timedLines.sort((a, b) => a.time - b.time);
    return {
      synced: true,
      lines: timedLines,
      raw: content,
    };
  }

  // Fallback for plain unsynced lyrics: generate interpolated timestamps
  const dur = trackDuration && trackDuration > 0 ? trackDuration : 180;
  const intro = Math.min(8, dur * 0.05);
  const outro = Math.min(8, dur * 0.05);
  const vocalDuration = Math.max(1, dur - intro - outro);
  const step = plainLines.length > 0 ? vocalDuration / plainLines.length : 1;

  const fallbackLines: LyricLine[] = plainLines.map((text, i) => ({
    time: intro + i * step,
    text,
  }));

  return {
    synced: false,
    lines: fallbackLines,
    raw: content,
  };
}

/**
 * Searches and fetches synchronized or plain lyrics from LRCLIB (free open API).
 */
export async function fetchLyricsFromLrclib(
  artist: string,
  title: string,
  album?: string,
  trackDuration?: number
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
        return parseLrc(lrcContent, trackDuration);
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
          return parseLrc(lrcContent, trackDuration);
        }
      }
    }
  } catch (err) {
    console.warn("Error fetching lyrics from LRCLIB:", err);
  }

  return null;
}
