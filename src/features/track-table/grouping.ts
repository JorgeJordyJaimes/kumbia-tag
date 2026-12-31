import type { AudioMetadata } from "../../types";

export const tableCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

export interface FolderHierarchy {
  motherPath: string;
  motherName: string;
  subPath: string;
  subName: string;
}

export interface SubfolderGroup {
  subPath: string;
  subName: string;
  tracks: AudioMetadata[];
}

export interface MotherGroup {
  motherPath: string;
  motherName: string;
  directTracks: AudioMetadata[];
  subfolders: Map<string, SubfolderGroup>;
  allTracks: AudioMetadata[];
}

export type VirtualTableItem =
  | {
      type: "mother_header";
      id: string;
      motherPath: string;
      displayName: string;
      subfolderCount: number;
      audioCount: number;
      imageCount: number;
      lyricsCount: number;
      /** Promedio de estrellas de todas las pistas valoradas de la carpeta (incluye subcarpetas). */
      averageRating?: number | null;
      /** Cantidad de pistas con valoración usadas en el promedio. */
      ratedCount?: number;
      isCollapsed: boolean;
      allTrackPaths: string[];
    }
  | {
      type: "sub_header";
      id: string;
      motherPath: string;
      subPath: string;
      displayName: string;
      audioCount: number;
      imageCount: number;
      lyricsCount: number;
      /** Promedio de estrellas de las pistas valoradas del álbum. */
      averageRating?: number | null;
      /** Cantidad de pistas con valoración usadas en el promedio. */
      ratedCount?: number;
      isCollapsed: boolean;
      trackPaths: string[];
    }
  | {
      type: "track";
      id: string;
      track: AudioMetadata;
      index: number;
      isIndented: boolean;
    };

/** Altura estable de cada tipo de fila virtual (usada por el virtualizador y el ancla de scroll). */
export function getVirtualRowHeight(item: VirtualTableItem | undefined): number {
  if (!item) return 36;
  if (item.type === "mother_header") return 38;
  if (item.type === "sub_header") return 32;
  return 36;
}

export function extractFolderHierarchy(trackPath: string, rootPath: string): FolderHierarchy {
  const normTrack = (trackPath || "").replace(/\\/g, "/");
  const normRoot = (rootPath || "").replace(/\\/g, "/").replace(/\/+$/, "");

  const lastSlash = normTrack.lastIndexOf("/");
  const dirPath = lastSlash > -1 ? normTrack.substring(0, lastSlash) : normTrack;

  if (normRoot && dirPath.toLowerCase().startsWith(normRoot.toLowerCase())) {
    const rel = dirPath.substring(normRoot.length).replace(/^\/+/, "");
    const parts = rel.split("/").filter(Boolean);

    if (parts.length === 0) {
      const rootName = normRoot.split("/").filter(Boolean).pop() || "Biblioteca";
      return {
        motherPath: normRoot,
        motherName: rootName,
        subPath: "",
        subName: "",
      };
    } else if (parts.length === 1) {
      return {
        motherPath: `${normRoot}/${parts[0]}`,
        motherName: parts[0],
        subPath: "",
        subName: "",
      };
    } else {
      const subRel = parts.slice(1).join("\\");
      return {
        motherPath: `${normRoot}/${parts[0]}`,
        motherName: parts[0],
        subPath: dirPath,
        subName: subRel,
      };
    }
  }

  // Fallback when outside root or root not set
  const parts = dirPath.split("/").filter(Boolean);
  if (parts.length >= 2) {
    return {
      motherPath: parts.slice(0, parts.length - 1).join("/"),
      motherName: parts[parts.length - 2],
      subPath: dirPath,
      subName: parts[parts.length - 1],
    };
  }

  return {
    motherPath: dirPath,
    motherName: parts[parts.length - 1] || "Música",
    subPath: "",
    subName: "",
  };
}
