import React, { useEffect, useRef, useState } from "react";
import type { AudioMetadata } from "../../types";
import { getCachedCoverThumbSync, getTrackCoverThumbnail } from "../../services/coverCache";

interface ArtistAvatarProps {
  tracks: AudioMetadata[];
  isSelected: boolean;
  initials: string;
}

/**
 * Avatar de artista con miniatura real de carátula y fallback a iniciales.
 */
const ArtistAvatarComponent: React.FC<ArtistAvatarProps> = ({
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
    const cached = coverTrack.path ? getCachedCoverThumbSync(coverTrack.path) : null;
    if (cached) {
      setCoverUrl(cached);
      return;
    }
    if (coverTrack.has_cover && coverTrack.path) {
      (async () => {
        try {
          const b64 = await getTrackCoverThumbnail(coverTrack.path);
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
        <img src={src} alt={initials} className="w-full h-full object-cover" loading="lazy" decoding="async" />
      ) : (
        <span className={isSelected ? "text-emerald-500 dark:text-emerald-300" : "text-slate-500 dark:text-slate-400"}>
          {initials}
        </span>
      )}
    </div>
  );
};

export const ArtistAvatar = React.memo(ArtistAvatarComponent);
ArtistAvatar.displayName = "ArtistAvatar";

/**
 * Variante perezosa del avatar: solo monta el `ArtistAvatar` (y por tanto lee
 * y decodifica la carátula) cuando el elemento se acerca al viewport. Evita el
 * aluvión de lecturas completas al abrir el Explorador con muchos artistas.
 */
const LazyArtistAvatarComponent: React.FC<ArtistAvatarProps> = (props) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (!visible) {
    return (
      <div
        ref={ref}
        className={`w-9 h-9 rounded-md flex-shrink-0 overflow-hidden flex items-center justify-center font-bold text-xs shadow-sm border ${
          props.isSelected
            ? "border-emerald-400/60 bg-slate-100 dark:bg-[#0d1217]"
            : "border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-[#0d1217]"
        }`}
      >
        <span
          className={
            props.isSelected
              ? "text-emerald-500 dark:text-emerald-300"
              : "text-slate-500 dark:text-slate-400"
          }
        >
          {props.initials}
        </span>
      </div>
    );
  }

  return (
    <div ref={ref} className="w-9 h-9 flex-shrink-0">
      <ArtistAvatar {...props} />
    </div>
  );
};

export const LazyArtistAvatar = React.memo(LazyArtistAvatarComponent);
LazyArtistAvatar.displayName = "LazyArtistAvatar";
