import React, { useEffect, useState } from "react";
import type { AudioMetadata } from "../../types";
import { getCachedCoverThumbSync, getTrackCoverThumbnail } from "../../services/coverCache";
import kumbiaSoundLogo from "../../../assets/brand/kumbia-sound/kumbia-sound-logo-circular.png";

interface CoverArtImageProps {
  track?: AudioMetadata;
  isSingle: boolean;
  title: string;
  className?: string;
  /**
   * Respaldo visual cuando la producción no tiene portada incrustada.
   * - `"default"`: icono histórico (45 RPM / disco) para el resto de contextos.
   * - `"kumbia-sound"`: logotipo circular de Kumbia Sound solo para las
   *   tarjetas de «Producciones Discográficas» del Explorador.
   */
  fallback?: "default" | "kumbia-sound";
}

/**
 * Miniatura de carátula asíncrona con caché perezosa y reinicio instantáneo.
 */
const CoverArtImageComponent: React.FC<CoverArtImageProps> = ({
  track,
  isSingle,
  title,
  className,
  fallback = "default",
}) => {
  const [coverUrl, setCoverUrl] = useState<string | null>(() => {
    if (!track) return null;
    if (track.cover_base64) return track.cover_base64;
    if (track.has_cover && track.path) return getCachedCoverThumbSync(track.path);
    return null;
  });
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);

  useEffect(() => {
    setFailedCoverUrl(null);
  }, [track?.path]);

  useEffect(() => {
    // 1. Si no hay track o no tiene carátula ni en base64 ni incrustada: resetear inmediatamente a null
    if (!track || (!track.cover_base64 && !track.has_cover)) {
      setCoverUrl(null);
      return;
    }

    // 2. Si ya viene con base64 precargado
    if (track.cover_base64) {
      setCoverUrl(track.cover_base64);
      return;
    }

    // 3. Revisar caché síncrono primero
    const cached = track.path ? getCachedCoverThumbSync(track.path) : null;
    if (cached) {
      setCoverUrl(cached);
      return;
    }

    // 4. Limpiar inmediatamente para no mostrar la imagen del tema anterior mientras se consulta
    setCoverUrl(null);
    let active = true;

    if (track.has_cover && track.path) {
      getTrackCoverThumbnail(track.path).then((b64) => {
        if (active) {
          setCoverUrl(b64 || null);
        }
      });
    }

    return () => {
      active = false;
    };
  }, [track?.path, track?.has_cover, track?.cover_base64]);

  if (coverUrl && coverUrl !== failedCoverUrl) {
    const src = coverUrl.startsWith("data:")
      ? coverUrl
      : `data:image/jpeg;base64,${coverUrl}`;
    return (
      <img
        src={src}
        alt={title}
        className={className || "w-full h-full object-cover rounded-lg shadow-md"}
        loading="lazy"
        decoding="async"
        onError={() => setFailedCoverUrl(coverUrl)}
      />
    );
  }

  // Respaldo de marca para «Producciones Discográficas»: se muestra el logo
  // circular de Kumbia Sound sin importar el formato (LP, 45, EP, Cassette, CD).
  // Es un recurso visual temporal en memoria: nunca se escribe en el audio.
  if (fallback === "kumbia-sound") {
    return (
      <div className="w-full h-full rounded-lg bg-gradient-to-br from-sky-50 via-slate-50 to-slate-100 dark:from-[#16212e] dark:via-[#090e15] dark:to-black border border-slate-200 dark:border-white/[0.08] flex items-center justify-center relative overflow-hidden shadow-inner">
        <div className="h-[78%] w-[78%] rounded-full bg-[#180506] ring-2 ring-rose-500/50 dark:ring-rose-500/40 shadow-md overflow-hidden flex items-center justify-center">
          <img
            src={kumbiaSoundLogo}
            alt="Kumbia Sound"
            className="h-full w-full object-contain"
            draggable={false}
          />
        </div>
      </div>
    );
  }

  // Fallback Gráfico cuando no hay imagen incrustada
  if (isSingle) {
    return (
      <div className="w-full h-full rounded-lg bg-gradient-to-br from-red-950/90 via-[#120505] to-black border border-white/[0.08] flex flex-col items-center justify-center p-2 relative overflow-hidden group shadow-inner">
        <div className="w-10 h-10 rounded-full border border-red-500/80 bg-red-900 flex flex-col items-center justify-center text-center shadow-md">
          <span className="text-[7px] font-bold text-white leading-tight">45</span>
          <span className="text-[5px] font-mono text-red-200">RPM</span>
        </div>
        <div className="w-2 h-2 rounded-full bg-[#050505] border border-white/20 absolute" />
      </div>
    );
  }

  return (
    <div className="w-full h-full rounded-lg bg-gradient-to-br from-[#16212e] via-[#090e15] to-black border border-white/[0.08] flex items-center justify-center relative overflow-hidden shadow-inner">
      <div className="w-10 h-10 rounded-full border border-amber-500/40 bg-black/60 flex items-center justify-center text-lg shadow-md">
        💽
      </div>
      <div className="w-2 h-2 rounded-full bg-[#050505] border border-white/20 absolute" />
    </div>
  );
};

export const CoverArtImage = React.memo(CoverArtImageComponent);
CoverArtImage.displayName = "CoverArtImage";
