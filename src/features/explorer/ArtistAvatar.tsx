import React, { useEffect, useState } from "react";
import type { AudioMetadata } from "../../types";
import { getCachedCoverSync, getTrackCoverBase64 } from "../../services/coverCache";

interface ArtistAvatarProps {
  tracks: AudioMetadata[];
  isSelected: boolean;
  initials: string;
}

/**
 * Avatar de artista con miniatura real de carátula y fallback a iniciales.
 */
export const ArtistAvatar: React.FC<ArtistAvatarProps> = ({
  tracks,
  isSelected,
  initials,
}) => {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const coverTrack = tracks.find((t) => t.cover_base64 || t.has_cover);
    if (!coverTrack) {
      setCoverUrl(null);
      return;
    }
    if (coverTrack.cover_base64) {
      setCoverUrl(coverTrack.cover_base64);
      return;
    }
    const cached = coverTrack.path ? getCachedCoverSync(coverTrack.path) : null;
    if (cached) {
      setCoverUrl(cached);
      return;
    }
    if (coverTrack.has_cover && coverTrack.path) {
      (async () => {
        try {
          const b64 = await getTrackCoverBase64(coverTrack.path);
          if (!cancelled && b64) setCoverUrl(b64);
        } catch {}
      })();
    }
    return () => {
      cancelled = true;
    };
  }, [tracks]);

  const src = coverUrl ? (coverUrl.startsWith("data:") ? coverUrl : `data:image/jpeg;base64,${coverUrl}`) : null;

  return (
    <div
      className={`w-9 h-9 rounded-md flex-shrink-0 overflow-hidden flex items-center justify-center font-bold text-xs shadow-sm border ${
        isSelected
          ? "border-emerald-400/60 shadow-[0_0_8px_rgba(52,211,153,0.3)]"
          : "border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-[#0d1217]"
      }`}
    >
      {src ? (
        <img src={src} alt={initials} className="w-full h-full object-cover" />
      ) : (
        <span className={isSelected ? "text-emerald-500 dark:text-emerald-300" : "text-slate-500 dark:text-slate-400"}>
          {initials}
        </span>
      )}
    </div>
  );
};
