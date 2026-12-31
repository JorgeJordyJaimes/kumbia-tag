import type { GroupByField, SortCriteria } from "./grouping";

export type ExplorerDensityMode = "laptop" | "monitor";

export type ExplorerArtistTab = "disco" | "similares" | "metricas" | "versiones";

function readInitialDensityMode(): ExplorerDensityMode {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("kumbia_explorer_density");
    if (saved === "laptop" || saved === "monitor") return saved;
    return window.innerHeight < 860 ? "laptop" : "monitor";
  }
  return "monitor";
}

/**
 * Estado de sesión en memoria del Explorador.
 *
 * Vive fuera de React para conservar la navegación (artista, producción,
 * pestaña y orden) al alternar entre vistas sin reiniciar la aplicación.
 */
export const explorerSession = {
  selectedArtistKey: null as string | null,
  selectedReleaseId: null as string | null,
  groupBy: "album_artist" as GroupByField,
  secondaryYearMin: null as number | null,
  secondaryYearMax: null as number | null,
  secondaryGenre: "ALL" as string,
  secondaryGroup: "ALL" as string,
  secondaryAlbum: "ALL" as string,
  secondaryDecade: "ALL" as string,
  secondaryPublisher: "ALL" as string,
  secondaryRating: "ALL" as string,
  activeTab: "disco" as ExplorerArtistTab,
  sortCriteria: "name" as SortCriteria,
  sortAscending: true,
  densityMode: readInitialDensityMode(),
};
