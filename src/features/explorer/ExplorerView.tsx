import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Disc,
  Search,
  ScrollText,
  Play,
  Pause,
  ListPlus,
  Edit3,
  SlidersHorizontal,
  Sparkles,
  Activity,
  ChevronRight,
  ChevronLeft,
  Filter,
  User,
  Users,
  Calendar,
  Laptop,
  Monitor,
} from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useNavigationStore } from "../../stores/useNavigationStore";
import { useStatsStore } from "../../stores/useStatsStore";
import { calculateSimilarArtists } from "./similarityService";
import { getTrackCoverBase64, getCachedCoverSync } from "../../services/coverCache";
import { AudioMetadata } from "../../types";
import { LyricMatchesView } from "./LyricMatchesView";
import { FormatBadge } from "../../components/FormatBadge";
import { HoverMarqueeText } from "../../components/HoverMarqueeText";

type GroupByField =
  | "album_artist" // Cantantes
  | "artist"       // Grupos / Bandas
  | "album"
  | "genre"
  | "year"
  | "publisher";

type SortCriteria = "name" | "count" | "plays";

type ReleaseFormat = "LP" | "Single" | "EP" | "Cassette" | "CD";

const FORMAT_PRIORITY_ORDER: Record<ReleaseFormat, number> = {
  LP: 1,
  Single: 2,
  EP: 3,
  Cassette: 4,
  CD: 5,
};

function detectFormatType(
  rawAlbum: string,
  isSingle: boolean,
  badgeText: string,
  releaseFormat?: string
): ReleaseFormat {
  if (releaseFormat) {
    const rf = releaseFormat.trim().toUpperCase();
    if (rf === "45" || rf === "SINGLE" || rf === "SENCILLO") return "Single";
    if (rf === "LP") return "LP";
    if (rf === "EP") return "EP";
    if (rf === "CASSETTE" || rf === "CASSETE" || rf === "K7") return "Cassette";
    if (rf === "CD") return "CD";
  }

  const text = `${rawAlbum} ${badgeText}`.toLowerCase();
  if (/\b(cassette|casete|k7)\b/i.test(text)) return "Cassette";
  if (/\b(cd|compact\s*disc)\b/i.test(text)) return "CD";
  if (/\bep\b/i.test(text)) return "EP";
  if (isSingle || /\b(single|singles|45\s*rpm|45rpm|45\b|sencillo|lado\s*[ab])\b/i.test(text)) return "Single";
  return "LP";
}

interface ReleaseContainer {
  id: string;
  isSingle: boolean;
  formatType?: ReleaseFormat;
  displayTitle: string;
  originalAlbumName?: string;
  groupName?: string;
  year?: number;
  publisher?: string;
  badgeText: string;
  tracks: AudioMetadata[];
  totalPlays: number;
  repTrack: AudioMetadata;
  discKey?: string;
  discTrackIndex?: number;
}

// ---------------------------------------------------------------------------
// Variables de sesión en memoria: persisten la navegación durante la sesión
// activa de la app sin reiniciar al alternar entre pestañas
// ---------------------------------------------------------------------------
let sessionSelectedArtistKey: string | null = null;
let sessionSelectedReleaseId: string | null = null;
let sessionGroupBy: GroupByField = "album_artist";
let sessionSecondaryGenre: string = "ALL";
let sessionActiveTab: "disco" | "similares" | "metricas" | "versiones" = "disco";
let sessionSortCriteria: SortCriteria = "name";
let sessionSortAscending: boolean = true;
export type ExplorerDensityMode = "laptop" | "monitor";

let sessionDensityMode: ExplorerDensityMode = (() => {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("kumbia_explorer_density");
    if (saved === "laptop" || saved === "monitor") return saved;
    return window.innerHeight < 860 ? "laptop" : "monitor";
  }
  return "monitor";
})();


// ---------------------------------------------------------------------------
// Component: Asynchronous Cover Art Thumbnail with Lazy Cache & Instant Reset
// ---------------------------------------------------------------------------
const CoverArtImage: React.FC<{
  track?: AudioMetadata;
  isSingle: boolean;
  title: string;
  className?: string;
}> = ({ track, isSingle, title, className }) => {
  const [coverUrl, setCoverUrl] = useState<string | null>(() => {
    if (!track) return null;
    if (track.cover_base64) return track.cover_base64;
    if (track.has_cover && track.path) return getCachedCoverSync(track.path);
    return null;
  });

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
    const cached = track.path ? getCachedCoverSync(track.path) : null;
    if (cached) {
      setCoverUrl(cached);
      return;
    }

    // 4. Limpiar inmediatamente para no mostrar la imagen del tema anterior mientras se consulta
    setCoverUrl(null);
    let active = true;

    if (track.has_cover && track.path) {
      getTrackCoverBase64(track.path).then((b64) => {
        if (active) {
          setCoverUrl(b64 || null);
        }
      });
    }

    return () => {
      active = false;
    };
  }, [track?.path, track?.has_cover, track?.cover_base64]);

  if (coverUrl) {
    const src = coverUrl.startsWith("data:")
      ? coverUrl
      : `data:image/jpeg;base64,${coverUrl}`;
    return (
      <img
        src={src}
        alt={title}
        className={className || "w-full h-full object-cover rounded-lg shadow-md"}
        loading="lazy"
      />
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

// ---------------------------------------------------------------------------
// Helpers para clasificación discográfica precisa (LPs vs Singles 45 RPM)
// ---------------------------------------------------------------------------
function getTrackParentFolder(filePath: string): string {
  const norm = filePath.replace(/\\/g, "/");
  const lastSlash = norm.lastIndexOf("/");
  return lastSlash !== -1 ? norm.substring(0, lastSlash) : norm;
}

function cleanSideSuffix(text: string): string {
  if (!text) return "";
  return text
    // "Lado A", "Lado B", "Cara A", "Cara B", "Side A", "Side B", etc.
    .replace(/\s*[\(\[\-_/]?\s*(lado|side|cara)\s*[ab12][\)\]]?\s*/gi, " ")
    // "A1", "B1", "A2", "B2" al final o como token independiente
    .replace(/\s*[\(\[\-_/]?\s*[ab][12][\)\]]?\s*$/gi, " ")
    .replace(/\s*[\(\[\-_/]?\s*[ab][12][\)\]]?\s+/gi, " ")
    // "(A)", "(B)", "[A]", "[B]"
    .replace(/\s*[\(\[]\s*[ab]\s*[\)\]]\s*/gi, " ")
    // " - A", " - B", " / A", " / B" al final
    .replace(/\s*[\-_/]\s*[ab]$/gi, " ")
    // " A" o " B" al final tras espacio
    .replace(/\s+[ab]$/gi, " ")
    // Espacios múltiples a un solo espacio
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Detecta si el nombre del álbum comienza con un prefijo numérico de Single/45
 * (ej: "01", "02", "10", "20", "01 A1", "02 Lado A", "01 - Tema").
 * Excluye años de 4 dígitos (ej: 1980, 2005) y títulos de compilaciones/LPs (ej: "20 Años", "10 Éxitos").
 * Retorna el número formateado con padding de 2 dígitos (ej: "01", "02", "10").
 */
function getSingleNumberPrefix(albumName?: string | null): string | null {
  if (!albumName) return null;
  const trimmed = albumName.trim();
  if (!trimmed) return null;

  // Si contiene palabras clave explícitas de LP / compilación con números, no es un single numérico
  if (
    /\b(a[ñn]os|aniversario|[eé]xitos|volumen|vol\b|vol\.|ca[ñn]onazos|antolog[ií]a|colecci[oó]n|disco\s+de\s+oro|grandes)\b/i.test(
      trimmed
    )
  ) {
    return null;
  }

  // Coincide con 1 a 3 dígitos al inicio: "01", "02", "10", "01 A1", "01-A", "02 Lado A", etc.
  const match = trimmed.match(/^(\d{1,3})(?:[\s\-_\/.]+(.*)|([a-zA-Z].*)|$)/);
  if (!match) return null;

  const numStr = match[1];
  const numVal = parseInt(numStr, 10);

  // Descartar si parece un año
  if (numStr.length >= 4 || (numVal >= 1900 && numVal <= 2099)) {
    return null;
  }

  // Normalizar con padding mínimo de 2 dígitos ("1" -> "01", "01" -> "01", "10" -> "10")
  return numVal < 100 ? numVal.toString().padStart(2, "0") : numVal.toString();
}

function isGenericSingleAlbum(albumName?: string | null): boolean {
  if (!albumName) return true;
  const trimmed = albumName.trim();
  if (!trimmed) return true;
  return /^(single|singles|45\s*rpm|45rpm|desconocido|sin\s*t[ií]tulo|in[eé]dito|in[eé]ditos)$/i.test(trimmed);
}

function getTrackGroup(
  track: AudioMetadata,
  currentArtistKey: string,
  currentGroupBy: GroupByField
): string {
  const normKey = currentArtistKey.trim().toLowerCase();
  const art = (track.artist || "").trim();
  const albArt = (track.album_artist || "").trim();

  if (currentGroupBy === "album_artist") {
    // Si estamos agrupados por Cantante (album_artist), el grupo está en track.artist
    if (art && art.toLowerCase() !== normKey) return art;
    if (albArt && albArt.toLowerCase() !== normKey) return albArt;
    return art || albArt;
  }

  if (currentGroupBy === "artist") {
    // Si estamos agrupados por Grupo (artist), el cantante o grupo secundario
    if (albArt && albArt.toLowerCase() !== normKey) return albArt;
    if (art && art.toLowerCase() !== normKey) return art;
    return art || albArt;
  }

  return art || albArt;
}

// ---------------------------------------------------------------------------
// Main Explorer View Component
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Component: Artist Avatar with Real Cover Art Thumbnail
// ---------------------------------------------------------------------------
const ArtistAvatar: React.FC<{
  tracks: AudioMetadata[];
  isSelected: boolean;
  initials: string;
}> = ({ tracks, isSelected, initials }) => {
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

export const ExplorerView: React.FC = () => {
  const { tracks } = useLibraryStore();
  const { playTrack, addToQueue, currentTrack, isPlaying } = usePlayerStore();
  const { setActiveTab } = useNavigationStore();
  const { trackStats, getTrackPlayCount, getArtistPlayCount } = useStatsStore();

  // Navigation & Filter state con memoria de sesión activa
  const [groupBy, setGroupByState] = useState<GroupByField>(sessionGroupBy);
  const [selectedSecondaryGenre, setSelectedSecondaryGenreState] = useState<string>(sessionSecondaryGenre);
  const [artistSearchQuery, setArtistSearchQuery] = useState("");
  const [selectedArtistKey, setSelectedArtistKeyState] = useState<string | null>(sessionSelectedArtistKey);

  // Sorting state for left directory panel
  const [sortCriteria, setSortCriteriaState] = useState<SortCriteria>(sessionSortCriteria);
  const [sortAscending, setSortAscendingState] = useState<boolean>(sessionSortAscending);

  const [densityMode, setDensityModeState] = useState<ExplorerDensityMode>(sessionDensityMode);

  const setDensityMode = (val: ExplorerDensityMode) => {
    sessionDensityMode = val;
    setDensityModeState(val);
    if (typeof window !== "undefined") {
      localStorage.setItem("kumbia_explorer_density", val);
    }
  };

  const isLaptop = densityMode === "laptop";

  useEffect(() => {
    const handleResize = () => {
      const manual = localStorage.getItem("kumbia_explorer_density");
      if (!manual) {
        const autoMode = window.innerHeight < 860 ? "laptop" : "monitor";
        if (autoMode !== sessionDensityMode) {
          sessionDensityMode = autoMode;
          setDensityModeState(autoMode);
        }
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // 3 Tabs: 'disco' (Discografía) | 'similares' (Voces Similares) | 'metricas' (Estadísticas)
  const [activeArtistTab, setActiveArtistTabState] = useState<"disco" | "similares" | "metricas" | "versiones">(sessionActiveTab);

  // Selected Release for Vinyl Hero Stage & Tracklist
  const [selectedReleaseId, setSelectedReleaseIdState] = useState<string | null>(sessionSelectedReleaseId);

  // Sincronizadores con la memoria de sesión
  const setGroupBy = (val: GroupByField) => {
    sessionGroupBy = val;
    setGroupByState(val);
  };

  const setSelectedSecondaryGenre = (val: string) => {
    sessionSecondaryGenre = val;
    setSelectedSecondaryGenreState(val);
  };

  const setSelectedArtistKey = (val: string | null) => {
    sessionSelectedArtistKey = val;
    setSelectedArtistKeyState(val);
  };

  const setSelectedReleaseId = (val: string | null) => {
    sessionSelectedReleaseId = val;
    setSelectedReleaseIdState(val);
  };

  const setActiveArtistTab = (val: "disco" | "similares" | "metricas" | "versiones") => {
    sessionActiveTab = val;
    setActiveArtistTabState(val);
  };

  const setSortCriteria = (val: SortCriteria) => {
    sessionSortCriteria = val;
    setSortCriteriaState(val);
  };

  const setSortAscending = (val: boolean) => {
    sessionSortAscending = val;
    setSortAscendingState(val);
  };

  // Collapsible Sidebars (Left Directory and Right Panel)
  const [showLeftSidebar, setShowLeftSidebar] = useState<boolean>(true);
  const [showRightSidebar, setShowRightSidebar] = useState<boolean>(true);

  // Horizontal Carousel scroll ref
  const carouselRef = useRef<HTMLDivElement>(null);

  // Context Menu State
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    track: AudioMetadata | null;
  }>({ visible: false, x: 0, y: 0, track: null });

  // 1. Géneros reales disponibles en la biblioteca (sin inventar, solo los existentes)
  const availableGenres = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of tracks) {
      if (t.genre && t.genre.trim()) {
        const g = t.genre.trim();
        map.set(g, (map.get(g) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [tracks]);

  // 2. Agrupar pistas según el Criterio Principal y Filtro Secundario
  const artistGroups = useMemo(() => {
    // Si hay un filtro secundario de género activo, pre-filtra los tracks
    const filteredTracks =
      selectedSecondaryGenre !== "ALL"
        ? tracks.filter((t) => t.genre && t.genre.trim() === selectedSecondaryGenre)
        : tracks;

    const map = new Map<string, AudioMetadata[]>();

    for (const track of filteredTracks) {
      let val: string | undefined | null = null;
      if (groupBy === "album_artist") val = track.album_artist;
      else if (groupBy === "artist") val = track.artist;
      else if (groupBy === "album") val = track.album;
      else if (groupBy === "genre") val = track.genre;
      else if (groupBy === "year") val = track.year ? String(track.year) : null;
      else if (groupBy === "publisher") val = track.publisher;

      const groupName = val && val.trim() ? val.trim() : "(Sin especificar)";

      if (!map.has(groupName)) {
        map.set(groupName, []);
      }
      map.get(groupName)!.push(track);
    }

    const result: {
      key: string;
      count: number;
      tracks: AudioMetadata[];
      totalPlays: number;
    }[] = [];

    map.forEach((grpTracks, key) => {
      const totalPlays = grpTracks.reduce(
        (acc, t) => acc + (trackStats[t.path]?.playCount || 0),
        0
      );
      result.push({
        key,
        count: grpTracks.length,
        tracks: grpTracks,
        totalPlays,
      });
    });

    return result;
  }, [tracks, groupBy, selectedSecondaryGenre, trackStats]);

  // Filter & Sort Artists for Left Directory Panel
  const sortedArtistGroups = useMemo(() => {
    let list = artistGroups;
    if (artistSearchQuery.trim()) {
      const q = artistSearchQuery.toLowerCase();
      list = list.filter((g) => g.key.toLowerCase().includes(q));
    }

    return [...list].sort((a, b) => {
      if (sortCriteria === "name") {
        const cmp = a.key.localeCompare(b.key, undefined, { sensitivity: "base" });
        return sortAscending ? cmp : -cmp;
      } else if (sortCriteria === "count") {
        const cmp = a.count - b.count;
        return sortAscending ? cmp : -cmp;
      } else if (sortCriteria === "plays") {
        const cmp = a.totalPlays - b.totalPlays;
        return sortAscending ? cmp : -cmp;
      }
      return 0;
    });
  }, [artistGroups, artistSearchQuery, sortCriteria, sortAscending]);

  // Active Artist selection (mantiene la clave seleccionada si sigue existiendo)
  const activeArtist = useMemo(() => {
    if (selectedArtistKey) {
      const found = sortedArtistGroups.find((g) => g.key === selectedArtistKey);
      if (found) return found;
    }
    return sortedArtistGroups[0] || null;
  }, [sortedArtistGroups, selectedArtistKey]);

  // Foto o pista representativa con carátula del artista activo
  const artistPhotoTrack = useMemo(() => {
    if (!activeArtist) return null;
    return activeArtist.tracks.find((t) => t.has_cover) || activeArtist.tracks[0];
  }, [activeArtist]);

  // 3. Classify Artist's Tracks into Releases (LPs vs Singles 45 RPM)
  const artistReleases = useMemo(() => {
    if (!activeArtist) return [];

    // Paso 1: Agrupar preliminarmente por disco físico / producción
    // Un LP o Single se identifica por su álbum + grupo, o por su número de catálogo,
    // o por su prefijo numérico de single (ej: "01", "02", "10", "20") + grupo,
    // o por su carpeta y nombre base si es single genérico.
    const discMap = new Map<string, {
      tracks: AudioMetadata[];
      rawAlbum: string;
      groupName: string;
      isExplicitGenericSingle: boolean;
      catalogNumber?: string;
      singleNumPrefix?: string;
      hasExplicitSingleFormat?: boolean;
    }>();

    for (const t of activeArtist.tracks) {
      const rawAlb = t.album && t.album.trim() ? t.album.trim() : "";
      const isGeneric = isGenericSingleAlbum(rawAlb);
      const group = getTrackGroup(t, activeArtist.key, groupBy);
      const catalog = t.catalog_number?.trim() || "";
      const folder = getTrackParentFolder(t.path);

      // Metadato explícito de formato (45, LP, EP, Cassette, CD)
      const rf = t.release_format?.trim().toUpperCase();
      const isExplicitSingleFormat = rf === "45" || rf === "SINGLE" || rf === "SENCILLO";
      const isExplicitLPFormat = rf === "LP";

      // Prefijo numérico si el álbum empieza por un número como "01", "02", "10", "20"...
      const singleNumPrefix = !isExplicitLPFormat ? getSingleNumberPrefix(rawAlb) : null;

      let discKey: string;

      if (catalog) {
        // Catálogo es el identificador físico más fiable
        discKey = `cat:::${catalog.toLowerCase()}:::${group.toLowerCase()}`;
      } else if (singleNumPrefix) {
        // Si el álbum empieza por un número (ej. "01 A1", "01 B1", "02 Lado A", "10", "20"),
        // se agrupan ambos lados bajo el mismo prefijo numérico de 45 y grupo musical
        discKey = `sgl_num:::${singleNumPrefix.toLowerCase()}:::${group.toLowerCase()}`;
      } else if (isExplicitSingleFormat) {
        // Si tiene formato explícito 45/Single, limpiamos el sufijo de lado si tiene álbum
        const cleanAlb = cleanSideSuffix(rawAlb);
        if (cleanAlb && !isGeneric) {
          discKey = `sgl_rf:::${cleanAlb.toLowerCase()}:::${group.toLowerCase()}`;
        } else {
          const baseName = cleanSideSuffix(t.title || t.filename);
          discKey = `sgl:::${folder.toLowerCase()}:::${baseName.toLowerCase()}:::${group.toLowerCase()}`;
        }
      } else if (!isGeneric) {
        // Álbum con nombre específico (ej. "Disco de Oro", "Invasión Musical")
        discKey = `alb:::${rawAlb.toLowerCase()}:::${group.toLowerCase()}`;
      } else {
        // Single genérico (sin álbum o álbum "Single"/"45 RPM"):
        // Usar carpeta y nombre base limpio para juntar los lados A y B del mismo disco físico
        const baseName = cleanSideSuffix(t.title || t.filename);
        discKey = `sgl:::${folder.toLowerCase()}:::${baseName.toLowerCase()}:::${group.toLowerCase()}`;
      }

      if (!discMap.has(discKey)) {
        discMap.set(discKey, {
          tracks: [],
          rawAlbum: rawAlb,
          groupName: group,
          isExplicitGenericSingle: isGeneric,
          catalogNumber: catalog || undefined,
          singleNumPrefix: singleNumPrefix || undefined,
          hasExplicitSingleFormat: isExplicitSingleFormat || undefined,
        });
      }
      const entry = discMap.get(discKey)!;
      entry.tracks.push(t);
      if (singleNumPrefix && !entry.singleNumPrefix) {
        entry.singleNumPrefix = singleNumPrefix;
      }
      if (isExplicitSingleFormat) {
        entry.hasExplicitSingleFormat = true;
      }
    }

    const releases: ReleaseContainer[] = [];

    discMap.forEach((entry, discKey) => {
      const discTracks = entry.tracks;
      const rawAlbum = entry.rawAlbum;
      const group = entry.groupName;

      // Calcular año unificado para todo el disco/producción (Lado A y B comparten siempre el mismo año)
      const unifiedYear = discTracks.reduce<number | undefined>((found, t) => {
        if (found !== undefined) return found;
        if (t.year && t.year > 0) return t.year;
        return undefined;
      }, undefined);

      // Sello / Publisher común
      const unifiedPublisher = discTracks.find((t) => t.publisher && t.publisher.trim())?.publisher?.trim();

      // Comprobar si algún track tiene formato explícito
      const hasExplicitSingleFormat =
        entry.hasExplicitSingleFormat ||
        discTracks.some((t) => {
          const rf = t.release_format?.trim().toUpperCase();
          return rf === "45" || rf === "SINGLE" || rf === "SENCILLO";
        });
      const isFormatLP = discTracks.some(
        (t) => t.release_format?.trim().toUpperCase() === "LP"
      );
      const hasSingleNumber = !!entry.singleNumPrefix;

      // Un release es Single / 45 RPM si:
      // 1. Tiene formato explícito "45" o "Single" (y no es LP)
      // 2. O empieza por prefijo numérico (ej: "01", "02", "10", "20") con <= 4 canciones y no es LP explícito
      // 3. O el álbum es genérico ("Single", "45 RPM", "Sencillo", etc.)
      // 4. O el nombre del álbum contiene palabras explícitas de single/45rpm
      const isSingle45 =
        !isFormatLP &&
        (hasExplicitSingleFormat ||
          (hasSingleNumber && discTracks.length <= 4) ||
          entry.isExplicitGenericSingle ||
          /\b(single|singles|45\s*rpm|45rpm|sencillo|sencillos|disco\s*de\s*45)\b/i.test(rawAlbum));

      // Ordenar internamente las pistas: Lado A antes que Lado B, o por track_number
      discTracks.sort((a, b) => {
        // 1. Por physical_side si existe
        const sideA = (a.physical_side || "").trim().toUpperCase();
        const sideB = (b.physical_side || "").trim().toUpperCase();
        if (sideA && sideB && sideA !== sideB) {
          if (sideA.startsWith("A") && !sideB.startsWith("A")) return -1;
          if (!sideA.startsWith("A") && sideB.startsWith("A")) return 1;
        }

        // 2. Por track_number si existe
        if (a.track_number && b.track_number && a.track_number !== b.track_number) {
          return a.track_number - b.track_number;
        }

        // 3. Por detección de Lado A / Lado B / A1 / B1 en álbum, título o filename
        const aText = `${a.album || ""} ${a.title || ""} ${a.filename}`.toLowerCase();
        const bText = `${b.album || ""} ${b.title || ""} ${b.filename}`.toLowerCase();
        const aIsA = /\b(a1|lado\s*a|cara\s*a|side\s*a|\(a\)|\[a\]|- a\b)\b/i.test(aText);
        const bIsA = /\b(a1|lado\s*a|cara\s*a|side\s*a|\(a\)|\[a\]|- a\b)\b/i.test(bText);
        const aIsB = /\b(b1|lado\s*b|cara\s*b|side\s*b|\(b\)|\[b\]|- b\b)\b/i.test(aText);
        const bIsB = /\b(b1|lado\s*b|cara\s*b|side\s*b|\(b\)|\[b\]|- b\b)\b/i.test(bText);

        if (aIsA && !bIsA) return -1;
        if (!aIsA && bIsA) return 1;
        if (!aIsB && bIsB) return -1;
        if (aIsB && !bIsB) return 1;

        return a.filename.localeCompare(b.filename, undefined, { numeric: true });
      });

      if (isSingle45) {
        const totalSinglePlays = discTracks.reduce(
          (acc, t) => acc + (trackStats[t.path]?.playCount || 0),
          0
        );
        const rep = discTracks.find((t) => t.has_cover || t.cover_base64) || discTracks[0];

        // Determinar título a mostrar para el Single:
        // Si tiene prefijo numérico ("01", "02"...), limpiar sufijos de lado de "01 A1" -> "01"
        let displayTitle = "";
        if (entry.singleNumPrefix) {
          const cleaned = cleanSideSuffix(rawAlbum);
          displayTitle = cleaned || entry.singleNumPrefix;
        } else if (rawAlbum && !entry.isExplicitGenericSingle) {
          displayTitle = cleanSideSuffix(rawAlbum) || rawAlbum;
        } else {
          displayTitle = cleanSideSuffix(discTracks[0].title || discTracks[0].filename) || "Single 45";
        }

        const badgeText = `45 (${discTracks.length} ${discTracks.length === 1 ? "tema" : "temas"})`;

        releases.push({
          id: `single-${discKey}`,
          isSingle: true,
          formatType: "Single",
          displayTitle,
          originalAlbumName: rawAlbum && !entry.isExplicitGenericSingle ? rawAlbum : undefined,
          groupName: group,
          year: unifiedYear,
          publisher: unifiedPublisher || rep.publisher,
          badgeText,
          tracks: discTracks,
          totalPlays: totalSinglePlays,
          repTrack: rep,
          discKey,
          discTrackIndex: 0,
        });
      } else {
        // Es un LP completo (o EP / Cassette / CD según tags y metadato release_format)
        const totalAlbumPlays = discTracks.reduce(
          (acc, t) => acc + (trackStats[t.path]?.playCount || 0),
          0
        );
        const rep = discTracks.find((t) => t.has_cover || t.cover_base64) || discTracks[0];
        const detectedFormat = detectFormatType(
          rawAlbum,
          false,
          "",
          discTracks[0]?.release_format
        );
        const badgeText = `${detectedFormat} (${discTracks.length} ${
          discTracks.length === 1 ? "tema" : "temas"
        })`;

        releases.push({
          id: `album-${discKey}`,
          isSingle: false,
          formatType: detectedFormat,
          displayTitle: rawAlbum || "Álbum sin título",
          originalAlbumName: rawAlbum,
          groupName: group,
          year: unifiedYear,
          publisher: unifiedPublisher || rep.publisher,
          badgeText,
          tracks: discTracks.sort(
            (a, b) => (a.track_number || 0) - (b.track_number || 0)
          ),
          totalPlays: totalAlbumPlays,
          repTrack: rep,
          discKey,
          discTrackIndex: 0,
        });
      }
    });

    // Determinar la cronología de los grupos con este cantante:
    // Identificar el año más antiguo en que grabó con cada grupo para ordenar grupos cronológicamente
    const groupEarliestYear = new Map<string, number>();
    releases.forEach((r) => {
      const g = (r.groupName || "").trim().toLowerCase();
      const yr = r.year && r.year > 0 ? r.year : 9999;
      const currentMin = groupEarliestYear.get(g) ?? 9999;
      if (yr < currentMin) {
        groupEarliestYear.set(g, yr);
      }
    });

    // Ordenamiento maestro solicitado:
    // 1. Grupos ordenados por el año más antiguo en que el cantante grabó con ellos (primer grupo primero)
    // 2. Para cada grupo, orden por Formato: LP -> Single (45 RPM) -> EP -> Cassette -> CD
    // 3. Para cada formato del mismo grupo, orden cronológico ascendente (el LP más antiguo primero: 1980, 1981...; el Single más antiguo primero)
    // 4. Desempate por título con orden numérico natural ("01", "02", "10"...)
    releases.sort((a, b) => {
      const groupA = (a.groupName || "").trim().toLowerCase();
      const groupB = (b.groupName || "").trim().toLowerCase();

      // Regla 1: Orden cronológico de los grupos
      if (groupA !== groupB) {
        const earliestA = groupEarliestYear.get(groupA) ?? 9999;
        const earliestB = groupEarliestYear.get(groupB) ?? 9999;
        if (earliestA !== earliestB) return earliestA - earliestB;
        return groupA.localeCompare(groupB);
      }

      // Regla 2: Formato (LP -> Single -> EP -> Cassette -> CD)
      const rankA = FORMAT_PRIORITY_ORDER[a.formatType || (a.isSingle ? "Single" : "LP")] ?? 9;
      const rankB = FORMAT_PRIORITY_ORDER[b.formatType || (b.isSingle ? "Single" : "LP")] ?? 9;
      if (rankA !== rankB) return rankA - rankB;

      // Regla 3: Año ascendente dentro del formato (más viejo primero)
      const yearA = a.year && a.year > 0 ? a.year : 9999;
      const yearB = b.year && b.year > 0 ? b.year : 9999;
      if (yearA !== yearB) return yearA - yearB;

      // Regla 4: Desempate por título natural numérico ("01", "02", "10"...)
      return a.displayTitle.localeCompare(b.displayTitle, undefined, { numeric: true });
    });

    return releases;
  }, [activeArtist, trackStats, groupBy]);

  // Active Release for Vinyl Hero Stage
  const currentRelease = useMemo(() => {
    if (selectedReleaseId) {
      const found = artistReleases.find((r) => r.id === selectedReleaseId);
      if (found) return found;
    }
    return artistReleases[0] || null;
  }, [artistReleases, selectedReleaseId]);

  // 4. Similar Artists calculation (100% Offline via similarityService)
  const similarArtists = useMemo(() => {
    if (!activeArtist) return [];
    return calculateSimilarArtists(
      activeArtist.key,
      tracks,
      8,
      groupBy === "album_artist" ? "album_artist" : "artist"
    );
  }, [activeArtist, tracks, groupBy]);

  // 5. Top Played Tracks for this Artist (for Right Panel and Tab 3)
  const topTracksForArtist = useMemo(() => {
    if (!activeArtist) return [];
    return [...activeArtist.tracks]
      .map((t) => ({
        track: t,
        playCount: trackStats[t.path]?.playCount || 0,
      }))
      .sort((a, b) => b.playCount - a.playCount)
      .slice(0, 10);
  }, [activeArtist, trackStats]);

  // Helper Actions
  const handlePlayAllArtist = () => {
    if (activeArtist && activeArtist.tracks.length > 0) {
      playTrack(activeArtist.tracks[0], activeArtist.tracks);
    }
  };

  const handlePlayRelease = (rel: ReleaseContainer) => {
    if (rel.tracks.length > 0) {
      playTrack(rel.tracks[0], rel.tracks);
    }
  };

  const handleSendToEditor = (trackList: AudioMetadata[]) => {
    if (trackList.length === 0) return;
    const paths = new Set(trackList.map((t) => t.path));
    useLibraryStore.setState({ selectedPaths: paths });
    setActiveTab("editor");
  };

  // Scroll carousel left/right
  const scrollCarousel = (direction: "left" | "right") => {
    if (carouselRef.current) {
      const scrollAmount = direction === "left" ? -550 : 550;
      carouselRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  // Close context menu on outside click
  useEffect(() => {
    const handleClickOutside = () => {
      if (contextMenu.visible) {
        setContextMenu({ visible: false, x: 0, y: 0, track: null });
      }
    };
    window.addEventListener("click", handleClickOutside);
    return () => window.removeEventListener("click", handleClickOutside);
  }, [contextMenu.visible]);

  return (
    <div className="flex-1 flex overflow-hidden bg-slate-100 dark:bg-[#050505] text-slate-900 dark:text-slate-100 font-sans select-none relative panel-contained">
      
      {/* ========================================================================= */}
      {/* COLUMNA 1: DIRECTORIO DE ARTISTAS / CANTANTES (Left Panel Colapsable) */}
      {/* ========================================================================= */}
      {showLeftSidebar && (
        <aside className={`${isLaptop ? "w-56 md:w-60" : "w-64 md:w-72"} flex-shrink-0 border-r border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-gradient-to-b dark:bg-[#06090d] dark:from-[#080c10] dark:to-[#050505] flex flex-col transition-all duration-300 animate-fade-in z-20`}>
          
          {/* Menú Desplegable "Navegar Por" y Filtro Secundario de Género Disponible */}
          <div className="p-2.5 border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#090d12] space-y-2">
            <div>
              <label className="text-[10px] font-mono text-emerald-400 font-bold mb-1 flex items-center justify-between uppercase tracking-wider">
                <span className="flex items-center gap-1">
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Navegar Por:</span>
                </span>
                <span className="text-slate-400 font-normal">{sortedArtistGroups.length}</span>
              </label>
              <div className="relative">
                <select
                  value={groupBy}
                  onChange={(e) => {
                    setGroupBy(e.target.value as GroupByField);
                    setSelectedSecondaryGenre("ALL");
                    setSelectedArtistKey(null);
                    setSelectedReleaseId(null);
                  }}
                  className="w-full bg-white dark:bg-[#0c1015] border border-slate-300 dark:border-white/[0.12] hover:border-slate-400 dark:hover:border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 transition shadow-inner cursor-pointer"
                >
                  <option value="album_artist">🎤 Cantantes</option>
                  <option value="artist">👥 Grupos</option>
                  <option value="album">💿 Álbumes</option>
                  <option value="genre">🎵 Géneros</option>
                  <option value="year">📅 Años</option>
                  <option value="publisher">🏛️ Disqueras / Sellos</option>
                </select>
              </div>
            </div>

            {/* Filtro Secundario Dinámico (Drill-Down: Géneros reales disponibles) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-mono text-slate-400 font-bold flex items-center gap-1 uppercase tracking-wider">
                  <Filter className="w-2.5 h-2.5 text-emerald-400" />
                  <span>Filtrar por Género:</span>
                </label>
                {selectedSecondaryGenre !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSecondaryGenre("ALL");
                      setSelectedArtistKey(null);
                      setSelectedReleaseId(null);
                    }}
                    className="text-[9px] text-emerald-400 hover:underline font-mono"
                  >
                    Limpiar
                  </button>
                )}
              </div>
              <select
                value={selectedSecondaryGenre}
                onChange={(e) => {
                  setSelectedSecondaryGenre(e.target.value);
                  setSelectedArtistKey(null);
                  setSelectedReleaseId(null);
                }}
                className="w-full bg-white dark:bg-[#0c1015] border border-slate-300 dark:border-white/[0.12] hover:border-slate-400 dark:hover:border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 transition shadow-inner cursor-pointer"
              >
                <option value="ALL">Todos los géneros ({availableGenres.length})</option>
                {availableGenres.map((g) => (
                  <option key={g.name} value={g.name}>
                    {g.name} ({g.count})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search Bar */}
          <div className="p-2.5 border-b border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-black/40">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-500" />
              <input
                type="text"
                value={artistSearchQuery}
                onChange={(e) => setArtistSearchQuery(e.target.value)}
                placeholder="Buscar en el catálogo..."
                className="w-full bg-white dark:bg-black/80 ring-1 ring-slate-300 dark:ring-white/[0.08] shadow-inner pl-8 pr-7 py-1 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-emerald-500/60 font-mono transition placeholder-slate-400 dark:placeholder-slate-500"
              />
              {artistSearchQuery && (
                <button
                  type="button"
                  onClick={() => setArtistSearchQuery("")}
                  className="absolute right-2 top-1.5 text-xs text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Sorting Bar: Ordenar por Mayor/Menor (Nombre, Temas, Plays) */}
          <div className="px-2.5 py-1.5 border-b border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-black/30 flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-400">
            <span className="text-slate-500 text-[10px] uppercase">Ordenar:</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (sortCriteria === "name") {
                    setSortAscending(!sortAscending);
                  } else {
                    setSortCriteria("name");
                    setSortAscending(true);
                  }
                }}
                className={`px-1.5 py-0.5 rounded text-[10px] transition ${
                  sortCriteria === "name"
                    ? "bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40"
                    : "text-slate-400 hover:text-white"
                }`}
                title="Ordenar por nombre alfabéticamente"
              >
                A-Z {sortCriteria === "name" ? (sortAscending ? "▲" : "▼") : ""}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (sortCriteria === "count") {
                    setSortAscending(!sortAscending);
                  } else {
                    setSortCriteria("count");
                    setSortAscending(false); // Default to most tracks first
                  }
                }}
                className={`px-1.5 py-0.5 rounded text-[10px] transition ${
                  sortCriteria === "count"
                    ? "bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40"
                    : "text-slate-400 hover:text-white"
                }`}
                title="Ordenar por número de temas o canciones"
              >
                N° Temas {sortCriteria === "count" ? (sortAscending ? "▲" : "▼") : ""}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (sortCriteria === "plays") {
                    setSortAscending(!sortAscending);
                  } else {
                    setSortCriteria("plays");
                    setSortAscending(false); // Default to most plays first
                  }
                }}
                className={`px-1.5 py-0.5 rounded text-[10px] transition ${
                  sortCriteria === "plays"
                    ? "bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40"
                    : "text-slate-400 hover:text-white"
                }`}
                title="Ordenar por reproducciones acumuladas"
              >
                Plays {sortCriteria === "plays" ? (sortAscending ? "▲" : "▼") : ""}
              </button>
            </div>
          </div>

          {/* Artists Scroll List */}
          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.03] explorer-list">
            {sortedArtistGroups.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 italic">
                No se encontraron resultados para "{artistSearchQuery}".
              </div>
            ) : (
              sortedArtistGroups.map((g) => {
                const isSelected = activeArtist?.key === g.key;
                const artistPlays = getArtistPlayCount(g.key) || g.totalPlays;

                // Extract initials for avatar
                const initials =
                  g.key
                    .split(" ")
                    .map((w) => w[0])
                    .filter(Boolean)
                    .slice(0, 2)
                    .join("")
                    .toUpperCase() || "♪";

                return (
                  <div
                    key={g.key}
                    onClick={() => {
                      setSelectedArtistKey(g.key);
                      setSelectedReleaseId(null);
                    }}
                    className={`p-2.5 text-xs flex items-center gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-gradient-to-r from-emerald-950/70 to-transparent text-emerald-200 border-l-4 border-emerald-400 font-semibold"
                        : "hover:bg-white/[0.03] text-slate-300"
                    }`}
                  >
                    {/* Real Cover Thumbnail or Initials Avatar */}
                    <ArtistAvatar
                      tracks={g.tracks}
                      isSelected={isSelected}
                      initials={initials}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{g.key}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-1.5">
                        <span>
                          {g.count} {g.count === 1 ? "tema" : "temas"}
                        </span>
                        {artistPlays > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-emerald-400 font-bold">▶ {artistPlays}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* ========================================================================= */}
      {/* COLUMNA 2: ÁREA CENTRAL DEL ARTISTA & ESTILO VINILO SHOWCASE */}
      {/* ========================================================================= */}
      <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-slate-100 dark:bg-[#050505]">
        {activeArtist ? (
          <>
            {/* =================================================================== */}
            {/* HEADER DEL ARTISTA: NOMBRE GRANDE + FOTO/AVATAR + STATS DESTACADAS  */}
            {/* Y POR DEBAJO: LAS 3 PESTAÑAS (Discografía, Voces Similares, Estadísticas) */}
            {/* =================================================================== */}
            <header className="border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#070b10] dark:bg-gradient-to-b dark:from-[#0a0f16] dark:via-[#070b10] dark:to-[#050505] flex flex-col flex-shrink-0 z-10 shadow-sm">
              
              {/* Renglón 1: Foto del Artista + Nombre Grande + Play All + Estadísticas Destacadas */}
              <div className={`px-4 ${isLaptop ? "pt-2 pb-1.5" : "pt-3.5 pb-2.5"} flex items-center justify-between gap-4`}>
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Botón para alternar Columna Izquierda (Directorio) */}
                  <button
                    type="button"
                    onClick={() => setShowLeftSidebar(!showLeftSidebar)}
                    className="p-1.5 rounded-lg bg-black/60 hover:bg-white/[0.08] border border-white/[0.1] text-slate-300 hover:text-white transition flex-shrink-0"
                    title={showLeftSidebar ? "Ocultar panel de directorio" : "Mostrar panel de directorio"}
                  >
                    {showLeftSidebar ? (
                      <ChevronLeft className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-emerald-400" />
                    )}
                  </button>

                  {/* Foto / Avatar del Artista o Grupo (Carga sin lag mediante caché lazy) */}
                  <div className={`${isLaptop ? "w-11 h-11" : "w-14 h-14"} rounded-lg overflow-hidden ring-2 ring-emerald-500/40 shadow-xl relative bg-black/60 flex-shrink-0 flex items-center justify-center`}>
                    {artistPhotoTrack ? (
                      <CoverArtImage
                        key={artistPhotoTrack.path}
                        track={artistPhotoTrack}
                        isSingle={false}
                        title={activeArtist.key}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-emerald-400 font-black text-lg">
                        {activeArtist.key
                          .split(" ")
                          .map((w) => w[0])
                          .filter(Boolean)
                          .slice(0, 2)
                          .join("")
                          .toUpperCase() || "♪"}
                      </span>
                    )}
                  </div>

                  {/* Nombre en Grande y Estadísticas Destacadas Debajo */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <h2 className={`${isLaptop ? "text-lg sm:text-xl" : "text-xl sm:text-2xl"} font-black text-white tracking-tight truncate max-w-md lg:max-w-xl`}>
                        {activeArtist.key}
                      </h2>
                      <button
                        type="button"
                        onClick={handlePlayAllArtist}
                        className="w-7 h-7 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shadow-[0_0_12px_rgba(52,211,153,0.4)] transition active:scale-95 flex-shrink-0"
                        title="Reproducir todo este artista"
                      >
                        <Play className="w-3.5 h-3.5 fill-slate-950 text-slate-950 ml-0.5" />
                      </button>
                    </div>

                    {/* Estadísticas Visibles y Legibles debajo del nombre */}
                    <div className={`flex items-center gap-2 ${isLaptop ? "text-[11px] mt-0.5" : "text-xs mt-1"} text-slate-300 font-mono truncate`}>
                      <span className="text-emerald-400 font-bold">
                        ▶ {getArtistPlayCount(activeArtist.key) || activeArtist.totalPlays} reproducciones
                      </span>
                      <span>·</span>
                      <span className="text-slate-200">
                        {artistReleases.length}{" "}
                        {artistReleases.length === 1
                          ? "producción"
                          : "producciones"}
                      </span>
                      <span>·</span>
                      <span className="text-slate-400">{activeArtist.count} temas locales</span>
                    </div>
                  </div>
                </div>

                {/* Botones de acción derecha y toggle de columna derecha */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* Selector de Densidad de Pantalla: Laptop vs Monitor */}
                  <div className="flex items-center rounded-lg bg-black/70 border border-white/[0.1] p-0.5 shadow-inner">
                    <button
                      type="button"
                      onClick={() => setDensityMode("laptop")}
                      className={`px-2 py-1 rounded-md text-[11px] font-mono flex items-center gap-1.5 transition-colors ${
                        isLaptop
                          ? "bg-emerald-500/25 text-emerald-300 font-bold border border-emerald-500/40 shadow-sm"
                          : "text-slate-400 hover:text-white"
                      }`}
                      title="Modo Laptop: Diseño compacto optimizado para pantallas de 13 a 15 pulgadas"
                    >
                      <Laptop className="w-3.5 h-3.5" />
                      <span className="hidden xl:inline">Laptop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDensityMode("monitor")}
                      className={`px-2 py-1 rounded-md text-[11px] font-mono flex items-center gap-1.5 transition-colors ${
                        !isLaptop
                          ? "bg-emerald-500/25 text-emerald-300 font-bold border border-emerald-500/40 shadow-sm"
                          : "text-slate-400 hover:text-white"
                      }`}
                      title="Modo Monitor: Diseño amplio para pantallas de 24 a 32+ pulgadas"
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span className="hidden xl:inline">Monitor</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSendToEditor(activeArtist.tracks)}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0e141c] hover:bg-slate-100 dark:hover:bg-[#151e2a] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-200 transition active:scale-95 flex items-center gap-1.5 shadow-sm"
                    title="Editar metadatos de este artista en el Editor"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                    <span className="hidden sm:inline">Editar Tags</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowRightSidebar(!showRightSidebar)}
                    className="p-1.5 rounded-lg bg-white dark:bg-black/60 hover:bg-slate-100 dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition shadow-sm"
                    title={showRightSidebar ? "Ocultar panel de reproducciones" : "Mostrar panel de reproducciones"}
                  >
                    {showRightSidebar ? (
                      <ChevronRight className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <ChevronLeft className="w-4 h-4 text-emerald-400" />
                    )}
                  </button>
                </div>
              </div>

              {/* Renglón 2 (POR DEBAJO DEL NOMBRE E INFORMACIÓN): Las 3 Pestañas */}
              <nav className="px-4 border-t border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-[#070a0e] flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveArtistTab("disco")}
                  className={`py-2 px-3 border-b-2 text-xs font-bold flex items-center gap-1.5 transition ${
                    activeArtistTab === "disco"
                      ? "border-emerald-400 text-emerald-400"
                      : "border-transparent text-slate-400 hover:text-white font-medium"
                  }`}
                >
                  <Disc className="w-3.5 h-3.5" />
                  <span>Discografía</span>
                  <span className="px-1.5 py-0.2 rounded bg-white/[0.06] text-[10px] font-mono text-slate-300">
                    {artistReleases.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveArtistTab("similares")}
                  className={`py-2 px-3 border-b-2 text-xs font-bold flex items-center gap-1.5 transition ${
                    activeArtistTab === "similares"
                      ? "border-emerald-400 text-emerald-400"
                      : "border-transparent text-slate-400 hover:text-white font-medium"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Voces Similares / Artistas Afines</span>
                  <span className="px-1.5 py-0.2 rounded bg-white/[0.06] text-[10px] font-mono text-slate-300">
                    {similarArtists.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveArtistTab("metricas")}
                  className={`py-2 px-3 border-b-2 text-xs font-bold flex items-center gap-1.5 transition ${
                    activeArtistTab === "metricas"
                      ? "border-emerald-400 text-emerald-400"
                      : "border-transparent text-slate-400 hover:text-white font-medium"
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Estadísticas</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveArtistTab("versiones")}
                  className={`py-2 px-3 border-b-2 text-xs font-bold flex items-center gap-1.5 transition ${
                    activeArtistTab === "versiones"
                      ? "border-emerald-400 text-emerald-400"
                      : "border-transparent text-slate-400 hover:text-white font-medium"
                  }`}
                >
                  <ScrollText className="w-3.5 h-3.5" />
                  <span>Versiones (Letras)</span>
                </button>
              </nav>
            </header>

            {/* =================================================================== */}
            {/* PESTAÑA 1: DISCOGRAFÍA ESTILO SHOWCASE VINILO + TRACKLIST + CARRUSEL */}
            {/* =================================================================== */}
            {activeArtistTab === "disco" && (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                
                {/* ÁREA CENTRAL SUPERIOR: VINILO DESLIZADO (IZQ) + LISTA DE TEMAS DIRECTA (DER) */}
                {currentRelease ? (
                  <div className={`flex-1 min-h-0 flex flex-col md:flex-row items-stretch ${isLaptop ? "gap-3 p-2.5 sm:p-3" : "gap-4 p-4"} overflow-hidden`}>
                    
                    {/* IZQUIERDA: PORTADA DE ÁLBUM CENTRADA (LIMPIA, SIN ELEMENTOS QUE PISEN LA INTERFAZ) */}
                    <div className={`flex-shrink-0 flex flex-col items-center justify-start relative py-1 px-2 ${isLaptop ? "w-[170px] sm:w-[190px] md:w-[210px]" : "w-[240px] sm:w-[260px] md:w-[280px]"} mx-auto md:mx-0 overflow-y-auto [&::-webkit-scrollbar]:w-1`}>
                      
                      {/* Portada Cuadrada con Doble Bisel y Sombra Profunda */}
                      <div className={`${isLaptop ? "w-36 h-36 sm:w-40 sm:h-40" : "w-56 h-56 sm:w-60 sm:h-60"} rounded-lg overflow-hidden shadow-[0_20px_45px_rgba(0,0,0,0.95)] ring-1 ring-white/[0.14] border border-white/[0.05] bg-[#0c1016] relative flex-shrink-0 group`}>
                        <CoverArtImage
                          key={currentRelease.repTrack?.path || currentRelease.id}
                          track={currentRelease.repTrack}
                          isSingle={currentRelease.isSingle}
                          title={currentRelease.displayTitle}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />

                        {/* Badge de Formato en la esquina superior izquierda */}
                        <div className={`absolute ${isLaptop ? "top-1.5 left-1.5" : "top-2 left-2"} z-20`}>
                          <span
                            className={`${isLaptop ? "px-1.5 py-0.2 text-[8px]" : "px-2 py-0.5 text-[9px]"} rounded-md font-mono font-bold border ${
                              currentRelease.isSingle
                                ? "bg-rose-950/80 text-rose-300 border-rose-500/40"
                                : "bg-black/80 text-amber-300 border-amber-500/30"
                            }`}
                          >
                            {currentRelease.badgeText}
                          </span>
                        </div>

                        {/* Botón flotante Play al hacer hover sobre la portada */}
                        <button
                          type="button"
                          onClick={() => handlePlayRelease(currentRelease)}
                          className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center z-20 cursor-pointer"
                          title="Reproducir desde el inicio"
                        >
                          <div className={`${isLaptop ? "w-9 h-9" : "w-12 h-12"} rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-[0_0_20px_rgba(52,211,153,0.5)] active:scale-95 transition-transform`}>
                            <Play className={`${isLaptop ? "w-4 h-4" : "w-5 h-5"} fill-slate-950 ml-0.5`} />
                          </div>
                        </button>
                      </div>

                      {/* Información bajo la carátula en Cascada Visual Estilizada */}
                      <div className={`${isLaptop ? "mt-2 max-w-[190px] sm:max-w-[210px] gap-0.5" : "mt-3.5 max-w-[280px] sm:max-w-[320px] gap-1"} text-center z-10 w-full flex flex-col items-center`}>
                        {/* 1. Título de la Producción (Álbum / Single) */}
                        <div className="w-full">
                          <HoverMarqueeText
                            text={currentRelease.displayTitle}
                            className={`${isLaptop ? "text-sm sm:text-base font-bold" : "text-base sm:text-lg font-black"} text-white tracking-tight leading-tight text-center`}
                          />
                        </div>

                        {/* 2. Cantante / Artista Principal */}
                        <div className={`flex items-center justify-center gap-1.5 ${isLaptop ? "text-[11px]" : "text-xs mt-0.5"} text-emerald-300 font-medium`}>
                          <User className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                          <span className="truncate">{activeArtist.key}</span>
                        </div>

                        {/* 3. Grupo (si difiere del cantante) */}
                        {currentRelease.groupName && currentRelease.groupName.toLowerCase() !== activeArtist.key.toLowerCase() && (
                          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-300 font-semibold">
                            <Users className="w-3.5 h-3.5 text-teal-400 flex-shrink-0" />
                            <span className="truncate">{currentRelease.groupName}</span>
                          </div>
                        )}

                        {/* 4. Cascada de Metadatos de Producción: Año, Sello y Formato */}
                        <div className={`flex flex-wrap items-center justify-center ${isLaptop ? "gap-1 mt-0.5 pt-1 text-[10px]" : "gap-1.5 mt-1 pt-1.5 text-[11px]"} border-t border-white/[0.08] w-full font-mono`}>
                          {currentRelease.year && (
                            <span className="px-2 py-0.5 rounded-md bg-white/[0.06] text-slate-300 border border-white/[0.08] flex items-center gap-1 shadow-sm">
                              <Calendar className="w-3 h-3 text-amber-400" />
                              <span>{currentRelease.year}</span>
                            </span>
                          )}

                          {currentRelease.publisher && (
                            <span
                              className="px-2 py-0.5 rounded-md bg-white/[0.06] text-slate-300 border border-white/[0.08] flex items-center gap-1 max-w-[150px] truncate shadow-sm"
                              title={`Sello discográfico: ${currentRelease.publisher}`}
                            >
                              <Disc className="w-3 h-3 text-sky-400 flex-shrink-0" />
                              <span className="truncate">{currentRelease.publisher}</span>
                            </span>
                          )}

                          <span
                            className={`px-2 py-0.5 rounded-md border font-semibold shadow-sm ${
                              currentRelease.isSingle
                                ? "bg-rose-950/40 text-rose-300 border-rose-500/30"
                                : "bg-emerald-950/40 text-emerald-300 border-emerald-500/30"
                            }`}
                          >
                            {currentRelease.badgeText}
                          </span>
                        </div>
                      </div>

                    </div>

                    {/* DERECHA: LISTADO DIRECTO DE TEMAS */}
                    <div className="flex-1 min-w-0 flex flex-col bg-white dark:bg-[#070b10] border border-slate-200 dark:border-white/[0.08] rounded-lg overflow-hidden shadow-sm dark:shadow-2xl">
                      
                      {/* Cabecera del Listado con Botón de Reproducción Integrado */}
                      <div className="p-2.5 sm:p-3 bg-slate-50 dark:bg-black/40 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-2 flex-shrink-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-bold text-white truncate">Listado de Canciones</span>
                          <span className="text-[10px] font-mono text-slate-400">
                            ({currentRelease.tracks.length} {currentRelease.tracks.length === 1 ? "tema" : "temas"})
                          </span>
                          <button
                            type="button"
                            onClick={() => handlePlayRelease(currentRelease)}
                            className="ml-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 flex-shrink-0"
                            title="Reproducir este lanzamiento"
                          >
                            <Play className="w-3 h-3 fill-emerald-300" />
                            <span className="hidden sm:inline">Reproducir {currentRelease.isSingle ? "Single" : "Álbum"}</span>
                          </button>
                        </div>
                      </div>

                      {/* Tabla scrolleable de Canciones */}
                      <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-black/20 [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-emerald-500/40">
                        <table className="w-full text-left text-xs table-fixed">
                          <colgroup>
                            <col className="w-9" />
                            <col className="w-[36%]" />
                            <col className="w-[24%]" />
                            <col className="w-16" />
                            <col className="w-14" />
                            <col className="w-12" />
                            <col className="w-14" />
                            <col className="w-12" />
                          </colgroup>
                          <thead className="sticky top-0 bg-slate-100 dark:bg-[#0B0F12] text-slate-700 dark:text-slate-400 font-mono text-[10px] uppercase border-b border-slate-200 dark:border-white/[0.06] z-10 shadow-sm">
                            <tr>
                              <th className={`${isLaptop ? "py-1.5 px-2" : "py-2 px-2.5"} text-center`}>#</th>
                              <th className={`${isLaptop ? "py-1.5 px-2" : "py-2 px-2.5"}`}>Título</th>
                              <th className={`${isLaptop ? "py-1.5 px-2" : "py-2 px-2.5"}`}>
                                {groupBy === "artist" ? "Cantante" : "Grupo"}
                              </th>
                              <th className="py-2 px-1 text-center">Formato</th>
                              <th className="py-2 px-1 text-center">BPM</th>
                              <th className="py-2 px-1 text-center">Key</th>
                              <th className="py-2 px-1 text-center">Duración</th>
                              <th className="py-2 px-2.5 text-right">Plays</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.03]">
                            {currentRelease.tracks.map((track, idx) => {
                              const isThisTrackPlaying =
                                currentTrack?.path === track.path && isPlaying;
                              const isThisTrackCurrent =
                                currentTrack?.path === track.path;
                              const playCount = getTrackPlayCount(track.path);

                              return (
                                <tr
                                  key={track.path}
                                  onDoubleClick={() =>
                                    playTrack(track, currentRelease.tracks)
                                  }
                                  onContextMenu={(e) => {
                                    e.preventDefault();
                                    setContextMenu({
                                      visible: true,
                                      x: e.clientX,
                                      y: e.clientY,
                                      track,
                                    });
                                  }}
                                  className={`group cursor-pointer transition-colors ${
                                    isThisTrackCurrent
                                      ? "bg-emerald-950/40 text-emerald-200 border-l-2 border-emerald-400"
                                      : "hover:bg-white/[0.03] text-slate-300"
                                  }`}
                                >
                                  <td className="py-1.5 px-2 text-center text-slate-500 font-mono tabular-nums text-[11px]">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (isThisTrackPlaying) {
                                          usePlayerStore.getState().pause();
                                        } else {
                                          playTrack(track, currentRelease.tracks);
                                        }
                                      }}
                                      className="w-5 h-5 flex items-center justify-center mx-auto hover:text-emerald-400 transition"
                                      title={isThisTrackPlaying ? "Pausar pista" : "Reproducir pista"}
                                    >
                                      {isThisTrackPlaying ? (
                                        <>
                                          <span className="text-emerald-400 font-bold animate-pulse group-hover:hidden">
                                            ▶
                                          </span>
                                          <Pause className="w-3.5 h-3.5 hidden group-hover:inline fill-emerald-400 text-emerald-400" />
                                        </>
                                      ) : isThisTrackCurrent ? (
                                        <>
                                          <span className="text-emerald-400 font-bold group-hover:hidden">
                                            ❚❚
                                          </span>
                                          <Play className="w-3.5 h-3.5 hidden group-hover:inline fill-emerald-400 text-emerald-400" />
                                        </>
                                      ) : (
                                        <>
                                          <span className="group-hover:hidden tabular-nums font-mono">
                                            {currentRelease.isSingle && track.physical_side
                                              ? track.physical_side
                                              : (track.track_number || idx + 1)}
                                          </span>
                                          <Play className="w-3.5 h-3.5 hidden group-hover:inline fill-emerald-400 text-emerald-400" />
                                        </>
                                      )}
                                    </button>
                                  </td>

                                  <td className="py-1.5 px-2.5 overflow-hidden">
                                    <HoverMarqueeText
                                      text={track.title || track.filename}
                                      className="font-semibold text-white group-hover:text-emerald-300 text-xs"
                                    />
                                  </td>

                                  <td className="py-1.5 px-2.5 text-slate-300 overflow-hidden">
                                    <HoverMarqueeText
                                      text={groupBy === "artist" ? track.album_artist || "-" : track.artist || "-"}
                                      className="text-slate-300 text-xs"
                                    />
                                  </td>

                                  <td className="py-1.5 px-1 text-center">
                                    <FormatBadge format={track.format} size="xs" />
                                  </td>

                                  <td className="py-1.5 px-1 text-center font-mono">
                                    {track.bpm ? (
                                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-bold tabular-nums">
                                        {track.bpm.toFixed(1)}
                                      </span>
                                    ) : (
                                      "-"
                                    )}
                                  </td>

                                  <td className="py-1.5 px-1 text-center font-mono">
                                    {track.initial_key ? (
                                      <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 text-[10px] font-bold">
                                        {track.initial_key}
                                      </span>
                                    ) : (
                                      "-"
                                    )}
                                  </td>

                                  <td className="py-1.5 px-1 text-center font-mono tabular-nums text-slate-300">
                                    {track.duration_secs && track.duration_secs > 0
                                      ? `${Math.floor(track.duration_secs / 60)}:${String(
                                          Math.floor(track.duration_secs % 60)
                                        ).padStart(2, "0")}`
                                      : "-"}
                                  </td>

                                  <td className="py-1.5 px-2.5 text-right font-mono tabular-nums text-emerald-300 font-bold">
                                    {playCount > 0 ? playCount : "0"}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                    </div>

                  </div>
                ) : null}

                {/* CARRUSEL INFERIOR DE ÁLBUMES Y SINGLES */}
                <div className={`border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#07090c] ${isLaptop ? "p-1.5 pb-2" : "p-2.5"} flex-shrink-0 relative`}>
                  
                  {/* Encabezado del Carrusel con Controles de Desplazamiento */}
                  <div className={`flex items-center justify-between ${isLaptop ? "mb-1" : "mb-1.5"} px-1`}>
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold tracking-wider">
                      Producciones Discográficas ({artistReleases.length})
                    </span>
                    
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollCarousel("left")}
                        className="p-1 rounded bg-black/60 hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 hover:text-white transition"
                        title="Desplazar a la izquierda"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollCarousel("right")}
                        className="p-1 rounded bg-black/60 hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 hover:text-white transition"
                        title="Desplazar a la derecha"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Fila Horizontal Scrolleable */}
                  <div
                    ref={carouselRef}
                    className={`flex items-center ${isLaptop ? "gap-2 pb-1.5" : "gap-3 pb-2.5"} overflow-x-auto scroll-smooth select-none [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:bg-white/[0.06] [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:border [&::-webkit-scrollbar-track]:border-white/[0.08] [&::-webkit-scrollbar-thumb]:bg-gradient-to-r [&::-webkit-scrollbar-thumb]:from-emerald-500 [&::-webkit-scrollbar-thumb]:via-teal-400 [&::-webkit-scrollbar-thumb]:to-emerald-400 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:shadow-[0_0_12px_rgba(52,211,153,0.7)] [&::-webkit-scrollbar-thumb:hover]:from-emerald-400 [&::-webkit-scrollbar-thumb:hover]:to-teal-300`}
                  >
                    {artistReleases.map((rel) => {
                      const isSelectedRel = currentRelease?.id === rel.id;
                      return (
                        <div
                          key={rel.id}
                          onClick={() => setSelectedReleaseId(rel.id)}
                          onDoubleClick={() => handlePlayRelease(rel)}
                          className={`flex-shrink-0 ${isLaptop ? "w-28 sm:w-32 p-1.5" : "w-44 sm:w-48 md:w-52 lg:w-56 p-2.5"} bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] rounded-lg transition-colors group cursor-pointer border active:translate-y-[1px] ${
                            isSelectedRel
                              ? "border-emerald-400 ring-2 ring-emerald-500/40 bg-emerald-950/20 scale-[1.02]"
                              : "border-white/[0.08] hover:border-emerald-500/40 hover:scale-[1.01]"
                          }`}
                        >
                          {/* Cuadrado de Portada con Badge */}
                          <div className={`aspect-square rounded-md bg-black border border-white/[0.08] relative overflow-hidden flex flex-col items-center justify-center text-center ${isLaptop ? "mb-1" : "mb-2"}`}>
                            <CoverArtImage
                              key={rel.repTrack?.path || rel.id}
                              track={rel.repTrack}
                              isSingle={rel.isSingle}
                              title={rel.displayTitle}
                            />

                            {/* Badge */}
                            <span
                              className={`absolute ${isLaptop ? "top-1 left-1 px-1.5 py-0.2 text-[8px]" : "top-1.5 left-1.5 px-2 py-0.5 text-[9px]"} rounded font-mono font-bold border ${
                                rel.isSingle
                                  ? "bg-red-950/90 text-red-300 border-red-500/40"
                                  : rel.formatType === "EP"
                                  ? "bg-purple-950/90 text-purple-300 border-purple-500/40"
                                  : rel.formatType === "Cassette"
                                  ? "bg-cyan-950/90 text-cyan-300 border-cyan-500/40"
                                  : rel.formatType === "CD"
                                  ? "bg-sky-950/90 text-sky-300 border-sky-500/40"
                                  : "bg-black/80 text-amber-300 border-amber-500/30"
                              }`}
                            >
                              {rel.isSingle ? "45" : (rel.formatType || "LP")}
                            </span>

                            {/* Overlay Play Icon on Hover */}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <div className={`${isLaptop ? "w-8 h-8" : "w-11 h-11"} rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-lg active:scale-95 transition-transform`}>
                                <Play className={`${isLaptop ? "w-3.5 h-3.5" : "w-5 h-5"} fill-slate-950 ml-0.5`} />
                              </div>
                            </div>
                          </div>

                          <h5
                            className={`${isLaptop ? "text-[11px]" : "text-xs sm:text-sm"} font-bold text-white truncate group-hover:text-emerald-300`}
                            title={rel.displayTitle}
                          >
                            {rel.displayTitle}
                          </h5>

                          {rel.groupName && rel.groupName.toLowerCase() !== activeArtist.key.toLowerCase() && (
                            <p
                              className={`${isLaptop ? "text-[10px]" : "text-[11px]"} text-emerald-400/90 truncate font-mono mt-0.5`}
                              title={rel.groupName}
                            >
                              {rel.groupName}
                            </p>
                          )}

                          <div className={`flex items-center justify-between ${isLaptop ? "text-[10px] mt-1 pt-0.5" : "text-[11px] mt-1.5 pt-1"} text-slate-400 font-mono tabular-nums border-t border-white/[0.04]`}>
                            <span>{rel.year || "—"}</span>
                            {rel.totalPlays > 0 && (
                              <span className="text-emerald-400 font-bold tabular-nums">
                                ▶ {rel.totalPlays}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                </div>

              </div>
            )}

            {/* =================================================================== */}
            {/* PESTAÑA 2: VOCES SIMILARES / ARTISTAS AFINES */}
            {/* =================================================================== */}
            {activeArtistTab === "similares" && (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="bg-[#0b1016] border border-white/[0.08] p-4 rounded-xl flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <span>Motor de Afinidad y Similaridad Sonora Local</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Calculado en tu PC analizando coincidencia de época, géneros compartidos, sello discográfico y tempo (100% offline).
                    </p>
                  </div>
                </div>

                {similarArtists.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500 italic">
                    No se encontraron artistas afines en la biblioteca cargada actualmente.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {similarArtists.map((sim) => (
                      <div
                        key={sim.artistName}
                        className="bg-gradient-to-b from-[#0e141c] to-[#070a0e] border border-white/[0.08] hover:border-emerald-500/40 p-3.5 rounded-xl flex items-center justify-between transition group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#1c2633] to-[#090d12] border border-white/[0.1] flex items-center justify-center font-bold text-emerald-400 text-sm flex-shrink-0">
                            {sim.artistName
                              .split(" ")
                              .map((w) => w[0])
                              .filter(Boolean)
                              .slice(0, 2)
                              .join("")
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-white truncate group-hover:text-emerald-300">
                              {sim.artistName}
                            </h4>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                              {sim.eraRange ? `Época: ${sim.eraRange}` : ""}{" "}
                              {sim.sharedPublishers.length > 0
                                ? ` · Sello: ${sim.sharedPublishers[0]}`
                                : ""}
                            </div>
                            <div className="text-[10px] text-emerald-400 font-mono mt-1 flex items-center gap-1.5">
                              <span className="font-bold">
                                {sim.affinityScore}% Afinidad
                              </span>
                              <span>·</span>
                              <span className="text-slate-500">
                                {sim.trackCount} pistas locales
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedArtistKey(sim.artistName);
                            setActiveArtistTab("disco");
                            setSelectedReleaseId(null);
                          }}
                          className="px-2.5 py-1.5 rounded bg-white dark:bg-[#131b24] hover:bg-slate-100 dark:hover:bg-[#1a2533] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/[0.08] text-xs font-mono flex items-center gap-1 transition flex-shrink-0 active:scale-95 ml-2 shadow-sm"
                        >
                          <span>Ver</span>
                          <ChevronRight className="w-3 h-3 text-emerald-400" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* =================================================================== */}
            {/* PESTAÑA 3: ESTADÍSTICAS */}
            {/* =================================================================== */}
            {activeArtistTab === "metricas" && (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {/* 3 Metric Summary Cards */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-[#0b1016] border border-white/[0.08] p-3.5 rounded-xl font-mono shadow-sm">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider">
                      Total Reproducciones
                    </span>
                    <div className="text-2xl font-black text-emerald-400 mt-1 tabular-nums">
                      {getArtistPlayCount(activeArtist.key) ||
                        activeArtist.totalPlays}
                    </div>
                    <span className="text-[10px] text-slate-500">
                      Historial persistido en PC
                    </span>
                  </div>

                  <div className="bg-[#0b1016] border border-white/[0.08] p-3.5 rounded-xl font-mono shadow-sm">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider">
                      Tempo Promedio (BPM)
                    </span>
                    <div className="text-2xl font-black text-sky-400 mt-1 tabular-nums">
                      {(() => {
                        const bpms = activeArtist.tracks
                          .map((t) => t.bpm)
                          .filter(Boolean) as number[];
                        if (bpms.length === 0) return "—";
                        return (
                          bpms.reduce((a, b) => a + b, 0) / bpms.length
                        ).toFixed(1);
                      })()}
                    </div>
                    <span className="text-[10px] text-slate-500">
                      Velocidad habitual de interpretación
                    </span>
                  </div>

                  <div className="bg-[#0b1016] border border-white/[0.08] p-3.5 rounded-xl font-mono shadow-sm">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider">
                      Tonalidad Predilecta
                    </span>
                    <div className="text-2xl font-black text-amber-400 mt-1">
                      {(() => {
                        const keys = activeArtist.tracks
                          .map((t) => t.initial_key)
                          .filter(Boolean) as string[];
                        if (keys.length === 0) return "—";
                        const modeMap: Record<string, number> = {};
                        keys.forEach(
                          (k) => (modeMap[k] = (modeMap[k] || 0) + 1)
                        );
                        return Object.entries(modeMap).sort(
                          (a, b) => b[1] - a[1]
                        )[0][0];
                      })()}
                    </div>
                    <span className="text-[10px] text-slate-500">
                      Clave armónica Camelot
                    </span>
                  </div>
                </div>

                {/* Top 10 Canciones Más Reproducidas de este Artista */}
                <div className="bg-gradient-to-b from-[#0e141c] to-[#070a0e] border border-white/[0.08] rounded-xl overflow-hidden shadow-lg">
                  <div className="p-3 bg-black/40 border-b border-white/[0.08] flex justify-between items-center text-xs">
                    <span className="font-bold text-white">
                      Top Canciones Más Escuchadas de {activeArtist.key}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400">
                      Contabilizado automáticamente
                    </span>
                  </div>

                  <div className="divide-y divide-white/[0.03] text-xs">
                    {topTracksForArtist.map(({ track, playCount }, idx) => (
                      <div
                        key={track.path}
                        onDoubleClick={() =>
                          playTrack(track, activeArtist.tracks)
                        }
                        className="p-2.5 flex items-center justify-between hover:bg-white/[0.03] cursor-pointer transition active:scale-[0.99]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-5 text-center font-mono font-bold tabular-nums ${
                              idx === 0 ? "text-amber-400" : "text-slate-400"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">
                              {track.title || track.filename}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono truncate">
                              {track.album || "Single"}{" "}
                              {track.year ? `(${track.year})` : ""}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 font-mono tabular-nums flex-shrink-0">
                          <span className="text-emerald-400 font-bold tabular-nums">
                            {playCount} plays
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================== */}
            {/* PESTAÑA 4: DETECTOR DE VERSIONES POR LETRA */}
            {/* =================================================================== */}
            {activeArtistTab === "versiones" && (
              <LyricMatchesView />
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-xs p-8 text-center">
            <Disc className="w-12 h-12 text-slate-700 mb-3" />
            <p className="font-semibold text-slate-400 text-sm">
              No hay pistas cargadas
            </p>
            <p className="mt-1">
              Selecciona una carpeta o biblioteca en la pestaña de Editor para explorar.
            </p>
          </div>
        )}
      </main>

      {/* ========================================================================= */}
      {/* COLUMNA 3: MÁS REPRODUCIDAS & AHORA SUENA (Right Panel Colapsable) */}
      {/* ========================================================================= */}
      {showRightSidebar && (
        <aside className={`${isLaptop ? "w-56 md:w-60" : "w-64 md:w-72"} flex-shrink-0 border-l border-white/[0.08] bg-[#07090c] flex flex-col transition-all duration-300 animate-fade-in z-20`}>
          {/* Top Played Header */}
          <div className="p-3 border-b border-white/[0.08] bg-[#090d12] flex items-center justify-between flex-shrink-0">
            <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold tracking-wider">
              Top Más Reproducidas
            </span>
            <span className="text-[10px] font-mono text-slate-500">Del Artista</span>
          </div>

          {/* Top Scroll List - Ocupa todo el alto disponible */}
          <div className="p-2 flex-1 overflow-y-auto space-y-1 text-xs">
            {topTracksForArtist.length === 0 ? (
              <div className="p-4 text-center text-slate-500 text-[11px] italic">
                No hay reproducciones registradas aún.
              </div>
            ) : (
              topTracksForArtist.map(({ track, playCount }) => (
                <div
                  key={track.path}
                  onDoubleClick={() =>
                    playTrack(track, activeArtist?.tracks || [track])
                  }
                  className="p-2 rounded-lg bg-black/40 hover:bg-white/[0.03] border border-white/[0.04] flex items-center justify-between cursor-pointer transition active:scale-[0.98] group"
                  title="Doble clic para reproducir"
                >
                  <div className="truncate pr-2">
                    <div className="font-medium text-white truncate group-hover:text-emerald-300">
                      {track.title || track.filename}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">
                      {track.album || "Single"}
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums flex-shrink-0">
                    {playCount}
                  </span>
                </div>
              ))
            )}
          </div>
        </aside>
      )}

      {/* ========================================================================= */}
      {/* MENÚ CONTEXTUAL */}
      {/* ========================================================================= */}
      {contextMenu.visible && contextMenu.track && (
        <div
          style={{ top: contextMenu.y, left: contextMenu.x }}
          className="fixed z-50 w-56 bg-white dark:bg-[#0c1218] border border-slate-200 dark:border-white/[0.12] rounded-xl shadow-xl dark:shadow-[0_15px_35px_rgba(0,0,0,0.95)] py-1.5 text-xs text-slate-800 dark:text-slate-200 font-sans divide-y divide-slate-100 dark:divide-white/[0.06] animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Grupo 1: Reproducción */}
          <div className="py-1">
            <button
              type="button"
              onClick={() => {
                if (contextMenu.track) playTrack(contextMenu.track);
                setContextMenu({ visible: false, x: 0, y: 0, track: null });
              }}
              className="w-full px-3 py-1.5 text-left hover:bg-emerald-50 dark:hover:bg-emerald-500/20 text-slate-700 hover:text-emerald-700 dark:text-slate-200 dark:hover:text-emerald-300 flex items-center gap-2 transition"
            >
              <Play className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Reproducir ahora</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (contextMenu.track) addToQueue(contextMenu.track);
                setContextMenu({ visible: false, x: 0, y: 0, track: null });
              }}
              className="w-full px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-200 flex items-center gap-2 transition"
            >
              <ListPlus className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Añadir a la cola</span>
            </button>
          </div>

          {/* Grupo 2: Metadatos y Archivo Local */}
          <div className="py-1">
            <button
              type="button"
              onClick={() => {
                if (contextMenu.track) {
                  useLibraryStore.setState({
                    selectedPaths: new Set([contextMenu.track.path]),
                  });
                  setActiveTab("editor");
                }
                setContextMenu({ visible: false, x: 0, y: 0, track: null });
              }}
              className="w-full px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-200 flex items-center gap-2 transition"
            >
              <Edit3 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Editar metadatos en Editor</span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
