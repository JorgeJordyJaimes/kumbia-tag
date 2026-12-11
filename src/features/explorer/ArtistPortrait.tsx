import React, { useEffect, useRef, useState } from "react";
import { Camera, Maximize2, X } from "lucide-react";
import type { AudioMetadata } from "../../types";
import { CoverArtImage } from "./CoverArtImage";
import { ImagePreviewModal } from "./ImagePreviewModal";
import { getCachedCoverSync, getTrackCoverBase64 } from "../../services/coverCache";
import { optimizeArtistPortrait } from "../../services/imageOptimizer";
import {
  getCachedArtistPortrait,
  loadArtistPortrait,
  portraitStorageKey,
  removeArtistPortrait,
  saveArtistPortrait,
  subscribeArtistPortrait,
} from "../../services/artistPortrait";
import {
  getPreloadedEntityImage,
  type EntityImageType,
} from "../../services/entityImages";

interface ArtistPortraitProps {
  artistKey: string;
  fallbackTrack?: AudioMetadata | null;
  isLaptop: boolean;
  /** false para usarlo como imagen de solo lectura (sin cámara ni eliminar). */
  interactive?: boolean;
  /** Tipo de entidad para buscar la imagen precargada (sello, artista…). */
  imageType?: EntityImageType;
}

function initialsFrom(name: string): string {
  return (
    name
      .split(" ")
      .map((word) => word[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "♪"
  );
}

/**
 * Retrato del artista o grupo para la cabecera del Explorador.
 * Se guarda como WebP de 512 px en `AppData`; no modifica el audio ni sus tags.
 * Si no hay retrato, muestra la portada del primer disco como respaldo.
 */
export const ArtistPortrait: React.FC<ArtistPortraitProps> = ({
  artistKey,
  fallbackTrack,
  isLaptop,
  interactive = true,
  imageType,
}) => {
  // La foto subida se guarda separada por tipo de entidad (vocalista ≠ grupo).
  const storageKey = portraitStorageKey(imageType, artistKey);
  const [portrait, setPortrait] = useState<string | null>(() =>
    getCachedArtistPortrait(storageKey)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [fallbackCover, setFallbackCover] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    setPortrait(getCachedArtistPortrait(storageKey));

    loadArtistPortrait(storageKey).then((url) => {
      if (active) setPortrait(url);
    });

    return () => {
      active = false;
    };
  }, [storageKey]);

  // Mantiene sincronizadas todas las instancias (cabecera y panel izquierdo)
  // cuando se guarda o elimina una foto desde cualquiera de ellas.
  useEffect(() => {
    return subscribeArtistPortrait((name, url) => {
      if (name === storageKey) setPortrait(url);
    });
  }, [storageKey]);

  // Imagen precargada del lote (sello/artista): segunda prioridad.
  const preloaded = imageType ? getPreloadedEntityImage(imageType, artistKey) : null;

  useEffect(() => {
    if (portrait || preloaded || !fallbackTrack?.path) {
      setFallbackCover(null);
      return;
    }

    const direct = fallbackTrack.cover_base64;
    if (direct) {
      setFallbackCover(
        direct.startsWith("data:") ? direct : `data:image/jpeg;base64,${direct}`
      );
      return;
    }

    if (!fallbackTrack.has_cover) {
      setFallbackCover(null);
      return;
    }

    let active = true;
    const cached = getCachedCoverSync(fallbackTrack.path);
    if (cached) {
      setFallbackCover(
        cached.startsWith("data:") ? cached : `data:image/jpeg;base64,${cached}`
      );
      return;
    }

    getTrackCoverBase64(fallbackTrack.path).then((base64) => {
      if (!active || !base64) return;
      setFallbackCover(
        base64.startsWith("data:")
          ? base64
          : `data:image/jpeg;base64,${base64}`
      );
    });

    return () => {
      active = false;
    };
  }, [
    portrait,
    preloaded,
    fallbackTrack?.path,
    fallbackTrack?.has_cover,
    fallbackTrack?.cover_base64,
  ]);

  const previewSrc = portrait ?? preloaded ?? fallbackCover;

  const handlePick = () => {
    inputRef.current?.click();
  };

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBusy(true);
    setError(null);
    try {
      const optimized = await optimizeArtistPortrait(file);
      const url = await saveArtistPortrait(storageKey, optimized.base64);
      setPortrait(url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar la foto"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    setError(null);
    try {
      await removeArtistPortrait(storageKey);
      setPortrait(null);
      setPreviewOpen(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo quitar la foto"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {portrait ? (
        <img
          src={portrait}
          alt={`Foto de ${artistKey}`}
          className="h-full w-full object-cover"
        />
      ) : preloaded ? (
        <img
          src={preloaded}
          alt={`Imagen de ${artistKey}`}
          className="h-full w-full object-cover"
        />
      ) : fallbackTrack ? (
        <CoverArtImage
          key={fallbackTrack.path}
          track={fallbackTrack}
          isSingle={false}
          title={artistKey}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-lg font-black text-emerald-400">
          {initialsFrom(artistKey)}
        </span>
      )}

      {interactive && (
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
        />
      )}

      {interactive && previewSrc && (
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          title={portrait ? "Ver foto en grande" : "Ver portada en grande"}
          aria-label={portrait ? "Ver foto en grande" : "Ver portada en grande"}
          className="absolute top-0.5 left-0.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-emerald-400/40 bg-black/80 text-emerald-300 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          <Maximize2 className={`${isLaptop ? "h-2.5 w-2.5" : "h-3 w-3"}`} />
        </button>
      )}

      {interactive && (
        <>
          <button
            type="button"
            onClick={handlePick}
            title={
              portrait ? "Cambiar foto del artista" : "Agregar foto del artista"
            }
            aria-label={
              portrait ? "Cambiar foto del artista" : "Agregar foto del artista"
            }
            className="absolute bottom-0.5 right-0.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-emerald-400/40 bg-black/80 text-emerald-300 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            <Camera className={`${isLaptop ? "h-2.5 w-2.5" : "h-3 w-3"}`} />
          </button>

          {portrait && (
            <button
              type="button"
              onClick={handleRemove}
              title="Quitar foto del artista"
              aria-label="Quitar foto del artista"
              className="absolute top-0.5 right-0.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-red-400/40 bg-black/80 text-red-300 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400"
            >
              <X className={`${isLaptop ? "h-2.5 w-2.5" : "h-3 w-3"}`} />
            </button>
          )}

          {busy && (
            <span
              aria-hidden="true"
              className="absolute inset-0 z-20 animate-pulse bg-black/50"
            />
          )}

          {error && (
            <span
              title={error}
              className="absolute inset-x-0 bottom-0 z-20 truncate bg-red-900/90 px-1 py-0.5 text-[8px] font-medium text-white"
            >
              {error}
            </span>
          )}

          <ImagePreviewModal
            isOpen={previewOpen}
            src={previewSrc}
            title={portrait ? `Foto de ${artistKey}` : `Portada de ${artistKey}`}
            onClose={() => setPreviewOpen(false)}
          />
        </>
      )}
    </>
  );
};
