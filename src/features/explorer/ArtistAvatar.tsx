import React, { useEffect, useRef, useState } from "react";
import type { AudioMetadata } from "../../types";
import { getCachedCoverThumbSync, getTrackCoverThumbnail } from "../../services/coverCache";
import {
  getCachedArtistPortrait,
  loadArtistPortrait,
  portraitStorageKey,
  subscribeArtistPortrait,
} from "../../services/artistPortrait";
import {
  getPreloadedEntityImage,
  type EntityImageType,
} from "../../services/entityImages";

interface ArtistAvatarProps {
  artistKey?: string;
  tracks: AudioMetadata[];
  isSelected: boolean;
  initials: string;
  /** Tipo de entidad para buscar la imagen precargada (sello, artista…). */
  imageType?: EntityImageType;
}

/**
 * Avatar de artista con foto de artista/grupo prioritaria, respaldo a miniatura
 * real de carátula de disco y fallback final a iniciales.
 */
const ArtistAvatarComponent: React.FC<ArtistAvatarProps> = ({
  artistKey,
  tracks,
  isSelected,
  initials,
  imageType,
}) => {
  // Vocalista y grupo son entidades distintas: la foto subida se busca
  // separada por tipo (con respaldo a la clave heredada sin prefijo).
  const storageKey = artistKey
    ? portraitStorageKey(imageType, artistKey)
    : null;
  const [portraitUrl, setPortraitUrl] = useState<string | null>(() =>
    storageKey ? getCachedArtistPortrait(storageKey) : null
  );
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  // 1. Cargar y suscribir la foto personalizada del artista (AppData/artists)
  useEffect(() => {
    if (!storageKey) {
      setPortraitUrl(null);
      return;
    }

    let cancelled = false;
    const cached = getCachedArtistPortrait(storageKey);
    if (cached) {
      setPortraitUrl(cached);
    } else {
      loadArtistPortrait(storageKey).then((url) => {
        if (!cancelled && url) {
          setPortraitUrl(url);
        }
      });
    }

    // Sincronización en vivo cuando el usuario sube o elimina una foto desde cualquier punto
    const unsubscribe = subscribeArtistPortrait((name, url) => {
      if (name === storageKey) {
        setPortraitUrl(url);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [storageKey]);

  // Imagen precargada del lote (sello/artista): segunda prioridad.
  const preloadedUrl =
    !portraitUrl && artistKey && imageType
      ? getPreloadedEntityImage(imageType, artistKey)
      : null;

  // 2. Respaldo a la carátula del disco si no hay foto personalizada ni precargada
  useEffect(() => {
    if (portraitUrl || preloadedUrl) return;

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
  }, [tracks, portraitUrl, preloadedUrl]);

  // Prioridad: foto del usuario → imagen precargada → carátula del disco.
  const activeUrl = portraitUrl || preloadedUrl || coverUrl;
  const src = activeUrl
    ? activeUrl.startsWith("data:") ||
      activeUrl.startsWith("/") ||
      activeUrl.startsWith("http")
      ? activeUrl
      : `data:image/jpeg;base64,${activeUrl}`
    : null;

  return (
    <div
      className={`w-12 h-12 rounded-lg flex-shrink-0 overflow-hidden flex items-center justify-center font-bold text-sm shadow-sm border transition-all duration-200 ${
        isSelected
          ? "border-emerald-400/80 ring-2 ring-emerald-500/30 shadow-[0_0_12px_rgba(52,211,153,0.35)]"
          : "border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-[#0d1217]"
      }`}
    >
      {src ? (
        <img
          src={src}
          alt={initials}
          className="w-full h-full object-cover"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <span
          className={
            isSelected
              ? "text-emerald-500 dark:text-emerald-300"
              : "text-slate-500 dark:text-slate-400"
          }
        >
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
 * y decodifica la foto o carátula) cuando el elemento se acerca al viewport.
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
        className={`w-12 h-12 rounded-lg flex-shrink-0 overflow-hidden flex items-center justify-center font-bold text-sm shadow-sm border ${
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
    <div ref={ref} className="w-12 h-12 flex-shrink-0">
      <ArtistAvatar {...props} />
    </div>
  );
};

export const LazyArtistAvatar = React.memo(LazyArtistAvatarComponent);
LazyArtistAvatar.displayName = "LazyArtistAvatar";
