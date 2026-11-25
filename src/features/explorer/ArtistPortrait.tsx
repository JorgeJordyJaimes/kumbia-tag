import React, { useEffect, useRef, useState } from "react";
import { Camera, Maximize2, X } from "lucide-react";
import type { AudioMetadata } from "../../types";
import { CoverArtImage } from "./CoverArtImage";
import { ImagePreviewModal } from "./ImagePreviewModal";
import { optimizeArtistPortrait } from "../../services/imageOptimizer";
import {
  getCachedArtistPortrait,
  loadArtistPortrait,
  removeArtistPortrait,
  saveArtistPortrait,
} from "../../services/artistPortrait";

interface ArtistPortraitProps {
  artistKey: string;
  fallbackTrack?: AudioMetadata | null;
  isLaptop: boolean;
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
}) => {
  const [portrait, setPortrait] = useState<string | null>(() =>
    getCachedArtistPortrait(artistKey)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    setPortrait(getCachedArtistPortrait(artistKey));

    loadArtistPortrait(artistKey).then((url) => {
      if (active) setPortrait(url);
    });

    return () => {
      active = false;
    };
  }, [artistKey]);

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
      const url = await saveArtistPortrait(artistKey, optimized.base64);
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
      await removeArtistPortrait(artistKey);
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

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />

      {portrait && (
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          title="Ver foto en grande"
          aria-label="Ver foto en grande"
          className="absolute top-0.5 left-0.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-emerald-400/40 bg-black/80 text-emerald-300 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          <Maximize2 className={`${isLaptop ? "h-2.5 w-2.5" : "h-3 w-3"}`} />
        </button>
      )}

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
        src={portrait}
        title={artistKey}
        onClose={() => setPreviewOpen(false)}
      />
    </>
  );
};
