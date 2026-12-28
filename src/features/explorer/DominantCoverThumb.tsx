import React, { useEffect, useMemo, useState } from "react";
import type { AudioMetadata } from "../../types";
import {
  getCachedDominantCoverThumbnail,
  getDominantCoverThumbnail,
  hasCoverCandidates,
} from "../../services/dominantCover";
import { EntityMonogram } from "./EntityMonogram";

interface DominantCoverThumbProps {
  tracks: readonly AudioMetadata[];
  name: string;
  textClassName?: string;
}

/**
 * Portada representativa de un álbum: usa la carátula más repetida entre sus
 * pistas y cae al monograma de iniciales mientras carga o si no hay ninguna.
 */
export const DominantCoverThumb: React.FC<DominantCoverThumbProps> = ({
  tracks,
  name,
  textClassName = "text-sm",
}) => {
  const hasCovers = useMemo(() => hasCoverCandidates(tracks), [tracks]);
  const [coverUrl, setCoverUrl] = useState<string | null>(() => {
    const cached = getCachedDominantCoverThumbnail(tracks);
    return cached ? `data:image/jpeg;base64,${cached}` : null;
  });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!hasCovers) {
      setCoverUrl(null);
      return;
    }

    const cached = getCachedDominantCoverThumbnail(tracks);
    if (cached) {
      setCoverUrl(`data:image/jpeg;base64,${cached}`);
      return;
    }

    let active = true;
    setCoverUrl(null);
    getDominantCoverThumbnail(tracks).then((base64) => {
      if (!active) return;
      setCoverUrl(base64 ? `data:image/jpeg;base64,${base64}` : null);
    });

    return () => {
      active = false;
    };
  }, [tracks, hasCovers]);

  if (coverUrl && !failed) {
    return (
      <img
        src={coverUrl}
        alt={`Portada de ${name}`}
        className="h-full w-full object-cover"
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    );
  }

  return <EntityMonogram name={name} kind="album" textClassName={textClassName} />;
};
