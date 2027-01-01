import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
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
  Star,
  Activity,
  ChevronRight,
  ChevronLeft,
  Filter,
  User,
  Users,
  Calendar,
  Laptop,
  Monitor,
  Music2,
  ListMusic,
  Mic2,
  Building2,
  BarChart3,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useNavigationStore } from "../../stores/useNavigationStore";
import { useStatsStore } from "../../stores/useStatsStore";
import { useShallow } from "zustand/react/shallow";
import { calculateEntityAffinity, getAffinityWeights, normalizeAffinityKey } from "./entityAffinity";
import { buildAffinityMatches } from "./affinityPresentation";
import { DominantCoverThumb } from "./DominantCoverThumb";
import { AudioMetadata } from "../../types";
import { formatRatingValue } from "../../lib/rating";
import { LyricMatchesView } from "./LyricMatchesView";
import { FormatBadge } from "../../components/FormatBadge";
import { HoverMarqueeText } from "../../components/HoverMarqueeText";
import {
  buildCategoryStats,
  getEntityDimensions,
  getLibraryTotals,
  type StatDimension,
  type StatMetric,
} from "./libraryStats";

import {
  type GroupByField,
  type SortCriteria,
  type ReleaseContainer,
  FORMAT_PRIORITY_ORDER,
  detectFormatType,
  getTrackParentFolder,
  cleanSideSuffix,
  getSingleNumberPrefix,
  isGenericSingleAlbum,
  getTrackGroup,
  getTrackGroupValues,
  getEntityLabels,
  buildAllTracksByKey,
  buildReleaseDiscKey,
} from "./grouping";
import { explorerSession, type ExplorerDensityMode } from "./sessionState";
import { CoverArtImage } from "./CoverArtImage";
import { ArtistPortrait } from "./ArtistPortrait";
import { LazyArtistAvatar } from "./ArtistAvatar";
import { EntityMonogram } from "./EntityMonogram";
import {
  FACET_ALL,
  RATING_FILTER_LABELS,
  RATING_FILTER_ORDER,
  buildFacetCounts,
  formatYearRangeLabel,
  getYearBounds,
  matchesFacetFilters,
  withActiveFacet,
  type FacetFilters,
} from "./facets";
import { YearRangeFilter } from "./YearRangeFilter";
import { formatMultiValue } from "../../lib/multiValue";
import { isSamePath } from "../../lib/pathMatch";
import { genreRoleOfGroup, tracksWithGenre } from "./genreHierarchy";
import type { EntityImageType } from "../../services/entityImages";
import { resolveLyricsReference } from "./lyricsReference";
import {
  getDefaultTrackContext,
  getTrackContextOptions,
  isTrackContextActive,
  type TrackContextField,
} from "./trackContext";

/** Tipo de imagen precargada según el criterio de navegación activo. */
function entityImageTypeFor(kind: GroupByField): EntityImageType | undefined {
  switch (kind) {
    case "publisher":
      return "publisher";
    case "album_artist":
      return "singer";
    case "artist":
      return "group";
    case "genre":
      return "genre";
    default:
      return undefined;
  }
}

/** Clave de selección de la entrada global "Todas las canciones con <género>". */
const ALL_GENRE_TRACKS_KEY = "__todas_las_canciones_del_genero__";
const EMPTY_AFFINITY_TRACKS: AudioMetadata[] = [];

/** Icono de cada contexto navegable de la canción de referencia. */
const TRACK_CONTEXT_ICONS: Record<TrackContextField, LucideIcon> = {
  album: Disc,
  artist: Users,
  album_artist: Mic2,
};

/** Estilos de los encabezados de sección del directorio lateral. */
const DIRECTORY_SECTION_STYLES = {
  all: {
    box: "bg-violet-50/80 dark:bg-violet-500/[0.07] border-violet-500/20",
    icon: "text-violet-600 dark:text-violet-400",
    text: "text-violet-700 dark:text-violet-300",
  },
  primary: {
    box: "bg-emerald-50/80 dark:bg-emerald-500/[0.07] border-emerald-500/20",
    icon: "text-emerald-600 dark:text-emerald-400",
    text: "text-emerald-700 dark:text-emerald-300",
  },
  secondary: {
    box: "bg-sky-50/80 dark:bg-sky-500/[0.06] border-sky-500/20",
    icon: "text-sky-600 dark:text-sky-400",
    text: "text-sky-700 dark:text-sky-300",
  },
} as const;

type DirectorySectionVariant = keyof typeof DIRECTORY_SECTION_STYLES;

/** Entidad del directorio izquierdo (cantante, grupo, género, año, sello…). */
interface ExplorerDirectoryGroup {
  key: string;
  count: number;
  tracks: AudioMetadata[];
  totalPlays: number;
}

type EntityDirectoryRow =
  | {
      type: "section";
      key: string;
      label: string;
      detail: string;
      count: number;
      variant: DirectorySectionVariant;
    }
  | {
      type: "entity";
      group: ExplorerDirectoryGroup;
      isCollection?: boolean;
      /** Título visible cuando no debe usarse la clave interna. */
      label?: string;
    };

const STAT_DIMENSIONS: Array<{
  key: StatDimension;
  label: string;
  icon: LucideIcon;
}> = [
  { key: "genre", label: "Géneros", icon: Music2 },
  { key: "singer", label: "Cantantes", icon: Mic2 },
  { key: "group", label: "Grupos", icon: Users },
  { key: "year", label: "Años", icon: Calendar },
  { key: "publisher", label: "Sellos", icon: Building2 },
];

const STAT_COLORS: Record<
  StatDimension,
  { bar: string; text: string }
> = {
  genre: {
    bar: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
  },
  singer: { bar: "bg-sky-500", text: "text-sky-600 dark:text-sky-400" },
  group: {
    bar: "bg-violet-500",
    text: "text-violet-600 dark:text-violet-400",
  },
  year: { bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" },
  publisher: {
    bar: "bg-orange-500",
    text: "text-orange-600 dark:text-orange-400",
  },
};


export const ExplorerView: React.FC = () => {
  const { tracks, isLoading, selectedPaths } = useLibraryStore(
    useShallow((s) => ({
      tracks: s.tracks,
      isLoading: s.isLoading,
      selectedPaths: s.selectedPaths,
    }))
  );

  // Durante el escaneo la biblioteca llega por lotes. Se conserva la última
  // instantánea estable para no reagrupar miles de pistas en cada lote: las
  // agrupaciones se recalculan una sola vez al terminar (finishLoading).
  const settledTracksRef = useRef<AudioMetadata[]>(tracks);
  useEffect(() => {
    if (!isLoading) settledTracksRef.current = tracks;
  }, [isLoading, tracks]);
  const explorerTracks = isLoading ? settledTracksRef.current : tracks;
  const { playTrack, addToQueue, currentTrack, isPlaying } = usePlayerStore(
    useShallow((s) => ({
      playTrack: s.playTrack,
      addToQueue: s.addToQueue,
      currentTrack: s.currentTrack,
      isPlaying: s.isPlaying,
    }))
  );
  const { setActiveTab, explorerTarget, clearExplorerTarget } = useNavigationStore();
  const { trackStats, getTrackPlayCount } = useStatsStore(
    useShallow((s) => ({
      trackStats: s.trackStats,
      getTrackPlayCount: s.getTrackPlayCount,
    }))
  );

  // Referencia única para el contexto y las coincidencias de letras: se deriva
  // de las stores existentes (reproductor con prioridad, selección única del
  // Editor como respaldo) y nunca se duplica en un estado local.
  const lyricsReference = useMemo(
    () => resolveLyricsReference(tracks, currentTrack, selectedPaths),
    [tracks, currentTrack, selectedPaths]
  );
  const referenceTrack = lyricsReference?.track ?? null;
  const referenceContextOptions = useMemo(
    () => getTrackContextOptions(referenceTrack),
    [referenceTrack]
  );

  // Navigation & Filter state con memoria de sesión activa. Si llega un
  // destino desde la barra de reproducción, el primer render ya lo usa para no
  // mostrar un grupo o unos filtros distintos antes del efecto.
  const [groupBy, setGroupByState] = useState<GroupByField>(
    explorerTarget?.field ?? explorerSession.groupBy
  );
  const [selectedYearMin, setSelectedYearMinState] = useState<number | null>(
    explorerTarget ? null : explorerSession.secondaryYearMin
  );
  const [selectedYearMax, setSelectedYearMaxState] = useState<number | null>(
    explorerTarget ? null : explorerSession.secondaryYearMax
  );
  const [selectedSecondaryGenre, setSelectedSecondaryGenreState] = useState<string>(
    explorerTarget ? FACET_ALL : explorerSession.secondaryGenre
  );
  const [selectedSecondaryGroup, setSelectedSecondaryGroupState] = useState<string>(
    explorerTarget ? FACET_ALL : explorerSession.secondaryGroup
  );
  const [selectedSecondaryAlbum, setSelectedSecondaryAlbumState] = useState<string>(
    explorerTarget ? FACET_ALL : explorerSession.secondaryAlbum
  );
  const [selectedDecade, setSelectedDecadeState] = useState<string>(
    explorerTarget ? FACET_ALL : explorerSession.secondaryDecade
  );
  const [selectedPublisher, setSelectedPublisherState] = useState<string>(
    explorerTarget ? FACET_ALL : explorerSession.secondaryPublisher
  );
  const [selectedRatingFilter, setSelectedRatingFilterState] = useState<string>(
    explorerTarget ? FACET_ALL : explorerSession.secondaryRating
  );
  /** Permite ver toda la discografía del grupo ignorando solo el filtro de año. */
  const [showAllGroupProductions, setShowAllGroupProductions] = useState(false);
  const [artistSearchQuery, setArtistSearchQuery] = useState("");
  const [selectedArtistKey, setSelectedArtistKeyState] = useState<string | null>(
    explorerTarget?.value ?? explorerSession.selectedArtistKey
  );

  // Sorting state for left directory panel
  const [sortCriteria, setSortCriteriaState] = useState<SortCriteria>(explorerSession.sortCriteria);
  const [sortAscending, setSortAscendingState] = useState<boolean>(explorerSession.sortAscending);

  const [densityMode, setDensityModeState] = useState<ExplorerDensityMode>(explorerSession.densityMode);

  const setDensityMode = (val: ExplorerDensityMode) => {
    explorerSession.densityMode = val;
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
        if (autoMode !== explorerSession.densityMode) {
          explorerSession.densityMode = autoMode;
          setDensityModeState(autoMode);
        }
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // 3 Tabs: 'disco' (Discografía) | 'similares' (Voces Similares) | 'metricas' (Estadísticas)
  const [activeArtistTab, setActiveArtistTabState] = useState<
    "disco" | "similares" | "metricas" | "versiones"
  >(explorerTarget ? "disco" : explorerSession.activeTab);

  // Selected Release for Vinyl Hero Stage & Tracklist
  const [selectedReleaseId, setSelectedReleaseIdState] = useState<string | null>(
    explorerTarget ? null : explorerSession.selectedReleaseId
  );

  // Destino explícito recibido antes de montar (barra MusicBee / metadatos):
  // tiene prioridad sobre el contexto automático de la canción de referencia.
  const initialExplorerTargetRef = useRef(explorerTarget);

  // Tras navegar al contexto de una pista, selecciona la producción que la
  // contiene cuando `artistReleases` ya está calculado para la nueva entidad.
  const [pendingReferenceFocus, setPendingReferenceFocus] = useState<{
    path: string;
    entityKey: string;
    field: GroupByField;
  } | null>(null);

  // Estadísticas de la biblioteca: dimensión, métrica y filtros
  const [statDimension, setStatDimension] = useState<StatDimension>("genre");
  const [statMetric, setStatMetric] = useState<StatMetric>("plays");
  const [statQuery, setStatQuery] = useState("");
  const [statLimit, setStatLimit] = useState(10);

  // Sincronizadores con la memoria de sesión
  const setGroupBy = (val: GroupByField) => {
    explorerSession.groupBy = val;
    setGroupByState(val);
  };

  const setSelectedYearRange = (min: number | null, max: number | null) => {
    explorerSession.secondaryYearMin = min;
    explorerSession.secondaryYearMax = max;
    setSelectedYearMinState(min);
    setSelectedYearMaxState(max);
    setSelectedArtistKey(null);
    setSelectedReleaseId(null);
  };

  const setSelectedSecondaryGenre = (val: string) => {
    explorerSession.secondaryGenre = val;
    setSelectedSecondaryGenreState(val);
  };

  const setSelectedSecondaryGroup = (val: string) => {
    explorerSession.secondaryGroup = val;
    setSelectedSecondaryGroupState(val);
  };

  const setSelectedSecondaryAlbum = (val: string) => {
    explorerSession.secondaryAlbum = val;
    setSelectedSecondaryAlbumState(val);
  };

  const setSelectedDecade = (val: string) => {
    explorerSession.secondaryDecade = val;
    setSelectedDecadeState(val);
  };

  const setSelectedPublisher = (val: string) => {
    explorerSession.secondaryPublisher = val;
    setSelectedPublisherState(val);
  };

  const setSelectedRatingFilter = (val: string) => {
    explorerSession.secondaryRating = val;
    setSelectedRatingFilterState(val);
  };

  const setSelectedArtistKey = (val: string | null) => {
    explorerSession.selectedArtistKey = val;
    setSelectedArtistKeyState(val);
  };

  const setSelectedReleaseId = (val: string | null) => {
    explorerSession.selectedReleaseId = val;
    setSelectedReleaseIdState(val);
  };

  const clearFacetFilters = () => {
    setSelectedYearRange(null, null);
    setSelectedSecondaryGenre(FACET_ALL);
    setSelectedSecondaryGroup(FACET_ALL);
    setSelectedSecondaryAlbum(FACET_ALL);
    setSelectedDecade(FACET_ALL);
    setSelectedPublisher(FACET_ALL);
    setSelectedRatingFilter(FACET_ALL);
    setSelectedArtistKey(null);
    setSelectedReleaseId(null);
    setShowAllGroupProductions(false);
  };

  const setActiveArtistTab = (val: "disco" | "similares" | "metricas" | "versiones") => {
    explorerSession.activeTab = val;
    setActiveArtistTabState(val);
  };

  const setSortCriteria = (val: SortCriteria) => {
    explorerSession.sortCriteria = val;
    setSortCriteriaState(val);
  };

  const setSortAscending = (val: boolean) => {
    explorerSession.sortAscending = val;
    setSortAscendingState(val);
  };

  // Collapsible Sidebars (Left Directory and Right Panel)
  const [showLeftSidebar, setShowLeftSidebar] = useState<boolean>(true);
  const [showRightSidebar, setShowRightSidebar] = useState<boolean>(true);

  /**
   * Aplica un contexto de navegación completo (criterio + entidad) y limpia
   * facetas y búsqueda. `focusReferencePath` deja pendiente seleccionar la
   * producción que contiene esa pista cuando la entidad ya está activa.
   */
  const applyNavigationContext = useCallback(
    (field: GroupByField, value: string, focusReferencePath?: string) => {
      explorerSession.groupBy = field;
      explorerSession.selectedArtistKey = value;
      explorerSession.selectedReleaseId = null;
      explorerSession.secondaryYearMin = null;
      explorerSession.secondaryYearMax = null;
      explorerSession.secondaryGenre = FACET_ALL;
      explorerSession.secondaryGroup = FACET_ALL;
      explorerSession.secondaryAlbum = FACET_ALL;
      explorerSession.secondaryDecade = FACET_ALL;
      explorerSession.secondaryPublisher = FACET_ALL;
      explorerSession.secondaryRating = FACET_ALL;
      explorerSession.activeTab = "disco";

      setGroupByState(field);
      setSelectedArtistKeyState(value);
      setSelectedReleaseIdState(null);
      setSelectedYearMinState(null);
      setSelectedYearMaxState(null);
      setSelectedSecondaryGenreState(FACET_ALL);
      setSelectedSecondaryGroupState(FACET_ALL);
      setSelectedSecondaryAlbumState(FACET_ALL);
      setSelectedDecadeState(FACET_ALL);
      setSelectedPublisherState(FACET_ALL);
      setSelectedRatingFilterState(FACET_ALL);
      setShowAllGroupProductions(false);
      setActiveArtistTabState("disco");
      setArtistSearchQuery("");
      setShowLeftSidebar(true);
      setPendingReferenceFocus(
        focusReferencePath
          ? { path: focusReferencePath, entityKey: value, field }
          : null
      );
    },
    []
  );

  // Aplica un destino llegado desde la barra de reproducción. Funciona tanto
  // al montar el Explorador como si ya estaba abierto.
  useEffect(() => {
    if (!explorerTarget) return;
    applyNavigationContext(explorerTarget.field, explorerTarget.value);
    clearExplorerTarget();
  }, [explorerTarget, clearExplorerTarget, applyNavigationContext]);

  // Horizontal Carousel scroll ref
  const carouselRef = useRef<HTMLDivElement>(null);

  // Context Menu State
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    track: AudioMetadata | null;
  }>({ visible: false, x: 0, y: 0, track: null });

  // 1. Facetas contextuales: cada lista muestra cuántas pistas quedarían
  //    al combinarla con las otras facetas activas (incluido el año/intervalo).
  const yearBounds = useMemo(() => getYearBounds(explorerTracks), [explorerTracks]);
  const hasActiveYearFilter = selectedYearMin !== null || selectedYearMax !== null;

  const facetFilters = useMemo<FacetFilters>(
    () => ({
      yearMin: selectedYearMin,
      yearMax: selectedYearMax,
      genre: selectedSecondaryGenre,
      group: selectedSecondaryGroup,
      album: selectedSecondaryAlbum,
      decade: selectedDecade,
      publisher: selectedPublisher,
      rating: selectedRatingFilter,
    }),
    [
      selectedYearMin,
      selectedYearMax,
      selectedSecondaryGenre,
      selectedSecondaryGroup,
      selectedSecondaryAlbum,
      selectedDecade,
      selectedPublisher,
      selectedRatingFilter,
    ]
  );

  const availableGenres = useMemo(
    () =>
      withActiveFacet(
        buildFacetCounts(explorerTracks, facetFilters, "genre"),
        selectedSecondaryGenre
      ),
    [explorerTracks, facetFilters, selectedSecondaryGenre]
  );

  const availableGroups = useMemo(
    () =>
      withActiveFacet(
        buildFacetCounts(explorerTracks, facetFilters, "group"),
        selectedSecondaryGroup
      ),
    [explorerTracks, facetFilters, selectedSecondaryGroup]
  );

  const availableAlbums = useMemo(
    () =>
      withActiveFacet(
        buildFacetCounts(explorerTracks, facetFilters, "album"),
        selectedSecondaryAlbum
      ),
    [explorerTracks, facetFilters, selectedSecondaryAlbum]
  );

  const availableDecades = useMemo(
    () =>
      withActiveFacet(
        buildFacetCounts(explorerTracks, facetFilters, "decade"),
        selectedDecade
      ),
    [explorerTracks, facetFilters, selectedDecade]
  );

  const availablePublishers = useMemo(
    () =>
      withActiveFacet(
        buildFacetCounts(explorerTracks, facetFilters, "publisher"),
        selectedPublisher
      ),
    [explorerTracks, facetFilters, selectedPublisher]
  );

  const availableRatings = useMemo(() => {
    const counts = buildFacetCounts(explorerTracks, facetFilters, "rating");
    const orderOf = (name: string) => {
      const index = (RATING_FILTER_ORDER as readonly string[]).indexOf(name);
      return index === -1 ? RATING_FILTER_ORDER.length : index;
    };
    const sorted = [...counts].sort((a, b) => orderOf(a.name) - orderOf(b.name));
    return withActiveFacet(sorted, selectedRatingFilter);
  }, [explorerTracks, facetFilters, selectedRatingFilter]);

  const hasActiveFacetFilters =
    hasActiveYearFilter ||
    selectedSecondaryGenre !== FACET_ALL ||
    selectedSecondaryGroup !== FACET_ALL ||
    selectedSecondaryAlbum !== FACET_ALL ||
    selectedDecade !== FACET_ALL ||
    selectedPublisher !== FACET_ALL ||
    selectedRatingFilter !== FACET_ALL;

  // 2. Pistas que cumplen las facetas activas.
  const filteredTracks = useMemo(
    () => explorerTracks.filter((track) => matchesFacetFilters(track, facetFilters)),
    [explorerTracks, facetFilters]
  );

  // Pistas que cumplen el resto de facetas pero ignoran solo el año/intervalo:
  // alimenta el switch «Mostrar también las demás producciones del grupo».
  const tracksIgnoringYear = useMemo(
    () =>
      !hasActiveYearFilter
        ? filteredTracks
        : explorerTracks.filter((track) =>
            matchesFacetFilters(track, {
              ...facetFilters,
              yearMin: null,
              yearMax: null,
            })
          ),
    [hasActiveYearFilter, filteredTracks, explorerTracks, facetFilters]
  );

  // 3. Agrupar pistas según el Criterio Principal.
  const entityGroups = useMemo(() => {
    const map = new Map<string, AudioMetadata[]>();

    for (const track of filteredTracks) {
      const values = getTrackGroupValues(track, groupBy);
      const groupNames = values.length > 0 ? values : ["(Sin especificar)"];

      for (const groupName of groupNames) {
        if (!map.has(groupName)) {
          map.set(groupName, []);
        }
        map.get(groupName)!.push(track);
      }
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
  }, [filteredTracks, groupBy, trackStats]);

  // Filter & Sort Artists for Left Directory Panel
  const sortedEntityGroups = useMemo(() => {
    let list = entityGroups;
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
  }, [entityGroups, artistSearchQuery, sortCriteria, sortAscending]);

  /**
   * Sección global del filtro de género: todas las pistas que contienen el
   * género, sin importar la posición que ocupe en sus metadatos. Se usa como
   * entrada del directorio y como vista de reproducción completa.
   */
  const genreCollection = useMemo(() => {
    const genre = selectedSecondaryGenre;
    if (genre === FACET_ALL) return null;

    const tracks = tracksWithGenre(filteredTracks, genre);
    if (tracks.length === 0) return null;

    const totalPlays = tracks.reduce(
      (acc, t) => acc + (trackStats[t.path]?.playCount || 0),
      0
    );

    return {
      key: ALL_GENRE_TRACKS_KEY,
      displayName: genre,
      genre,
      count: tracks.length,
      tracks,
      totalPlays,
      kind: groupBy,
      allTracks: tracks,
      isGenreCollection: true as const,
    };
  }, [filteredTracks, selectedSecondaryGenre, trackStats, groupBy]);

  /**
   * Filas del directorio izquierdo. Con un género filtrado, el listado empieza
   * por la sección global (todas las canciones con el género) y después se
   * clasifica en entidades con el género principal y entidades donde solo
   * aparece como complementario.
   */
  const directoryRows = useMemo<EntityDirectoryRow[]>(() => {
    const genre = selectedSecondaryGenre;
    if (genre === FACET_ALL || !genreCollection) {
      return sortedEntityGroups.map((group) => ({ type: "entity", group }));
    }

    // Al navegar por Géneros, el género filtrado ya está en la entrada global:
    // se omite del listado clasificado para no duplicarlo.
    const genreKey = genre.trim().toLocaleLowerCase();
    const isSameGenre = (group: ExplorerDirectoryGroup) =>
      groupBy === "genre" && group.key.trim().toLocaleLowerCase() === genreKey;

    const primary: ExplorerDirectoryGroup[] = [];
    const secondary: ExplorerDirectoryGroup[] = [];
    for (const group of sortedEntityGroups) {
      if (isSameGenre(group)) continue;
      const role = genreRoleOfGroup(group.tracks, genre);
      if (role === "primary") primary.push(group);
      else if (role === "secondary") secondary.push(group);
    }

    const rows: EntityDirectoryRow[] = [
      {
        type: "section",
        key: "genre-all",
        label: `Todas las canciones con ${genre}`,
        detail:
          "Todas las pistas que contienen el género, sin importar la posición que ocupe.",
        count: genreCollection.count,
        variant: "all",
      },
      {
        type: "entity",
        group: genreCollection,
        isCollection: true,
        label: genreCollection.displayName,
      },
    ];

    if (primary.length > 0) {
      rows.push({
        type: "section",
        key: "genre-primary",
        label: `Género principal: ${genre}`,
        detail: "Entidades donde el género es el primero de su lista de géneros.",
        count: primary.length,
        variant: "primary",
      });
      for (const group of primary) rows.push({ type: "entity", group });
    }

    if (secondary.length > 0) {
      rows.push({
        type: "section",
        key: "genre-secondary",
        label: `También aparece como género complementario: ${genre}`,
        detail: "Entidades donde el género solo aparece después del principal.",
        count: secondary.length,
        variant: "secondary",
      });
      for (const group of secondary) rows.push({ type: "entity", group });
    }

    return rows;
  }, [sortedEntityGroups, selectedSecondaryGenre, genreCollection, groupBy]);

  // Todas las pistas de una entidad, sin facetas, para el perfil de afinidad.
  const allTracksByKey = useMemo(
    () => buildAllTracksByKey(explorerTracks, groupBy),
    [explorerTracks, groupBy]
  );

  // Índice normalizado para resolver las pistas de cada resultado de afinidad
  const tracksByNormalizedKey = useMemo(() => {
    const map = new Map<string, AudioMetadata[]>();
    for (const [key, list] of allTracksByKey) {
      const normalized = normalizeAffinityKey(key);
      const existing = map.get(normalized);
      if (existing) existing.push(...list);
      else map.set(normalized, [...list]);
    }
    return map;
  }, [allTracksByKey]);

  // Active entity selection (mantiene la clave seleccionada si sigue existiendo)
  const activeEntityBase = useMemo(() => {
    if (selectedArtistKey === ALL_GENRE_TRACKS_KEY && genreCollection) {
      return genreCollection;
    }

    const group = selectedArtistKey
      ? sortedEntityGroups.find((g) => g.key === selectedArtistKey) ??
        sortedEntityGroups[0] ??
        null
      : sortedEntityGroups[0] || null;
    if (!group) return null;
    return {
      ...group,
      displayName: group.key,
      kind: groupBy,
      allTracks: allTracksByKey.get(group.key) ?? group.tracks,
      isGenreCollection: false as const,
    };
  }, [sortedEntityGroups, selectedArtistKey, groupBy, allTracksByKey, genreCollection]);

  const canShowAllGroupProductions = Boolean(
    hasActiveYearFilter &&
      (groupBy === "artist" || groupBy === "album_artist") &&
      activeEntityBase &&
      !activeEntityBase.isGenreCollection
  );

  // Al cambiar de grupo, de dimensión principal o de intervalo de años, el
  // switch vuelve a su estado por defecto (solo producciones del intervalo).
  useEffect(() => {
    setShowAllGroupProductions(false);
  }, [activeEntityBase?.key, groupBy, selectedYearMin, selectedYearMax]);

  // La entidad activa usa sus pistas filtradas por año/intervalo por defecto.
  // Con el switch activado se muestran también las demás producciones del
  // grupo (se ignora únicamente el filtro de año; los demás filtros siguen).
  const activeEntity = useMemo(() => {
    if (!activeEntityBase) return null;
    if (!showAllGroupProductions || !canShowAllGroupProductions) {
      return activeEntityBase;
    }
    const key = activeEntityBase.key;
    const matchesGroupKey = (track: AudioMetadata) => {
      const values = getTrackGroupValues(track, groupBy);
      if (key === "(Sin especificar)") return values.length === 0;
      return values.includes(key);
    };
    const tracks = tracksIgnoringYear.filter(matchesGroupKey);
    if (tracks.length === 0) return activeEntityBase;
    const totalPlays = tracks.reduce(
      (acc, t) => acc + (trackStats[t.path]?.playCount || 0),
      0
    );
    return {
      ...activeEntityBase,
      tracks,
      count: tracks.length,
      totalPlays,
    };
  }, [
    activeEntityBase,
    showAllGroupProductions,
    canShowAllGroupProductions,
    tracksIgnoringYear,
    groupBy,
    trackStats,
  ]);

  const activeYearRangeLabel = hasActiveYearFilter
    ? formatYearRangeLabel(selectedYearMin, selectedYearMax, yearBounds)
    : "";
  const showingFilteredPeriod =
    hasActiveYearFilter &&
    !(showAllGroupProductions && canShowAllGroupProductions);

  // Foto o pista representativa con carátula del artista activo
  const artistPhotoTrack = useMemo(() => {
    if (!activeEntity) return null;
    return activeEntity.tracks.find((t) => t.has_cover) || activeEntity.tracks[0];
  }, [activeEntity]);

  // 3. Classify Artist's Tracks into Releases (LPs vs Singles 45 RPM)
  const artistReleases = useMemo(() => {
    if (!activeEntity) return [];

    // La entrada global del género se presenta como un único contenedor con
    // todas las coincidencias, sin agrupar por disco.
    if (activeEntity.isGenreCollection) {
      const repTrack = activeEntity.tracks.find((t) => t.has_cover) ||
        activeEntity.tracks[0];
      if (!repTrack) return [];
      return [
        {
          id: "GENRE_ALL",
          isSingle: false,
          displayTitle: activeEntity.displayName,
          badgeText: `${activeEntity.count} ${
            activeEntity.count === 1 ? "tema" : "temas"
          }`,
          tracks: [...activeEntity.tracks],
          totalPlays: activeEntity.totalPlays,
          repTrack,
        } satisfies ReleaseContainer,
      ];
    }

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

    for (const t of activeEntity.tracks) {
      const rawAlb = t.album && t.album.trim() ? t.album.trim() : "";
      const isGeneric = isGenericSingleAlbum(rawAlb);
      const group = getTrackGroup(t, activeEntity.key, groupBy);
      const catalog = t.catalog_number?.trim() || "";
      const folder = getTrackParentFolder(t.path);

      // Metadato explícito de formato (45, LP, EP, Cassette, CD)
      const rf = t.release_format?.trim().toUpperCase();
      const isExplicitSingleFormat = rf === "45" || rf === "SINGLE" || rf === "SENCILLO";
      const isExplicitLPFormat = rf === "LP";

      // Prefijo numérico si el álbum empieza por un número como "01", "02", "10", "20"...
      const singleNumPrefix = !isExplicitLPFormat ? getSingleNumberPrefix(rawAlb) : null;

      // La clave usa el alcance de la entidad activa (Grupo/Cantante/Álbum) para
      // no partir un mismo disco cuando los temas tienen vocalistas distintos.
      const discKey = buildReleaseDiscKey({
        rawAlbum: rawAlb,
        groupName: group,
        entityKey: activeEntity.key,
        entityKind: activeEntity.kind,
        catalogNumber: catalog,
        singleNumberPrefix: singleNumPrefix,
        isExplicitSingleFormat,
        isGenericAlbum: isGeneric,
        folder,
        singleBaseName: cleanSideSuffix(t.title || t.filename),
      });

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
  }, [activeEntity, trackStats, groupBy]);

  // Release sintético con todos los temas del artista (primera tarjeta del carrusel)
  const allTracksRelease = useMemo<ReleaseContainer | null>(() => {
    if (!activeEntity) return null;
    // La entrada global ya contiene todas las canciones en un solo contenedor.
    if (activeEntity.isGenreCollection) return null;
    return {
      id: "ALL",
      isSingle: false,
      displayTitle: showingFilteredPeriod && activeYearRangeLabel
        ? activeYearRangeLabel
        : "Toda la discografía",
      badgeText: `${activeEntity.count} temas`,
      tracks: activeEntity.tracks,
      totalPlays: activeEntity.totalPlays,
      repTrack: artistPhotoTrack || activeEntity.tracks[0],
    };
  }, [activeEntity, artistPhotoTrack, showingFilteredPeriod, activeYearRangeLabel]);

  // Carrusel de producciones virtualizado: solo se montan las tarjetas
  // visibles más un margen de seguridad. Con artistas de 50+ discos evita
  // crear y pintar decenas de carátulas fuera del viewport.
  const CAROUSEL_OVERSCAN = 4;
  const [carouselWindowStart, setCarouselWindowStart] = useState(0);
  const [carouselMetrics, setCarouselMetrics] = useState({
    itemWidth: 224,
    gap: 12,
    viewport: 1200,
  });
  const carouselHasAllCard = allTracksRelease !== null;
  const carouselTotalItems = artistReleases.length + (carouselHasAllCard ? 1 : 0);
  const carouselStride = carouselMetrics.itemWidth + carouselMetrics.gap;
  const carouselVisibleCount =
    Math.ceil(carouselMetrics.viewport / Math.max(carouselStride, 1)) + CAROUSEL_OVERSCAN * 2;
  const carouselMaxStart = Math.max(0, carouselTotalItems - carouselVisibleCount);
  const carouselFirstIndex = Math.min(Math.max(0, carouselWindowStart), carouselMaxStart);
  const carouselLastIndex = Math.min(
    carouselTotalItems,
    carouselFirstIndex + carouselVisibleCount
  );
  const carouselAllOffset = carouselHasAllCard ? 1 : 0;
  const carouselReleaseStart = Math.max(0, carouselFirstIndex - carouselAllOffset);
  const carouselReleaseEnd = Math.max(0, carouselLastIndex - carouselAllOffset);
  const carouselLeadingWidth =
    carouselFirstIndex > 0 ? carouselFirstIndex * carouselStride - carouselMetrics.gap : 0;
  const carouselTrailingWidth =
    carouselLastIndex < carouselTotalItems
      ? (carouselTotalItems - carouselLastIndex) * carouselStride - carouselMetrics.gap
      : 0;

  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;

    let frame = 0;
    const measure = () => {
      const card = el.querySelector<HTMLElement>("[data-carousel-card]");
      const gap = Number.parseFloat(getComputedStyle(el).columnGap) || 0;
      const itemWidth = card?.offsetWidth ?? 0;
      if (itemWidth <= 0) return;
      setCarouselMetrics((prev) =>
        prev.itemWidth === itemWidth && prev.gap === gap && prev.viewport === el.clientWidth
          ? prev
          : { itemWidth, gap, viewport: el.clientWidth }
      );
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const next = Math.max(
          0,
          Math.floor(el.scrollLeft / Math.max(carouselStride, 1)) - CAROUSEL_OVERSCAN
        );
        setCarouselWindowStart((prev) => (prev === next ? prev : next));
      });
    };

    measure();
    onScroll();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [activeEntity?.key, activeArtistTab, isLaptop, carouselStride, carouselTotalItems]);

  // Al cambiar de artista o de densidad, el carrusel vuelve al inicio.
  useEffect(() => {
    setCarouselWindowStart(0);
    if (carouselRef.current) carouselRef.current.scrollLeft = 0;
  }, [activeEntity?.key, isLaptop]);

  // Active Release for Vinyl Hero Stage
  const currentRelease = useMemo<ReleaseContainer | null>(() => {
    if (selectedReleaseId === "ALL" && allTracksRelease) return allTracksRelease;
    if (selectedReleaseId) {
      const found = artistReleases.find((r) => r.id === selectedReleaseId);
      if (found) return found;
    }
    return artistReleases[0] || null;
  }, [artistReleases, selectedReleaseId, allTracksRelease]);

  // Selecciona la producción que contiene la pista de referencia una vez que
  // la nueva entidad y sus producciones ya están calculadas.
  useEffect(() => {
    if (!pendingReferenceFocus) return;
    if (groupBy !== pendingReferenceFocus.field) return;
    if (!activeEntity || activeEntity.key !== pendingReferenceFocus.entityKey) return;

    if (!activeEntity.isGenreCollection) {
      const release = artistReleases.find((candidate) =>
        candidate.tracks.some((track) =>
          isSamePath(track.path, pendingReferenceFocus.path)
        )
      );
      if (release) {
        explorerSession.selectedReleaseId = release.id;
        setSelectedReleaseIdState(release.id);
      }
    }
    setPendingReferenceFocus(null);
  }, [pendingReferenceFocus, groupBy, activeEntity, artistReleases]);

  // Al entrar al Explorador con una canción de referencia (sonando o
  // seleccionada en el Editor), abre su contexto musical si no se está viendo
  // ya. Un destino explícito (`explorerTarget`) tiene prioridad. Durante la
  // estancia en el Explorador, cambiar de canción actualiza la referencia pero
  // no arrastra la navegación: el usuario decide dónde quiere mirar.
  const didAutoContextRef = useRef(false);
  useEffect(() => {
    if (didAutoContextRef.current) return;
    didAutoContextRef.current = true;
    if (initialExplorerTargetRef.current || !lyricsReference) return;

    const track = lyricsReference.track;
    const inEntity =
      activeEntity?.allTracks.some((item) => isSamePath(item.path, track.path)) ??
      false;
    const inRelease =
      currentRelease?.tracks.some((item) => isSamePath(item.path, track.path)) ??
      false;
    if (inEntity && inRelease) return;

    if (inEntity && activeEntity) {
      setPendingReferenceFocus({
        path: track.path,
        entityKey: activeEntity.key,
        field: groupBy,
      });
      return;
    }

    const defaultContext = getDefaultTrackContext(track);
    if (defaultContext) {
      applyNavigationContext(
        defaultContext.field,
        defaultContext.value,
        track.path
      );
    }
    // Solo al montar la vista; los cambios posteriores de canción no mueven la navegación.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 4. Afinidad musical entre entidades del mismo tipo
  const affinityResults = useMemo(() => {
    if (!activeEntity) return [];
    return calculateEntityAffinity(
      activeEntity.kind,
      activeEntity.key,
      explorerTracks,
      activeEntity.allTracks,
      8
    );
  }, [activeEntity, explorerTracks]);

  const affinityWeightInfo = useMemo(
    () => (activeEntity ? getAffinityWeights(activeEntity.kind) : []),
    [activeEntity]
  );
  const affinityLabels = getEntityLabels(activeEntity?.kind ?? groupBy);

  // 5. Top Played Tracks for this Artist (for Right Panel and Tab 3)
  const topTracksForArtist = useMemo(() => {
    if (!activeEntity) return [];
    return [...activeEntity.tracks]
      .map((t) => ({
        track: t,
        playCount: trackStats[t.path]?.playCount || 0,
      }))
      .sort((a, b) => b.playCount - a.playCount)
      .slice(0, 10);
  }, [activeEntity, trackStats]);

  // 6. Estadísticas de la biblioteca por dimensión, filtradas a la entidad
  const entityDimensions = useMemo(
    () => getEntityDimensions(activeEntity?.kind ?? groupBy),
    [activeEntity?.kind, groupBy]
  );
  const effectiveStatDimension = entityDimensions.includes(statDimension)
    ? statDimension
    : entityDimensions[0];

  const categoryStats = useMemo(
    () =>
      buildCategoryStats(
        activeEntity?.tracks ?? [],
        trackStats,
        effectiveStatDimension
      ),
    [activeEntity?.tracks, trackStats, effectiveStatDimension]
  );

  const libraryTotals = useMemo(
    () => getLibraryTotals(activeEntity?.tracks ?? [], trackStats),
    [activeEntity?.tracks, trackStats]
  );

  const visibleCategoryStats = useMemo(() => {
    const query = statQuery.trim().toLocaleLowerCase();
    const filtered = query
      ? categoryStats.filter((item) =>
          item.name.toLocaleLowerCase().includes(query)
        )
      : categoryStats;
    return filtered.slice(0, statLimit);
  }, [categoryStats, statQuery, statLimit]);

  const maxCategoryValue = useMemo(
    () =>
      Math.max(
        1,
        ...visibleCategoryStats.map((item) =>
          statMetric === "plays" ? item.plays : item.uniqueTracks
        )
      ),
    [visibleCategoryStats, statMetric]
  );

  // Helper Actions
  const handlePlayAllArtist = () => {
    if (activeEntity && activeEntity.tracks.length > 0) {
      playTrack(activeEntity.tracks[0], activeEntity.tracks);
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
        <aside className={`${isLaptop ? "w-60 md:w-68" : "w-72 md:w-80"} flex-shrink-0 border-r border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-gradient-to-b dark:bg-[#06090d] dark:from-[#080c10] dark:to-[#050505] flex flex-col transition-all duration-300 animate-fade-in z-20`}>
          
          {/* Filtro inicial de año/intervalo + "Navegar Por" + filtros complementarios */}
          <div className="p-2.5 border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#090d12] space-y-2 max-h-[58vh] overflow-y-auto [&::-webkit-scrollbar]:w-1">
            <YearRangeFilter
              bounds={yearBounds}
              yearMin={selectedYearMin}
              yearMax={selectedYearMax}
              onChange={setSelectedYearRange}
              onClear={() => setSelectedYearRange(null, null)}
            />

            <div>
              <label className="text-[10px] font-mono text-emerald-400 font-bold mb-1 flex items-center justify-between uppercase tracking-wider">
                <span className="flex items-center gap-1">
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Navegar Por:</span>
                </span>
                <span className="text-slate-400 font-normal">{sortedEntityGroups.length}</span>
              </label>
              <div className="relative">
                <select
                  value={groupBy}
                  title="Primer criterio de exploración después del filtro de año: elige grupos, álbumes, géneros u otra dimensión"
                  onChange={(e) => {
                    setGroupBy(e.target.value as GroupByField);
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
                  <option value="bpm">🎚️ BPM</option>
                  <option value="key">🎼 Camelot</option>
                  <option value="energy">⚡ Energía</option>
                </select>
              </div>
            </div>

            {/* Filtros facetados combinables: género, década y sello */}
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-mono text-slate-400 font-bold flex items-center gap-1 uppercase tracking-wider">
                  <Filter className="w-2.5 h-2.5 text-emerald-400" />
                  <span>Filtros:</span>
                </label>
                {hasActiveFacetFilters && (
                  <button
                    type="button"
                    onClick={clearFacetFilters}
                    className="text-[9px] text-emerald-400 hover:underline font-mono"
                  >
                    Limpiar
                  </button>
                )}
              </div>

              <div>
                <label className="block text-[9px] font-mono text-slate-500 dark:text-slate-400 mb-0.5 uppercase tracking-wider">
                  Género
                </label>
                <select
                  value={selectedSecondaryGenre}
                  onChange={(e) => {
                    setSelectedSecondaryGenre(e.target.value);
                    setSelectedArtistKey(null);
                    setSelectedReleaseId(null);
                  }}
                  className="w-full bg-white dark:bg-[#0c1015] border border-slate-300 dark:border-white/[0.12] hover:border-slate-400 dark:hover:border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 transition shadow-inner cursor-pointer"
                >
                  <option value={FACET_ALL}>Todos los géneros ({availableGenres.length})</option>
                  {availableGenres.map((g) => (
                    <option key={g.name} value={g.name}>
                      {g.name} ({g.count})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-mono text-slate-500 dark:text-slate-400 mb-0.5 uppercase tracking-wider">
                  Grupo
                </label>
                <select
                  value={selectedSecondaryGroup}
                  title={selectedSecondaryGroup !== FACET_ALL ? selectedSecondaryGroup : undefined}
                  onChange={(e) => {
                    setSelectedSecondaryGroup(e.target.value);
                    setSelectedArtistKey(null);
                    setSelectedReleaseId(null);
                  }}
                  className="w-full bg-white dark:bg-[#0c1015] border border-slate-300 dark:border-white/[0.12] hover:border-slate-400 dark:hover:border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 transition shadow-inner cursor-pointer"
                >
                  <option value={FACET_ALL}>Todos los grupos ({availableGroups.length})</option>
                  {availableGroups.map((g) => (
                    <option key={g.name} value={g.name}>
                      {g.name} ({g.count})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-mono text-slate-500 dark:text-slate-400 mb-0.5 uppercase tracking-wider">
                  Álbum
                </label>
                <select
                  value={selectedSecondaryAlbum}
                  title={selectedSecondaryAlbum !== FACET_ALL ? selectedSecondaryAlbum : undefined}
                  onChange={(e) => {
                    setSelectedSecondaryAlbum(e.target.value);
                    setSelectedArtistKey(null);
                    setSelectedReleaseId(null);
                  }}
                  className="w-full bg-white dark:bg-[#0c1015] border border-slate-300 dark:border-white/[0.12] hover:border-slate-400 dark:hover:border-white/25 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 transition shadow-inner cursor-pointer"
                >
                  <option value={FACET_ALL}>Todos los álbumes ({availableAlbums.length})</option>
                  {availableAlbums.map((a) => (
                    <option key={a.name} value={a.name}>
                      {a.name} ({a.count})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] font-mono text-slate-500 dark:text-slate-400 mb-0.5 uppercase tracking-wider">
                    Década
                  </label>
                  <select
                    value={selectedDecade}
                    onChange={(e) => {
                      setSelectedDecade(e.target.value);
                      setSelectedArtistKey(null);
                      setSelectedReleaseId(null);
                    }}
                    className="w-full bg-white dark:bg-[#0c1015] border border-slate-300 dark:border-white/[0.12] hover:border-slate-400 dark:hover:border-white/25 rounded-lg px-2 py-1.5 text-[11px] text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 transition shadow-inner cursor-pointer"
                  >
                    <option value={FACET_ALL}>Todas ({availableDecades.length})</option>
                    {availableDecades.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name} ({d.count})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[9px] font-mono text-slate-500 dark:text-slate-400 mb-0.5 uppercase tracking-wider">
                    Sello
                  </label>
                  <select
                    value={selectedPublisher}
                    title={selectedPublisher !== FACET_ALL ? selectedPublisher : undefined}
                    onChange={(e) => {
                      setSelectedPublisher(e.target.value);
                      setSelectedArtistKey(null);
                      setSelectedReleaseId(null);
                    }}
                    className="w-full bg-white dark:bg-[#0c1015] border border-slate-300 dark:border-white/[0.12] hover:border-slate-400 dark:hover:border-white/25 rounded-lg px-2 py-1.5 text-[11px] text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40 transition shadow-inner cursor-pointer"
                  >
                    <option value={FACET_ALL}>Todos ({availablePublishers.length})</option>
                    {availablePublishers.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name} ({p.count})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-mono text-slate-500 dark:text-slate-400 mb-0.5 uppercase tracking-wider">
                  Calificación
                </label>
                <select
                  value={selectedRatingFilter}
                  title={
                    selectedRatingFilter !== FACET_ALL
                      ? RATING_FILTER_LABELS[selectedRatingFilter] ?? selectedRatingFilter
                      : undefined
                  }
                  onChange={(e) => {
                    setSelectedRatingFilter(e.target.value);
                    setSelectedArtistKey(null);
                    setSelectedReleaseId(null);
                  }}
                  className="w-full bg-white dark:bg-[#0c1015] border border-slate-300 dark:border-white/[0.12] hover:border-slate-400 dark:hover:border-white/25 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/40 transition shadow-inner cursor-pointer"
                >
                  <option value={FACET_ALL}>Todas las calificaciones</option>
                  {availableRatings.map((option) => (
                    <option key={option.name} value={option.name}>
                      ★ {RATING_FILTER_LABELS[option.name] ?? option.name} ({option.count})
                    </option>
                  ))}
                </select>
              </div>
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
                  className="absolute right-2 top-1.5 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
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
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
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
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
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
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
                title="Ordenar por reproducciones acumuladas"
              >
                Plays {sortCriteria === "plays" ? (sortAscending ? "▲" : "▼") : ""}
              </button>
            </div>
          </div>

          {/* Artists Scroll List */}
          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.03] explorer-list">
            {sortedEntityGroups.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 italic">
                No se encontraron resultados para "{artistSearchQuery}".
              </div>
            ) : (
              directoryRows.map((row) => {
                if (row.type === "section") {
                  const styles = DIRECTORY_SECTION_STYLES[row.variant];
                  const labels = getEntityLabels(groupBy);
                  const noun =
                    row.variant === "all"
                      ? row.count === 1
                        ? "tema"
                        : "temas"
                      : (row.count === 1 ? labels.singular : labels.plural).toLocaleLowerCase();
                  return (
                    <div
                      key={row.key}
                      title={row.detail}
                      className={`px-3 py-1.5 border-y ${styles.box}`}
                    >
                      <div className="flex items-start gap-1.5">
                        <Music2
                          className={`w-3 h-3 mt-0.5 shrink-0 ${styles.icon}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-[10px] font-bold uppercase tracking-[0.06em] leading-snug ${styles.text}`}
                          >
                            {row.label}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            · {row.count} {noun}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const g = row.group;
                const displayName = row.label ?? g.key;
                const isSelected = activeEntity?.key === g.key;
                const artistPlays = g.totalPlays;

                return (
                  <div
                    key={g.key}
                    onClick={() => {
                      setSelectedArtistKey(
                        row.isCollection ? ALL_GENRE_TRACKS_KEY : g.key
                      );
                      setSelectedReleaseId(null);
                    }}
                    className={`px-3 py-2.5 flex items-center gap-3.5 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-gradient-to-r from-emerald-100 to-transparent text-emerald-800 border-l-4 border-emerald-500 font-semibold dark:from-emerald-950/70 dark:text-emerald-200 dark:border-emerald-400"
                        : "hover:bg-slate-100 text-slate-700 dark:hover:bg-white/[0.03] dark:text-slate-300"
                    }`}
                  >
                    {/* Real Cover Thumbnail or Initials Avatar */}
                    {row.isCollection ? (
                      <div className="w-12 h-12 rounded-lg shrink-0 flex items-center justify-center bg-gradient-to-br from-violet-500/25 to-fuchsia-500/15 border border-violet-500/30 text-violet-600 dark:text-violet-300">
                        <ListMusic className="w-5 h-5" aria-hidden="true" />
                      </div>
                    ) : (
                      <LazyArtistAvatar
                        artistKey={g.key !== "(Sin especificar)" ? g.key : undefined}
                        name={g.key}
                        tracks={g.tracks}
                        isSelected={isSelected}
                        imageType={entityImageTypeFor(groupBy)}
                        coverFallback={groupBy === "album"}
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <div
                        className={`truncate text-sm font-semibold tracking-tight ${
                          isSelected
                            ? "text-emerald-900 dark:text-emerald-300 font-bold"
                            : "text-slate-800 dark:text-slate-100"
                        }`}
                        title={displayName}
                      >
                        {displayName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-1 flex items-center gap-1.5">
                        <span>
                          {g.count} {g.count === 1 ? "tema" : "temas"}
                        </span>
                        {artistPlays > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-emerald-500 dark:text-emerald-400 font-bold">▶ {artistPlays}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {row.isCollection && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (g.tracks.length > 0) {
                            playTrack(g.tracks[0], g.tracks);
                          }
                        }}
                        className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/40 text-violet-600 dark:text-violet-300 transition active:scale-95"
                        title="Reproducir todas las canciones con este género"
                      >
                        <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                      </button>
                    )}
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
        {lyricsReference && referenceTrack && (
          <section
            aria-label="Canción de referencia"
            className="flex flex-shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 shadow-sm dark:border-white/[0.08] dark:bg-[#080c11]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                  lyricsReference.source === "player"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                    : "border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300"
                }`}
              >
                {lyricsReference.source === "player" ? (
                  isPlaying ? (
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  ) : (
                    <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  )
                ) : (
                  <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
                    Canción de referencia
                  </span>
                  <span
                    className={`rounded-full border px-1.5 py-0.5 text-[9px] font-mono font-bold ${
                      lyricsReference.source === "player"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                    }`}
                  >
                    {lyricsReference.source === "player"
                      ? isPlaying
                        ? "En reproducción"
                        : "Canción activa"
                      : "Selección del Editor"}
                  </span>
                </div>
                <p
                  className="truncate text-xs text-slate-600 dark:text-slate-300"
                  title={`${referenceTrack.title || referenceTrack.filename}${
                    referenceTrack.artist || referenceTrack.album_artist
                      ? ` · ${referenceTrack.artist || referenceTrack.album_artist}`
                      : ""
                  }${referenceTrack.album ? ` · ${referenceTrack.album}` : ""}`}
                >
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {referenceTrack.title || referenceTrack.filename}
                  </span>
                  {(referenceTrack.artist || referenceTrack.album_artist) && (
                    <span> · {referenceTrack.artist || referenceTrack.album_artist}</span>
                  )}
                  {referenceTrack.album && <span> · {referenceTrack.album}</span>}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {referenceContextOptions.map((option) => {
                const Icon = TRACK_CONTEXT_ICONS[option.field];
                const isActive = isTrackContextActive(
                  option,
                  groupBy,
                  activeEntity?.key,
                  Boolean(activeEntity?.isGenreCollection)
                );
                return (
                  <button
                    key={option.field}
                    type="button"
                    onClick={() =>
                      applyNavigationContext(
                        option.field,
                        option.value,
                        referenceTrack.path
                      )
                    }
                    aria-pressed={isActive}
                    title={`Ir a ${option.label}: ${option.value}`}
                    className={`inline-flex max-w-[190px] items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-mono font-semibold transition active:translate-y-[1px] ${
                      isActive
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/15 dark:text-emerald-200"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-500/40 hover:text-emerald-700 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-emerald-400/40 dark:hover:text-emerald-300"
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="shrink-0">{option.label}</span>
                    <span className="truncate font-normal opacity-75">
                      {option.value}
                    </span>
                  </button>
                );
              })}
              {activeEntity && (
                <button
                  type="button"
                  onClick={() => setActiveArtistTab("versiones")}
                  title="Ver coincidencias de letra de esta canción de referencia"
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[10px] font-mono font-bold text-emerald-700 transition hover:bg-emerald-500/20 active:translate-y-[1px] dark:text-emerald-300"
                >
                  <ScrollText className="h-3 w-3" aria-hidden="true" />
                  Coincidencias
                </button>
              )}
            </div>
          </section>
        )}
        {activeEntity ? (
          <>
            {/* =================================================================== */}
            {/* HEADER DEL ARTISTA: NOMBRE GRANDE + FOTO/AVATAR + STATS DESTACADAS  */}
            {/* Y POR DEBAJO: LAS 3 PESTAÑAS (Discografía, Voces Similares, Estadísticas) */}
            {/* =================================================================== */}
            <header className="border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#070b10] dark:bg-gradient-to-b dark:from-[#0a0f16] dark:via-[#070b10] dark:to-[#050505] flex flex-col flex-shrink-0 z-10 shadow-sm">
              
              {/* Renglón 1: Foto del Artista + Nombre Grande + Play All + Estadísticas Destacadas */}
              <div className={`px-4 ${isLaptop ? "pt-3 pb-2.5" : "pt-5 pb-4"} flex items-center justify-between gap-4`}>
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Botón para alternar Columna Izquierda (Directorio) */}
                  <button
                    type="button"
                    onClick={() => setShowLeftSidebar(!showLeftSidebar)}
                    className="p-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 dark:bg-black/60 dark:hover:bg-white/[0.08] dark:border-white/[0.1] dark:text-slate-300 dark:hover:text-white transition flex-shrink-0"
                    title={showLeftSidebar ? "Ocultar panel de directorio" : "Mostrar panel de directorio"}
                  >
                    {showLeftSidebar ? (
                      <ChevronLeft className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-emerald-400" />
                    )}
                  </button>

                  {/* Retrato del artista/grupo: foto local con respaldo a la portada del primer disco */}
                  <div className={`${isLaptop ? "w-14 h-14" : "w-20 h-20"} group rounded-lg overflow-hidden ring-2 ring-emerald-500/40 shadow-xl relative bg-slate-200 dark:bg-black/60 flex-shrink-0 flex items-center justify-center`}>
                    {activeEntity.isGenreCollection ? (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-600 via-violet-500 to-fuchsia-600 text-white">
                        <ListMusic
                          className={isLaptop ? "w-6 h-6" : "w-9 h-9"}
                          aria-hidden="true"
                        />
                      </div>
                    ) : (
                      <ArtistPortrait
                        key={activeEntity.key}
                        artistKey={activeEntity.key}
                        fallbackTrack={artistPhotoTrack}
                        isLaptop={isLaptop}
                        imageType={entityImageTypeFor(activeEntity.kind)}
                        allowCoverFallback={activeEntity.kind === "album"}
                        monogramTextClassName={isLaptop ? "text-base" : "text-2xl"}
                      />
                    )}
                  </div>

                  {/* Nombre en Grande y Estadísticas Destacadas Debajo */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <h2
                        title={activeEntity.displayName}
                        className={`${
                          activeEntity.isGenreCollection
                            ? isLaptop
                              ? "text-lg sm:text-xl"
                              : "text-xl sm:text-2xl lg:text-3xl"
                            : isLaptop
                            ? "text-2xl sm:text-3xl"
                            : "text-3xl sm:text-4xl"
                        } font-black text-slate-900 dark:text-white tracking-tight truncate max-w-lg lg:max-w-2xl`}
                      >
                        {activeEntity.displayName}
                      </h2>
                      <button
                        type="button"
                        onClick={handlePlayAllArtist}
                        className="w-9 h-9 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shadow-[0_0_12px_rgba(52,211,153,0.4)] transition active:scale-95 flex-shrink-0"
                        title={
                          activeEntity.isGenreCollection
                            ? "Reproducir todas las canciones con este género"
                            : "Reproducir todo este artista"
                        }
                      >
                        <Play className="w-4 h-4 fill-slate-950 text-slate-950 ml-0.5" />
                      </button>
                    </div>

                    {/* Estadísticas Visibles y Legibles debajo del nombre */}
                    <div className={`flex items-center gap-2 ${isLaptop ? "text-xs mt-1" : "text-sm mt-1.5"} text-slate-600 dark:text-slate-300 font-mono truncate`}>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        ▶ {activeEntity.totalPlays} reproducciones
                      </span>
                      {activeEntity.isGenreCollection ? (
                        <>
                          <span>·</span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {activeEntity.count}{" "}
                            {activeEntity.count === 1 ? "tema" : "temas"} con{" "}
                            {activeEntity.genre}
                          </span>
                        </>
                      ) : (
                        <>
                          <span>·</span>
                          <span className="text-slate-800 dark:text-slate-200">
                            {artistReleases.length}{" "}
                            {artistReleases.length === 1
                              ? "producción"
                              : "producciones"}
                          </span>
                          <span>·</span>
                          <span className="text-slate-500 dark:text-slate-400">{activeEntity.count} temas locales</span>
                          {hasActiveYearFilter && activeYearRangeLabel && (
                            <>
                              <span>·</span>
                              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                {activeYearRangeLabel}
                              </span>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Botones de acción derecha y toggle de columna derecha */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* Selector de Densidad de Pantalla: Laptop vs Monitor */}
                  <div className="flex items-center rounded-lg bg-slate-100 dark:bg-black/70 border border-slate-200 dark:border-white/[0.1] p-0.5 shadow-inner">
                    <button
                      type="button"
                      onClick={() => setDensityMode("laptop")}
                      className={`px-2 py-1 rounded-md text-[11px] font-mono flex items-center gap-1.5 transition-colors ${
                        isLaptop
                          ? "bg-emerald-500/20 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-300 font-bold border border-emerald-500/40 shadow-sm"
                          : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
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
                          ? "bg-emerald-500/20 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-300 font-bold border border-emerald-500/40 shadow-sm"
                          : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                      }`}
                      title="Modo Monitor: Diseño amplio para pantallas de 24 a 32+ pulgadas"
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span className="hidden xl:inline">Monitor</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSendToEditor(activeEntity.tracks)}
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
                  className={`py-2.5 px-3.5 border-b-2 text-sm font-bold flex items-center gap-1.5 transition ${
                    activeArtistTab === "disco"
                      ? "border-emerald-500 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                      : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium"
                  }`}
                >
                  <Disc className="w-4 h-4" />
                  <span>
                    {activeEntity.isGenreCollection
                      ? "Canciones"
                      : getEntityLabels(groupBy).contentTab}
                  </span>
                  <span className="px-1.5 py-0.2 rounded bg-slate-200 text-[11px] font-mono text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
                    {activeEntity.isGenreCollection
                      ? activeEntity.count
                      : artistReleases.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveArtistTab("similares")}
                  className={`py-2.5 px-3.5 border-b-2 text-sm font-bold flex items-center gap-1.5 transition ${
                    activeArtistTab === "similares"
                      ? "border-emerald-500 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                      : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Afinidad Musical</span>
                  <span className="px-1.5 py-0.2 rounded bg-slate-200 text-[11px] font-mono text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
                    {affinityResults.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveArtistTab("metricas")}
                  className={`py-2.5 px-3.5 border-b-2 text-sm font-bold flex items-center gap-1.5 transition ${
                    activeArtistTab === "metricas"
                      ? "border-emerald-500 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                      : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium"
                  }`}
                >
                  <Activity className="w-4 h-4" />
                  <span>Estadísticas</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveArtistTab("versiones")}
                  className={`py-2.5 px-3.5 border-b-2 text-sm font-bold flex items-center gap-1.5 transition ${
                    activeArtistTab === "versiones"
                      ? "border-emerald-500 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                      : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium"
                  }`}
                >
                  <ScrollText className="w-4 h-4" />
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
                      <div className={`${isLaptop ? "w-36 h-36 sm:w-40 sm:h-40" : "w-56 h-56 sm:w-60 sm:h-60"} rounded-lg overflow-hidden shadow-[0_20px_45px_rgba(0,0,0,0.95)] ring-1 ring-slate-200 dark:ring-white/[0.14] border border-slate-200 dark:border-white/[0.05] bg-slate-200 dark:bg-[#0c1016] relative flex-shrink-0 group`}>
                        {currentRelease.id === "ALL" ? (
                          <ArtistPortrait
                            key={activeEntity.key}
                            artistKey={activeEntity.key}
                            fallbackTrack={currentRelease.repTrack}
                            isLaptop={isLaptop}
                            interactive={false}
                            imageType={entityImageTypeFor(activeEntity.kind)}
                            allowCoverFallback={activeEntity.kind === "album"}
                            monogramTextClassName={isLaptop ? "text-xl" : "text-4xl"}
                          />
                        ) : (
                          <CoverArtImage
                            key={currentRelease.repTrack?.path || currentRelease.id}
                            track={currentRelease.repTrack}
                            isSingle={currentRelease.isSingle}
                            title={currentRelease.displayTitle}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}

                        {/* Badge de Formato en la esquina superior izquierda */}
                        <div className={`absolute ${isLaptop ? "top-1.5 left-1.5" : "top-2 left-2"} z-20`}>
                          <span
                            className={`${isLaptop ? "px-1.5 py-0.2 text-[8px]" : "px-2 py-0.5 text-[9px]"} rounded-md font-mono font-bold border ${
                              currentRelease.isSingle
                                ? "bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-500/40"
                                : "bg-amber-50 text-amber-900 border-amber-300 dark:bg-black/80 dark:text-amber-300 dark:border-amber-500/30"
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
                            className={`${isLaptop ? "text-sm sm:text-base font-bold" : "text-base sm:text-lg font-black"} text-slate-900 dark:text-white tracking-tight leading-tight text-center`}
                          />
                        </div>

                        {/* 2. Cantante / Artista Principal */}
                        {!activeEntity.isGenreCollection && (
                          <div className={`flex items-center justify-center gap-1.5 ${isLaptop ? "text-xs" : "text-sm mt-0.5"} text-emerald-300 font-medium`}>
                            <User className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                            <span className="truncate">{activeEntity.key}</span>
                          </div>
                        )}

                        {/* 3. Grupo (si difiere del cantante) */}
                        {currentRelease.groupName && currentRelease.groupName.toLowerCase() !== activeEntity.key.toLowerCase() && (
                          <div className={`flex items-center justify-center gap-1.5 ${isLaptop ? "text-xs" : "text-sm"} text-slate-600 dark:text-slate-300 font-semibold`}>
                            <Users className="w-4 h-4 text-teal-400 flex-shrink-0" />
                            <span className="truncate">{currentRelease.groupName}</span>
                          </div>
                        )}

                        {/* 4. Cascada de Metadatos de Producción: Año, Sello y Formato */}
                        <div className={`flex flex-wrap items-center justify-center ${isLaptop ? "gap-1 mt-0.5 pt-1 text-[10px]" : "gap-1.5 mt-1 pt-1.5 text-[11px]"} border-t border-slate-200 dark:border-white/[0.08] w-full font-mono`}>
                          {currentRelease.year && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:border-white/[0.08] flex items-center gap-1 shadow-sm">
                              <Calendar className="w-3 h-3 text-amber-400" />
                              <span>{currentRelease.year}</span>
                            </span>
                          )}

                          {currentRelease.publisher && (
                            <span
                              className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:border-white/[0.08] flex items-center gap-1 max-w-[150px] truncate shadow-sm"
                              title={`Sello discográfico: ${currentRelease.publisher}`}
                            >
                              <Disc className="w-3 h-3 text-sky-400 flex-shrink-0" />
                              <span className="truncate">{formatMultiValue(currentRelease.publisher)}</span>
                            </span>
                          )}

                          <span
                            className={`px-2 py-0.5 rounded-md border font-semibold shadow-sm ${
                              currentRelease.isSingle
                                ? "bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-500/30"
                                : "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-500/30"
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
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">Listado de Canciones</span>
                          <span className="text-[10px] font-mono text-slate-400">
                            ({currentRelease.tracks.length} {currentRelease.tracks.length === 1 ? "tema" : "temas"})
                          </span>
                          <button
                            type="button"
                            onClick={() => handlePlayRelease(currentRelease)}
                            className="ml-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 flex-shrink-0"
                            title={
                              activeEntity.isGenreCollection
                                ? "Reproducir todas las canciones con este género"
                                : currentRelease.id === "ALL"
                                ? "Reproducir todos los temas del artista"
                                : "Reproducir este lanzamiento"
                            }
                          >
                            <Play className="w-3 h-3 fill-emerald-300" />
                            <span className="hidden sm:inline">
                              {activeEntity.isGenreCollection
                                ? "Reproducir todo"
                                : currentRelease.id === "ALL"
                                ? "Reproducir todo"
                                : `Reproducir ${currentRelease.isSingle ? "Single" : "Álbum"}`}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Tabla scrolleable de Canciones */}
                      <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-slate-100 dark:[&::-webkit-scrollbar-track]:bg-black/20 [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-emerald-500/40">
                        <table className="w-full text-left text-xs table-fixed">
                          <colgroup>
                            <col className="w-9" />
                            <col className="w-[30%]" />
                            <col className="w-[18%]" />
                            <col className="w-[15%]" />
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
                              <th className={`${isLaptop ? "py-1.5 px-2" : "py-2 px-2.5"}`}>Género</th>
                              <th className="py-2 px-1 text-center">Extensión</th>
                              <th className="py-2 px-1 text-center">BPM</th>
                              <th className="py-2 px-1 text-center">Key</th>
                              <th className="py-2 px-1 text-center">Duración</th>
                              <th className="py-2 px-2.5 text-right">Plays</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-white/[0.03]">
                            {currentRelease.tracks.map((track, idx) => {
                              const isThisTrackPlaying =
                                isSamePath(currentTrack?.path, track.path) && isPlaying;
                              const isThisTrackCurrent = isSamePath(
                                currentTrack?.path,
                                track.path
                              );
                              const isReferenceTrack =
                                referenceTrack !== null &&
                                isSamePath(referenceTrack.path, track.path);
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
                                      ? "bg-emerald-50 text-emerald-800 border-l-2 border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-400"
                                      : isReferenceTrack
                                        ? "bg-sky-50 text-sky-900 border-l-2 border-sky-500 dark:bg-sky-950/30 dark:text-sky-100 dark:border-sky-400"
                                        : "hover:bg-slate-50 text-slate-700 dark:hover:bg-white/[0.03] dark:text-slate-300"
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
                                    <div className="flex min-w-0 items-center gap-1.5">
                                      <HoverMarqueeText
                                        text={track.title || track.filename}
                                        className="font-semibold text-slate-900 group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-300 text-xs"
                                      />
                                      {track.rating ? (
                                        <span
                                          title={`Clasificación: ${formatRatingValue(track.rating)} de 5 estrellas`}
                                          className="inline-flex shrink-0 items-center gap-0.5 rounded border border-amber-500/30 bg-amber-500/10 px-1 py-0.5 font-mono text-[9px] font-bold text-amber-600 dark:text-amber-300"
                                        >
                                          <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                                          {formatRatingValue(track.rating)}
                                        </span>
                                      ) : null}
                                      {isReferenceTrack && (
                                        <span
                                          title="Canción de referencia para las coincidencias de letras"
                                          className="shrink-0 rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[8px] font-mono font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300"
                                        >
                                          Referencia
                                        </span>
                                      )}
                                    </div>
                                  </td>

                                  <td className="py-1.5 px-2.5 text-slate-800 dark:text-slate-200 overflow-hidden">
                                    <HoverMarqueeText
                                      text={groupBy === "artist" ? formatMultiValue(track.album_artist) || "-" : formatMultiValue(track.artist) || "-"}
                                      className="text-slate-800 dark:text-slate-200 text-xs font-medium"
                                    />
                                  </td>

                                  <td className="py-1.5 px-2.5 text-slate-600 dark:text-slate-300 overflow-hidden">
                                    <span className="block truncate" title={track.genre || undefined}>
                                      {formatMultiValue(track.genre) || "—"}
                                    </span>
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

                                  <td className="py-1.5 px-1 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300">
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
                {!activeEntity.isGenreCollection && (
                <div className={`border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#07090c] ${isLaptop ? "p-1.5 pb-2" : "p-2.5"} flex-shrink-0 relative`}>
                  
                  {/* Encabezado del Carrusel con Controles de Desplazamiento */}
                  <div className={`flex flex-wrap items-center justify-between gap-2 ${isLaptop ? "mb-1" : "mb-1.5"} px-1`}>
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold tracking-wider">
                      Producciones Discográficas ({artistReleases.length})
                    </span>
                    
                    <div className="flex flex-wrap items-center gap-2">
                      {canShowAllGroupProductions && (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={showAllGroupProductions}
                          onClick={() => setShowAllGroupProductions((prev) => !prev)}
                          title="Con el switch activado se muestran todas las producciones del grupo aunque estén fuera del intervalo de años seleccionado"
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-white/[0.14] bg-white dark:bg-white/[0.04] px-2 py-1 font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-400/60 transition"
                        >
                          <span
                            className={`relative inline-flex h-3.5 w-6 shrink-0 items-center rounded-full transition-colors ${
                              showAllGroupProductions
                                ? "bg-emerald-500"
                                : "bg-slate-300 dark:bg-white/20"
                            }`}
                            aria-hidden="true"
                          >
                            <span
                              className={`inline-block h-2.5 w-2.5 rounded-full bg-white shadow transition-transform ${
                                showAllGroupProductions
                                  ? "translate-x-[12px]"
                                  : "translate-x-[2px]"
                              }`}
                            />
                          </span>
                          <span>
                            {groupBy === "album_artist"
                              ? "Mostrar también las demás producciones de este cantante"
                              : "Mostrar también las demás producciones de este grupo"}
                          </span>
                        </button>
                      )}
                      <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollCarousel("left")}
                        className="p-1 rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 dark:bg-black/60 dark:hover:bg-white/[0.08] dark:border-white/[0.08] dark:text-slate-300 dark:hover:text-white transition"
                        title="Desplazar a la izquierda"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollCarousel("right")}
                        className="p-1 rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 dark:bg-black/60 dark:hover:bg-white/[0.08] dark:border-white/[0.08] dark:text-slate-300 dark:hover:text-white transition"
                        title="Desplazar a la derecha"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      </div>
                    </div>
                  </div>

                  {/* Fila Horizontal Scrolleable */}
                  <div
                    ref={carouselRef}
                    className={`flex items-center ${isLaptop ? "gap-2 pt-2 pb-1.5 px-1.5 -mt-2 -mx-1.5" : "gap-3 pt-2 pb-2.5 px-2 -mt-2 -mx-2"} overflow-x-auto scroll-smooth select-none [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:bg-slate-100 dark:[&::-webkit-scrollbar-track]:bg-white/[0.06] [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:border [&::-webkit-scrollbar-track]:border-slate-200 dark:[&::-webkit-scrollbar-track]:border-white/[0.08] [&::-webkit-scrollbar-thumb]:bg-gradient-to-r [&::-webkit-scrollbar-thumb]:from-emerald-500 [&::-webkit-scrollbar-thumb]:via-teal-400 [&::-webkit-scrollbar-thumb]:to-emerald-400 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:shadow-[0_0_12px_rgba(52,211,153,0.7)] [&::-webkit-scrollbar-thumb:hover]:from-emerald-400 [&::-webkit-scrollbar-thumb:hover]:to-teal-300`}
                  >
                    {carouselLeadingWidth > 0 && (
                      <div
                        aria-hidden
                        className="flex-shrink-0"
                        style={{ width: carouselLeadingWidth }}
                      />
                    )}
                    {carouselFirstIndex === 0 && allTracksRelease && (
                      <div
                        data-carousel-card
                        onClick={() => setSelectedReleaseId("ALL")}
                        onDoubleClick={() => handlePlayRelease(allTracksRelease)}
                        className={`flex-shrink-0 ${isLaptop ? "w-28 sm:w-32 p-1.5" : "w-44 sm:w-48 md:w-52 lg:w-56 p-2.5"} bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] rounded-lg transition-colors group cursor-pointer border active:translate-y-[1px] ${
                          currentRelease?.id === "ALL"
                            ? "border-emerald-400 ring-2 ring-emerald-500/40 bg-emerald-950/20 scale-[1.02]"
                            : "border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40 hover:scale-[1.01]"
                        }`}
                      >
                        <div className={`aspect-square rounded-md bg-slate-200 dark:bg-black border border-slate-200 dark:border-white/[0.08] relative overflow-hidden flex flex-col items-center justify-center text-center ${isLaptop ? "mb-1" : "mb-2"}`}>
                          <ArtistPortrait
                            artistKey={activeEntity.key}
                            fallbackTrack={artistPhotoTrack}
                            isLaptop={isLaptop}
                            interactive={false}
                            imageType={entityImageTypeFor(activeEntity.kind)}
                            allowCoverFallback={activeEntity.kind === "album"}
                            monogramTextClassName={isLaptop ? "text-base" : "text-2xl"}
                          />
                          <span
                            className={`absolute ${isLaptop ? "top-1 left-1 px-1.5 py-0.2 text-[8px]" : "top-1.5 left-1.5 px-2 py-0.5 text-[9px]"} rounded font-mono font-bold border bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/90 dark:text-emerald-300 dark:border-emerald-500/40`}
                          >
                            TODO
                          </span>
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <div className={`${isLaptop ? "w-8 h-8" : "w-11 h-11"} rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-lg active:scale-95 transition-transform`}>
                              <Play className={`${isLaptop ? "w-3.5 h-3.5" : "w-5 h-5"} fill-slate-950 ml-0.5`} />
                            </div>
                          </div>
                        </div>
                        <h5 className={`${isLaptop ? "text-[11px]" : "text-xs sm:text-sm"} font-bold text-slate-900 dark:text-white truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-300`}>
                          Toda la discografía
                        </h5>
                        <p className={`${isLaptop ? "text-[10px]" : "text-[11px]"} text-emerald-700 dark:text-emerald-400 truncate font-mono mt-0.5`}>
                          {activeEntity.count} temas · Reproducir todo
                        </p>
                        <div className={`flex items-center justify-between ${isLaptop ? "text-[10px] mt-1 pt-0.5" : "text-[11px] mt-1.5 pt-1"} text-slate-500 dark:text-slate-400 font-mono tabular-nums border-t border-slate-200 dark:border-white/[0.04]`}>
                          <span>Todos</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                            ▶ {activeEntity.totalPlays}
                          </span>
                        </div>
                      </div>
                    )}
                    {artistReleases.slice(carouselReleaseStart, carouselReleaseEnd).map((rel) => {
                      const isSelectedRel = currentRelease?.id === rel.id;
                      return (
                        <div
                          data-carousel-card
                          key={rel.id}
                          onClick={() => setSelectedReleaseId(rel.id)}
                          onDoubleClick={() => handlePlayRelease(rel)}
                          className={`flex-shrink-0 ${isLaptop ? "w-28 sm:w-32 p-1.5" : "w-44 sm:w-48 md:w-52 lg:w-56 p-2.5"} bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] rounded-lg transition-colors group cursor-pointer border active:translate-y-[1px] ${
                            isSelectedRel
                              ? "border-emerald-400 ring-2 ring-emerald-500/40 bg-emerald-950/20 scale-[1.02]"
                              : "border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40 hover:scale-[1.01]"
                          }`}
                        >
                          {/* Cuadrado de Portada con Badge */}
                          <div className={`aspect-square rounded-md bg-black border border-white/[0.08] relative overflow-hidden flex flex-col items-center justify-center text-center ${isLaptop ? "mb-1" : "mb-2"}`}>
                            <CoverArtImage
                              key={rel.repTrack?.path || rel.id}
                              track={rel.repTrack}
                              isSingle={rel.isSingle}
                              title={rel.displayTitle}
                              fallback="kumbia-sound"
                            />

                            {/* Badge */}
                            <span
                              className={`absolute ${isLaptop ? "top-1 left-1 px-1.5 py-0.2 text-[8px]" : "top-1.5 left-1.5 px-2 py-0.5 text-[9px]"} rounded font-mono font-bold border ${
                                rel.isSingle
                                  ? "bg-rose-50 text-rose-800 border-rose-300 dark:bg-red-950/90 dark:text-red-300 dark:border-red-500/40"
                                  : rel.formatType === "EP"
                                  ? "bg-purple-50 text-purple-800 border-purple-300 dark:bg-purple-950/90 dark:text-purple-300 dark:border-purple-500/40"
                                  : rel.formatType === "Cassette"
                                  ? "bg-cyan-50 text-cyan-800 border-cyan-300 dark:bg-cyan-950/90 dark:text-cyan-300 dark:border-cyan-500/40"
                                  : rel.formatType === "CD"
                                  ? "bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-950/90 dark:text-sky-300 dark:border-sky-500/40"
                                  : "bg-amber-50 text-amber-900 border-amber-300 dark:bg-black/80 dark:text-amber-300 dark:border-amber-500/30"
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
                            className={`${isLaptop ? "text-[11px]" : "text-xs sm:text-sm"} font-bold text-slate-900 dark:text-white truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-300`}
                            title={rel.displayTitle}
                          >
                            {rel.displayTitle}
                          </h5>

                          {rel.groupName && rel.groupName.toLowerCase() !== activeEntity.key.toLowerCase() && (
                            <p
                              className={`${isLaptop ? "text-[10px]" : "text-[11px]"} text-emerald-700 dark:text-emerald-400/90 truncate font-mono mt-0.5`}
                              title={rel.groupName}
                            >
                              {rel.groupName}
                            </p>
                          )}

                          <div className={`flex items-center justify-between ${isLaptop ? "text-[10px] mt-1 pt-0.5" : "text-[11px] mt-1.5 pt-1"} text-slate-400 font-mono tabular-nums border-t border-slate-200 dark:border-white/[0.04]`}>
                            <span>{rel.year || "—"}</span>
                            {rel.totalPlays > 0 && (
                              <span className="text-emerald-700 dark:text-emerald-400 font-bold tabular-nums">
                                ▶ {rel.totalPlays}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {carouselTrailingWidth > 0 && (
                      <div
                        aria-hidden
                        className="flex-shrink-0"
                        style={{ width: carouselTrailingWidth }}
                      />
                    )}
                  </div>

                </div>
                )}

              </div>
            )}

            {/* =================================================================== */}
            {/* PESTAÑA 2: AFINIDAD MUSICAL */}
            {/* =================================================================== */}
            {activeArtistTab === "similares" && (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#0b1016] sm:p-5">
                  <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-emerald-400" />
                        <span>Afinidad Musical</span>
                      </h3>
                      <p className="max-w-4xl text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-[13px]">
                        {activeEntity ? (
                          <>
                            <strong className="font-semibold text-slate-800 dark:text-slate-100">
                              {affinityLabels.plural} con mayor afinidad con «{activeEntity.displayName}».
                            </strong>{" "}
                            Cada {affinityLabels.singular.toLowerCase()} se compara pista a pista con «{activeEntity.displayName}»:
                            se calcula un promedio ponderado de los rasgos disponibles y ese es el porcentaje de
                            afinidad (100 % = coincidencia total). Las coincidencias que explican cada resultado
                            aparecen dentro de su tarjeta.
                          </>
                        ) : (
                          "Calculado en tu PC."
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Cálculo 100 % local: no se envía nada a internet. Pesos de esta vista:
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 xl:max-w-md xl:justify-end">
                      {affinityWeightInfo.map((info) => (
                        <span
                          key={info.factor}
                          title={info.detail}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[10.5px] text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300"
                        >
                          {info.label} <strong className="text-emerald-700 dark:text-emerald-300">{info.weight} %</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {affinityResults.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500 italic">
                    No hay suficientes datos para calcular afinidad.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 2xl:grid-cols-2 gap-4">
                    {affinityResults.map((result) => {
                      const isAlbumAffinity = (activeEntity?.kind ?? groupBy) === "album";
                      const candidateTracks =
                        tracksByNormalizedKey.get(result.normalizedKey) ??
                        EMPTY_AFFINITY_TRACKS;
                      const matches = buildAffinityMatches(
                        result,
                        activeEntity?.kind ?? groupBy
                      );
                      const coverBoxSize = isLaptop ? "w-16 h-16" : "w-20 h-20 sm:w-24 sm:h-24";
                      const monogramText = isLaptop ? "text-lg" : "text-2xl";

                      return (
                        <div
                          key={result.normalizedKey}
                          className="bg-gradient-to-b from-white to-slate-50 border border-slate-200 hover:border-emerald-500/40 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition group dark:from-[#0e141c] dark:to-[#070a0e] dark:border-white/[0.08] shadow-sm"
                        >
                          <div className="flex items-start gap-4 min-w-0 flex-1">
                            <div className={`${coverBoxSize} rounded-xl overflow-hidden border border-slate-200 flex-shrink-0 shadow-md dark:border-white/[0.12] bg-slate-100 dark:bg-black/40`}>
                              {isAlbumAffinity ? (
                                <DominantCoverThumb
                                  tracks={candidateTracks}
                                  name={result.key}
                                  textClassName={monogramText}
                                />
                              ) : (
                                <EntityMonogram
                                  name={result.key}
                                  kind={groupBy}
                                  textClassName={monogramText}
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <h4 className={`${isLaptop ? "text-sm" : "text-base"} font-bold text-slate-900 truncate group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-300`}>
                                  {result.key}
                                </h4>
                                <span
                                  title="Promedio ponderado de los rasgos compartidos"
                                  className="flex-shrink-0 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
                                >
                                  {result.score.toFixed(1)}% Afinidad
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-1">
                                {result.trackCount} pistas locales
                              </div>

                              {matches.length > 0 && (
                                <div className="mt-3 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-white/[0.07] dark:bg-black/20">
                                  <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    Qué comparten
                                  </div>
                                  <ul className="mt-1.5 space-y-1 text-[11px] font-mono">
                                    {matches.map((row) => (
                                      <li key={row.label} className="flex items-baseline gap-1.5">
                                        <span className="w-16 flex-shrink-0 text-slate-400 dark:text-slate-500">
                                          {row.label}:
                                        </span>
                                        <span
                                          className="min-w-0 break-words text-slate-700 dark:text-slate-200"
                                          title={row.title ?? row.value}
                                        >
                                          {row.value}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              clearFacetFilters();
                              setArtistSearchQuery("");
                              setSelectedArtistKey(result.key);
                              setActiveArtistTab("disco");
                              setSelectedReleaseId(null);
                            }}
                            className="px-3 py-2 rounded-lg bg-white dark:bg-[#131b24] hover:bg-slate-100 dark:hover:bg-[#1a2533] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/[0.08] text-xs font-mono flex items-center gap-1 transition flex-shrink-0 active:scale-95 self-start sm:self-center shadow-sm"
                          >
                            <span>Ver</span>
                            <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />
                          </button>
                        </div>
                      );
                    })}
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
                  <div className="bg-white border border-slate-200 p-3.5 rounded-xl font-mono shadow-sm dark:bg-[#0b1016] dark:border-white/[0.08]">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 dark:text-slate-400 uppercase tracking-wider">
                      Total Reproducciones
                    </span>
                    <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                      {libraryTotals.plays}
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Historial persistido en PC
                    </span>
                  </div>

                  <div className="bg-white border border-slate-200 p-3.5 rounded-xl font-mono shadow-sm dark:bg-[#0b1016] dark:border-white/[0.08]">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 dark:text-slate-400 uppercase tracking-wider">
                      Tempo Promedio (BPM)
                    </span>
                    <div className="text-2xl font-black text-sky-600 dark:text-sky-400 mt-1 tabular-nums">
                      {(() => {
                        const bpms = activeEntity.tracks
                          .map((t) => t.bpm)
                          .filter(Boolean) as number[];
                        if (bpms.length === 0) return "—";
                        return (
                          bpms.reduce((a, b) => a + b, 0) / bpms.length
                        ).toFixed(1);
                      })()}
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Velocidad habitual de interpretación
                    </span>
                  </div>

                  <div className="bg-white border border-slate-200 p-3.5 rounded-xl font-mono shadow-sm dark:bg-[#0b1016] dark:border-white/[0.08]">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 dark:text-slate-400 uppercase tracking-wider">
                      Tonalidad Predilecta
                    </span>
                    <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
                      {(() => {
                        const keys = activeEntity.tracks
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
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Clave armónica Camelot
                    </span>
                  </div>
                </div>

                {/* Estadísticas de la biblioteca por categoría */}
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-lg dark:bg-[#0b1016] dark:border-white/[0.08]">
                  <div className="p-3.5 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/30 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>
                          Estadísticas de {activeEntity?.key ?? "la biblioteca"}
                        </span>
                      </h3>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Basado en tus reproducciones de{" "}
                        {activeEntity
                          ? getEntityLabels(activeEntity.kind).singular.toLowerCase()
                          : "la biblioteca"}
                        . Una pista con varios valores suma en cada categoría.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      <span>
                        <strong className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {libraryTotals.plays}
                        </strong>{" "}
                        reproducciones
                      </span>
                      <span>
                        <strong className="text-sky-600 dark:text-sky-400 tabular-nums">
                          {libraryTotals.uniqueTracks}
                        </strong>{" "}
                        pistas
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 space-y-3">
                    <div className="flex flex-wrap gap-1">
                      {STAT_DIMENSIONS.filter((dimension) =>
                        entityDimensions.includes(dimension.key)
                      ).map((dimension) => {
                        const Icon = dimension.icon;
                        const isActive = effectiveStatDimension === dimension.key;
                        return (
                          <button
                            key={dimension.key}
                            type="button"
                            onClick={() => setStatDimension(dimension.key)}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10.5px] font-mono font-semibold border transition ${
                              isActive
                                ? "bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm"
                                : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/10"
                            }`}
                          >
                            <Icon className="w-3 h-3" />
                            <span>{dimension.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 p-0.5">
                        <button
                          type="button"
                          onClick={() => setStatMetric("plays")}
                          className={`px-2 py-1 rounded-md text-[10px] font-mono font-semibold transition ${
                            statMetric === "plays"
                              ? "bg-white text-slate-900 shadow-sm dark:bg-white/15 dark:text-white"
                              : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          Reproducciones
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatMetric("uniqueTracks")}
                          className={`px-2 py-1 rounded-md text-[10px] font-mono font-semibold transition ${
                            statMetric === "uniqueTracks"
                              ? "bg-white text-slate-900 shadow-sm dark:bg-white/15 dark:text-white"
                              : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          Pistas únicas
                        </button>
                      </div>

                      <div className="relative flex-1 min-w-[150px]">
                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-500" />
                        <input
                          type="text"
                          value={statQuery}
                          onChange={(e) => setStatQuery(e.target.value)}
                          placeholder="Buscar categoría..."
                          className="w-full bg-white dark:bg-black/50 border border-slate-200 dark:border-white/10 rounded-lg pl-8 pr-2.5 py-1.5 text-[11px] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/40"
                        />
                      </div>

                      <select
                        value={statLimit}
                        onChange={(e) => setStatLimit(Number(e.target.value))}
                        className="bg-white dark:bg-black/50 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-[10.5px] font-mono text-slate-700 dark:text-slate-300 cursor-pointer focus:outline-none focus:border-emerald-400"
                      >
                        <option value={10}>Top 10</option>
                        <option value={20}>Top 20</option>
                        <option value={50}>Top 50</option>
                      </select>
                    </div>

                    {visibleCategoryStats.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500 italic">
                        {libraryTotals.plays === 0
                          ? "Aún no hay reproducciones registradas."
                          : "Ninguna categoría coincide con la búsqueda."}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {visibleCategoryStats.map((item, idx) => {
                          const value =
                            statMetric === "plays"
                              ? item.plays
                              : item.uniqueTracks;
                          const percentage = Math.max(
                            2,
                            Math.round((value / maxCategoryValue) * 100)
                          );
                          const colors = STAT_COLORS[effectiveStatDimension];
                          return (
                            <div key={item.name}>
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-5 text-right font-mono text-[10px] text-slate-500 tabular-nums">
                                    {idx + 1}
                                  </span>
                                  <span
                                    className="truncate font-semibold text-slate-900 dark:text-white"
                                    title={item.name}
                                  >
                                    {item.name}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0 font-mono text-[10px] tabular-nums">
                                  <span className={colors.text}>
                                    {value}{" "}
                                    {statMetric === "plays"
                                      ? "plays"
                                      : value === 1
                                      ? "pista"
                                      : "pistas"}
                                  </span>
                                  <span className="text-slate-500 dark:text-slate-400">
                                    {statMetric === "plays"
                                      ? `${item.uniqueTracks} pistas`
                                      : `${item.plays} plays`}
                                  </span>
                                </div>
                              </div>
                              <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${colors.bar}`}
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Top 10 Canciones Más Reproducidas de este Artista */}
                <div className="bg-gradient-to-b from-white to-slate-50 border border-slate-200 rounded-xl overflow-hidden shadow-lg dark:from-[#0e141c] dark:to-[#070a0e] dark:border-white/[0.08]">
                  <div className="p-3 bg-slate-100 border-b border-slate-200 dark:bg-black/40 dark:border-white/[0.08] flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">
                      Top Canciones Más Escuchadas de {activeEntity.displayName}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                      Contabilizado automáticamente
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200 dark:divide-white/[0.03] text-xs">
                    {topTracksForArtist.map(({ track, playCount }, idx) => (
                      <div
                        key={track.path}
                        onDoubleClick={() =>
                          playTrack(track, activeEntity.tracks)
                        }
                        className="p-2.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-white/[0.03] cursor-pointer transition active:scale-[0.99]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-5 text-center font-mono font-bold tabular-nums ${
                              idx === 0 ? "text-amber-600 dark:text-amber-400" : "text-slate-500 dark:text-slate-400"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-white truncate">
                              {track.title || track.filename}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono truncate">
                              {track.album || "Single"}{" "}
                              {track.year ? `(${track.year})` : ""}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 font-mono tabular-nums flex-shrink-0">
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold tabular-nums">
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
              <LyricMatchesView reference={lyricsReference} />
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
        <aside className={`${isLaptop ? "w-56 md:w-60" : "w-64 md:w-72"} flex-shrink-0 border-l border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#07090c] flex flex-col transition-all duration-300 animate-fade-in z-20`}>
          {/* Top Played Header */}
          <div className="p-3 border-b border-slate-200 bg-slate-50 dark:border-white/[0.08] dark:bg-[#090d12] flex items-center justify-between flex-shrink-0">
            <span className="text-[10px] font-mono uppercase text-emerald-600 dark:text-emerald-400 font-bold tracking-wider">
              Top Más Reproducidas
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono text-slate-500">Del Artista</span>
              <button
                type="button"
                onClick={() => setActiveArtistTab("metricas")}
                className="p-1 rounded text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-white/10 transition"
                title="Ver estadísticas de la biblioteca"
                aria-label="Ver estadísticas de la biblioteca"
              >
                <BarChart3 className="w-3.5 h-3.5" />
              </button>
            </div>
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
                    playTrack(track, activeEntity?.tracks || [track])
                  }
                  className="p-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 dark:bg-black/40 dark:hover:bg-white/[0.03] dark:border-white/[0.04] flex items-center justify-between cursor-pointer transition active:scale-[0.98] group"
                  title="Doble clic para reproducir"
                >
                  <div className="truncate pr-2">
                    <div className="font-medium text-slate-900 truncate group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-300">
                      {track.title || track.filename}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono truncate">
                      {track.album || "Single"}
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums flex-shrink-0">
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
