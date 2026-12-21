import React, { useEffect, useMemo, useRef, useState } from "react";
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
import { EntityMonogram } from "./EntityMonogram";

interface ArtistAvatarProps {
  artistKey?: string;
  /** Nombre visible para iniciales y paleta; por defecto `artistKey`. */
  name?: string;
  tracks: AudioMetadata[];
  isSelected: boolean;
  /** Tipo de entidad para buscar la imagen precargada (sello, artista…). */
  imageType?: EntityImageType;
  /**
   * Usa la carátula de una pista como imagen cuando no hay foto de entidad.
   * Solo aplica a álbumes (su portada es su imagen natural); cantantes,
   * grupos, sellos, géneros y demás entidades muestran iniciales.
   */
  coverFallback?: boolean;
}

function avatarSrc(url: string): string {
  if (
    url.startsWith("data:") ||
    url.startsWith("/") ||
    url.startsWith("http") ||
    url.startsWith("blob:")
  ) {
    return url;
  }
  return `data:image/jpeg;base64,${url}`;
}

/**
 * Avatar de 48 px de una entidad.
 *
 * Orden de imagen: retrato subido por el usuario → imagen precargada del lote
 * → carátula (solo álbumes con `coverFallback`) → monograma de iniciales.
 * Cualquier imagen que falle al cargar cae al siguiente candidato o al
 * monograma, nunca a un icono de imagen rota.
 */
const ArtistAvatarComponent: React.FC<ArtistAvatarProps> = ({
  artistKey,
  name,
  tracks,
  isSelected,
  imageType,
  coverFallback = false,
}) => {
  // Vocalista y grupo son entidades distintas: la foto subida se busca
  // separada por tipo (con respaldo a la clave heredada sin prefijo).
  const storageKey = artistKey
    ? portraitStorageKey(imageType, artistKey)
    : null;
  const monogramName = (name ?? artistKey ?? "(Sin especificar)").trim() || "(Sin especificar)";
  const monogramKind = imageType ?? (coverFallback ? "album" : "entity");
  const [portraitUrl, setPortraitUrl] = useState<string | null>(() =>
    storageKey ? getCachedArtistPortrait(storageKey) : null
  );
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [failedSrcs, setFailedSrcs] = useState<Set<string>>(new Set());

  useEffect(() => {
    setFailedSrcs(new Set());
  }, [artistKey, imageType]);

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
    const unsubscribe = subscribeArtistPortrait((portraitKey, url) => {
      if (portraitKey === storageKey) {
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

  // 2. Respaldo a la carátula del disco solo para álbumes.
  useEffect(() => {
    if (!coverFallback || portraitUrl || preloadedUrl) {
      setCoverUrl(null);
      return;
    }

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
      setCoverUrl(null);
      (async () => {
        try {
          const b64 = await getTrackCoverThumbnail(coverTrack.path);
          if (!cancelled && b64) setCoverUrl(b64);
        } catch {
          // Sin miniatura: se queda el monograma.
        }
      })();
    }
    return () => {
      cancelled = true;
    };
  }, [tracks, portraitUrl, preloadedUrl, coverFallback]);

  const candidates = useMemo(
    () =>
      [portraitUrl, preloadedUrl, coverFallback ? coverUrl : null].filter(
        (url): url is string => Boolean(url)
      ),
    [portraitUrl, preloadedUrl, coverFallback, coverUrl]
  );
  const activeUrl = candidates.find((url) => !failedSrcs.has(url)) ?? null;

  const markFailed = (url: string) => {
    setFailedSrcs((previous) => {
      const next = new Set(previous);
      next.add(url);
      return next;
    });
  };

  return (
    <div
      className={`relative w-12 h-12 rounded-lg flex-shrink-0 overflow-hidden flex items-center justify-center font-bold text-sm shadow-sm border transition-all duration-200 ${
        isSelected
          ? "border-emerald-400/80 ring-2 ring-emerald-500/30 shadow-[0_0_12px_rgba(52,211,153,0.35)]"
          : "border-slate-200 dark:border-white/[0.08]"
      }`}
    >
      {activeUrl ? (
        <img
          src={avatarSrc(activeUrl)}
          alt={monogramName}
          className="w-full h-full object-cover"
          loading="lazy"
          decoding="async"
          onError={() => markFailed(activeUrl)}
        />
      ) : (
        <EntityMonogram
          name={monogramName}
          kind={monogramKind}
          textClassName="text-sm"
        />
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
    const monogramName =
      (props.name ?? props.artistKey ?? "(Sin especificar)").trim() ||
      "(Sin especificar)";
    const monogramKind = props.imageType ?? (props.coverFallback ? "album" : "entity");
    return (
      <div
        ref={ref}
        className={`relative w-12 h-12 rounded-lg flex-shrink-0 overflow-hidden flex items-center justify-center font-bold text-sm shadow-sm border ${
          props.isSelected
            ? "border-emerald-400/80 ring-2 ring-emerald-500/30 shadow-[0_0_12px_rgba(52,211,153,0.35)]"
            : "border-slate-200 dark:border-white/[0.08]"
        }`}
      >
        <EntityMonogram
          name={monogramName}
          kind={monogramKind}
          textClassName="text-sm"
        />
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
