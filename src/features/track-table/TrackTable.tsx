import React, { useState, useRef, useMemo } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Disc,
  Image as ImageIcon,
  Music,
  Loader2,
  ChevronsDownUp,
  ChevronsUpDown,
} from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { useTaskQueueStore } from "../../stores/useTaskQueueStore";
import { columns } from "./TableColumns";
import { useTableHotkeys } from "./useTableHotkeys";
import { AudioMetadata } from "../../types";

const GRID_COLS_CLASS =
  "grid grid-cols-[38px_1.5fr_1.2fr_1.3fr_1.2fr_90px_1.1fr_55px_55px_105px_105px_65px_60px_65px_1.2fr] min-w-[1400px] items-center";

function extractFolderHierarchy(
  trackPath: string,
  rootPath: string
): {
  motherPath: string;
  motherName: string;
  subPath: string;
  subName: string;
} {
  const normTrack = trackPath.replace(/\\/g, "/");
  const normRoot = rootPath.replace(/\\/g, "/").replace(/\/+$/, "");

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

interface SubfolderGroup {
  subPath: string;
  subName: string;
  tracks: AudioMetadata[];
}

interface MotherGroup {
  motherPath: string;
  motherName: string;
  directTracks: AudioMetadata[];
  subfolders: Map<string, SubfolderGroup>;
  allTracks: AudioMetadata[];
}

type VirtualTableItem =
  | {
      type: "mother_header";
      id: string;
      motherPath: string;
      displayName: string;
      subfolderCount: number;
      audioCount: number;
      imageCount: number;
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

export const TrackTable: React.FC = () => {
  const parentRef = useRef<HTMLDivElement>(null);
  const {
    currentPath,
    tracks,
    folderStats,
    selectedPaths,
    toggleSelect,
    selectAll,
    formatFilter,
    mediaFilter,
    searchQuery,
    isLoading,
    loadingProgress,
  } = useLibraryStore();
  const { analyzingPaths } = useTaskQueueStore();

  const [sortConfig, setSortConfig] = useState<{
    column: keyof AudioMetadata | "index" | null;
    direction: "asc" | "desc";
  }>({ column: null, direction: "asc" });

  const [collapsedMothers, setCollapsedMothers] = useState<Set<string>>(new Set());
  const [collapsedSubfolders, setCollapsedSubfolders] = useState<Set<string>>(new Set());

  useTableHotkeys();

  // 1. Filter tracks
  const filteredTracks = useMemo(() => {
    return tracks.filter((t) => {
      const matchFormat =
        formatFilter === "TODOS" || t.format.toUpperCase() === formatFilter.toUpperCase();
      if (!matchFormat) return false;

      if (mediaFilter === "with_images" && !t.has_cover) return false;
      if (mediaFilter === "no_cover" && t.has_cover) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (t.title && t.title.toLowerCase().includes(q)) ||
        (t.artist && t.artist.toLowerCase().includes(q)) ||
        (t.album && t.album.toLowerCase().includes(q)) ||
        (t.album_artist && t.album_artist.toLowerCase().includes(q)) ||
        (t.filename && t.filename.toLowerCase().includes(q)) ||
        (t.initial_key && t.initial_key.toLowerCase().includes(q)) ||
        (t.genre && t.genre.toLowerCase().includes(q)) ||
        (t.catalog_number && t.catalog_number.toLowerCase().includes(q)) ||
        (t.publisher && t.publisher.toLowerCase().includes(q)) ||
        (t.comment && t.comment.toLowerCase().includes(q)) ||
        (t.bpm && t.bpm.toString().includes(q))
      );
    });
  }, [tracks, formatFilter, mediaFilter, searchQuery]);

  // 2. Sort tracks according to column selection or default
  const sortedTracks = useMemo(() => {
    if (!sortConfig.column) return filteredTracks;
    const { column, direction } = sortConfig;
    const multiplier = direction === "asc" ? 1 : -1;

    return [...filteredTracks].sort((a, b) => {
      if (column === "index") {
        const aNum = a.track_number ?? 0;
        const bNum = b.track_number ?? 0;
        return (aNum - bNum) * multiplier;
      }

      const valA = a[column];
      const valB = b[column];

      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;

      if (typeof valA === "number" && typeof valB === "number") {
        return (valA - valB) * multiplier;
      }

      return (
        String(valA).localeCompare(String(valB), undefined, {
          numeric: true,
          sensitivity: "base",
        }) * multiplier
      );
    });
  }, [filteredTracks, sortConfig]);

  // 3. Hierarchical Grouping: Mother Folders (Alphabetically) -> Subfolders (Alphabetically)
  const hierarchicalGroups = useMemo(() => {
    const mothersMap: Map<string, MotherGroup> = new Map();

    for (const track of sortedTracks) {
      const { motherPath, motherName, subPath, subName } = extractFolderHierarchy(
        track.path,
        currentPath
      );

      if (!mothersMap.has(motherPath)) {
        mothersMap.set(motherPath, {
          motherPath,
          motherName,
          directTracks: [],
          subfolders: new Map(),
          allTracks: [],
        });
      }

      const group = mothersMap.get(motherPath)!;
      group.allTracks.push(track);

      if (subPath) {
        if (!group.subfolders.has(subPath)) {
          group.subfolders.set(subPath, {
            subPath,
            subName,
            tracks: [],
          });
        }
        group.subfolders.get(subPath)!.tracks.push(track);
      } else {
        group.directTracks.push(track);
      }
    }

    // Sort Mother Folders ALPHABETICALLY (A-Z)
    const sortedMothers = Array.from(mothersMap.values()).sort((a, b) =>
      a.motherName.localeCompare(b.motherName, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );

    return sortedMothers;
  }, [sortedTracks, currentPath]);

  // 4. Flatten into Virtual Items with Hierarchical Nesting
  const virtualItems: VirtualTableItem[] = useMemo(() => {
    const items: VirtualTableItem[] = [];

    for (const mother of hierarchicalGroups) {
      const isMotherCollapsed = collapsedMothers.has(mother.motherPath);
      const subfolderList = Array.from(mother.subfolders.values()).sort((a, b) =>
        a.subName.localeCompare(b.subName, undefined, {
          numeric: true,
          sensitivity: "base",
        })
      );

      const subfolderCount = subfolderList.length;
      const audioCount = mother.allTracks.length;

      // Count images across mother and its subfolders
      let imageCount = 0;
      const motherStat = folderStats[mother.motherPath];
      if (motherStat) imageCount += motherStat.image_count;
      for (const sub of subfolderList) {
        const subStat = folderStats[sub.subPath];
        if (subStat) imageCount += subStat.image_count;
      }
      if (imageCount === 0) {
        imageCount = mother.allTracks.filter((t) => t.has_cover).length;
      }

      // Add Mother Header
      items.push({
        type: "mother_header",
        id: `mother-${mother.motherPath}`,
        motherPath: mother.motherPath,
        displayName: `${mother.motherName}\\`,
        subfolderCount,
        audioCount,
        imageCount,
        isCollapsed: isMotherCollapsed,
        allTrackPaths: mother.allTracks.map((t) => t.path),
      });

      // If Mother is NOT collapsed, render its direct tracks and nested subfolders
      if (!isMotherCollapsed) {
        // Direct tracks in mother folder
        mother.directTracks.forEach((track, idx) => {
          items.push({
            type: "track",
            id: track.path,
            track,
            index: idx,
            isIndented: false,
          });
        });

        // Nested Subfolders (Albums / Singles)
        for (const sub of subfolderList) {
          const isSubCollapsed = collapsedSubfolders.has(sub.subPath);
          const subStat = folderStats[sub.subPath];
          const subAudioCount = sub.tracks.length;
          const subImageCount =
            subStat?.image_count ?? sub.tracks.filter((t) => t.has_cover).length;

          items.push({
            type: "sub_header",
            id: `sub-${sub.subPath}`,
            motherPath: mother.motherPath,
            subPath: sub.subPath,
            displayName: `${sub.subName}\\`,
            audioCount: subAudioCount,
            imageCount: subImageCount,
            isCollapsed: isSubCollapsed,
            trackPaths: sub.tracks.map((t) => t.path),
          });

          if (!isSubCollapsed) {
            sub.tracks.forEach((track, idx) => {
              items.push({
                type: "track",
                id: track.path,
                track,
                index: idx,
                isIndented: true,
              });
            });
          }
        }
      }
    }

    return items;
  }, [hierarchicalGroups, collapsedMothers, collapsedSubfolders, folderStats]);

  const toggleMother = (motherPath: string) => {
    setCollapsedMothers((prev) => {
      const next = new Set(prev);
      if (next.has(motherPath)) next.delete(motherPath);
      else next.add(motherPath);
      return next;
    });
  };

  const toggleSubfolder = (subPath: string) => {
    setCollapsedSubfolders((prev) => {
      const next = new Set(prev);
      if (next.has(subPath)) next.delete(subPath);
      else next.add(subPath);
      return next;
    });
  };

  const collapseAll = () => {
    const allMothers = new Set<string>();
    for (const m of hierarchicalGroups) {
      allMothers.add(m.motherPath);
    }
    setCollapsedMothers(allMothers);
  };

  const expandAll = () => {
    setCollapsedMothers(new Set());
    setCollapsedSubfolders(new Set());
  };

  const handleSort = (key: keyof AudioMetadata | "selection" | "index" | "actions") => {
    if (key === "selection" || key === "actions") return;
    setSortConfig((prev) => {
      if (prev.column === key) {
        if (prev.direction === "asc") return { column: key, direction: "desc" };
        return { column: null, direction: "asc" };
      }
      return { column: key as keyof AudioMetadata | "index", direction: "asc" };
    });
  };

  const virtualizer = useVirtualizer({
    count: virtualItems.length,
    getScrollElement: () => parentRef.current,
    estimateSize: (index) => {
      const item = virtualItems[index];
      if (!item) return 36;
      if (item.type === "mother_header") return 38;
      if (item.type === "sub_header") return 32;
      return 36;
    },
    overscan: 25,
  });

  const allSelected = sortedTracks.length > 0 && selectedPaths.size === sortedTracks.length;
  const someSelected = selectedPaths.size > 0 && !allSelected;

  const loadPercent =
    loadingProgress && loadingProgress.total > 0
      ? Math.round((loadingProgress.current / loadingProgress.total) * 100)
      : 0;

  return (
    <div className="flex-1 flex flex-col h-full bg-studio-bg overflow-hidden select-none relative">
      {/* Live Loading Banner */}
      {isLoading && loadingProgress && (
        <div className="bg-emerald-950/40 border-b border-emerald-500/30 px-3 py-1.5 flex items-center justify-between text-xs font-mono text-emerald-400 z-20">
          <div className="flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>
              Cargando pistas: <span className="text-white font-bold">{loadingProgress.current}</span> de{" "}
              <span className="text-white font-bold">{loadingProgress.total}</span> ({loadPercent}%)
            </span>
          </div>
          <div className="w-36 h-1.5 bg-studio-bg rounded-full overflow-hidden border border-emerald-500/20">
            <div
              className="h-full bg-emerald-400 transition-all duration-150"
              style={{ width: `${loadPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Scrollable Container for Table */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden flex flex-col">
        {/* Table Header Controls / Columns */}
        <div
          className={`${GRID_COLS_CLASS} bg-studio-card border-b border-studio-border text-xs text-studio-textMuted font-mono px-2 py-2 sticky top-0 z-10 shadow-sm`}
        >
          <div className="flex items-center justify-center gap-1">
            <input
              type="checkbox"
              checked={allSelected}
              ref={(input) => {
                if (input) input.indeterminate = someSelected;
              }}
              onChange={(e) => selectAll(e.target.checked)}
              className="w-3.5 h-3.5 rounded bg-studio-bg border-studio-border accent-emerald-500 cursor-pointer"
              title="Seleccionar todo"
            />
            <button
              type="button"
              onClick={collapsedMothers.size > 0 ? expandAll : collapseAll}
              className="p-0.5 hover:text-teal-300 text-slate-400 transition-colors"
              title={
                collapsedMothers.size > 0
                  ? "Expandir todas las carpetas"
                  : "Minimizar todas las carpetas"
              }
            >
              {collapsedMothers.size > 0 ? (
                <ChevronsUpDown className="w-3 h-3 text-teal-400" />
              ) : (
                <ChevronsDownUp className="w-3 h-3 text-slate-400" />
              )}
            </button>
          </div>

          {columns.map((col) => {
            const isSorted = sortConfig.column === col.key;
            return (
              <div
                key={String(col.key)}
                onClick={() => handleSort(col.key)}
                className={`font-sans font-semibold text-slate-300 truncate cursor-pointer hover:text-white transition-colors flex items-center gap-1 select-none ${
                  col.headerAlign === "center" ? "justify-center text-center" : ""
                }`}
                title={`Ordenar por ${col.label}`}
              >
                <span className="truncate">{col.label}</span>
                {isSorted && (
                  <span className="text-[10px] text-emerald-400 font-mono">
                    {sortConfig.direction === "asc" ? "▲" : "▼"}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Body Grid with Virtualization */}
        <div ref={parentRef} className="flex-1 overflow-y-auto overflow-x-hidden relative">
          {virtualItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-studio-textMuted text-xs gap-2 py-12">
              {isLoading ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                  <p className="font-semibold text-slate-300">Escaneando archivos de audio...</p>
                  {loadingProgress && (
                    <p className="text-[11px] font-mono text-emerald-400">
                      Cargadas {loadingProgress.current} de {loadingProgress.total}
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <p className="font-semibold text-slate-400">No hay pistas en la lista actual.</p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Haz clic en "Examinar Carpeta..." en el menú superior para cargar tu música.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div
              style={{
                height: `${virtualizer.getTotalSize()}px`,
                width: "100%",
                position: "relative",
              }}
            >
              {virtualizer.getVirtualItems().map((virtualRow) => {
                const item = virtualItems[virtualRow.index];

                // 1. Render Mother Folder Header (Nivel 1: Grupo / Artista Madre)
                if (item.type === "mother_header") {
                  const allMotherTracksSelected =
                    item.allTrackPaths.length > 0 &&
                    item.allTrackPaths.every((p) => selectedPaths.has(p));
                  const someMotherTracksSelected =
                    !allMotherTracksSelected &&
                    item.allTrackPaths.some((p) => selectedPaths.has(p));

                  return (
                    <div
                      key={item.id}
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: `${virtualRow.size}px`,
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                      onClick={() => toggleMother(item.motherPath)}
                      className="min-w-[1400px] flex items-center justify-between px-3 text-xs bg-[#0b272f] hover:bg-[#0f343e] text-teal-100 border-y border-teal-500/40 cursor-pointer transition-colors shadow-sm"
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        {/* Checkbox for selecting entire mother folder */}
                        <div onClick={(e) => e.stopPropagation()} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={allMotherTracksSelected}
                            ref={(input) => {
                              if (input) input.indeterminate = someMotherTracksSelected;
                            }}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              const next = new Set(selectedPaths);
                              for (const p of item.allTrackPaths) {
                                if (checked) next.add(p);
                                else next.delete(p);
                              }
                              useLibraryStore.setState({ selectedPaths: next });
                            }}
                            className="w-3.5 h-3.5 rounded bg-studio-bg border-studio-border accent-emerald-400 cursor-pointer"
                          />
                        </div>

                        {/* Expand/Collapse Chevron */}
                        <button
                          type="button"
                          className="p-0.5 text-teal-300 hover:text-white transition-colors"
                          title={item.isCollapsed ? "Expandir grupo" : "Minimizar grupo"}
                        >
                          {item.isCollapsed ? (
                            <ChevronRight className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-emerald-400" />
                          )}
                        </button>

                        {/* Mother Folder Icon */}
                        {item.isCollapsed ? (
                          <Folder className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                        ) : (
                          <FolderOpen className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                        )}

                        {/* Mother Folder Name */}
                        <span className="font-bold text-white font-mono truncate text-[13px] tracking-wide">
                          {item.displayName}
                        </span>

                        <span className="text-teal-400/50 font-mono">•</span>

                        {/* Content Counts (Carpetas contenidas, audios, fotos) */}
                        <div className="flex items-center gap-2 text-[11px] font-mono text-teal-200/90">
                          {item.subfolderCount > 0 && (
                            <span className="bg-teal-950/80 border border-teal-500/40 px-2 py-0.5 rounded text-teal-300 flex items-center gap-1 font-semibold">
                              <Folder className="w-3 h-3 text-teal-300" />
                              {item.subfolderCount}{" "}
                              {item.subfolderCount === 1 ? "carpeta" : "carpetas"}
                            </span>
                          )}

                          <span className="bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded text-emerald-300 flex items-center gap-1 font-bold">
                            <Music className="w-3 h-3 text-emerald-400" />
                            {item.audioCount}{" "}
                            {item.audioCount === 1 ? "audio" : "audios"}
                          </span>

                          {item.imageCount > 0 && (
                            <span className="bg-sky-950/80 border border-sky-500/40 px-2 py-0.5 rounded text-sky-300 flex items-center gap-1">
                              <ImageIcon className="w-3 h-3 text-sky-400" />
                              {item.imageCount}{" "}
                              {item.imageCount === 1 ? "imagen" : "imágenes"}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-[11px] text-teal-300/70 font-mono pr-2">
                        {item.isCollapsed
                          ? "(clic para expandir grupo)"
                          : `(${item.audioCount} temas en total)`}
                      </div>
                    </div>
                  );
                }

                // 2. Render Subfolder / Album Header (Nivel 2: Álbumes / Singles contenidos)
                if (item.type === "sub_header") {
                  const allSubTracksSelected =
                    item.trackPaths.length > 0 &&
                    item.trackPaths.every((p) => selectedPaths.has(p));
                  const someSubTracksSelected =
                    !allSubTracksSelected &&
                    item.trackPaths.some((p) => selectedPaths.has(p));

                  return (
                    <div
                      key={item.id}
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: `${virtualRow.size}px`,
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                      onClick={() => toggleSubfolder(item.subPath)}
                      className="min-w-[1400px] flex items-center justify-between pl-8 pr-3 text-xs bg-[#11313a] hover:bg-[#153e49] text-teal-100 border-y border-[#184854] cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        {/* Checkbox for selecting this album's tracks */}
                        <div onClick={(e) => e.stopPropagation()} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={allSubTracksSelected}
                            ref={(input) => {
                              if (input) input.indeterminate = someSubTracksSelected;
                            }}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              const next = new Set(selectedPaths);
                              for (const p of item.trackPaths) {
                                if (checked) next.add(p);
                                else next.delete(p);
                              }
                              useLibraryStore.setState({ selectedPaths: next });
                            }}
                            className="w-3.5 h-3.5 rounded bg-studio-bg border-studio-border accent-teal-400 cursor-pointer"
                          />
                        </div>

                        {/* Expand/Collapse Chevron */}
                        <button
                          type="button"
                          className="p-0.5 text-teal-300 hover:text-white transition-colors"
                          title={item.isCollapsed ? "Expandir álbum" : "Minimizar álbum"}
                        >
                          {item.isCollapsed ? (
                            <ChevronRight className="w-3.5 h-3.5 text-sky-400" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-sky-400" />
                          )}
                        </button>

                        {/* Album Disc Icon */}
                        <Disc className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />

                        {/* Subfolder Name */}
                        <span className="font-semibold text-slate-100 font-mono truncate text-[12px]">
                          {item.displayName}
                        </span>

                        <span className="text-teal-400/50 font-mono">•</span>

                        {/* Counts for this album */}
                        <div className="flex items-center gap-2 text-[11px] font-mono text-teal-200/90">
                          <span className="bg-teal-950/60 border border-teal-500/30 px-1.5 py-0.5 rounded text-teal-300 flex items-center gap-1">
                            <Music className="w-3 h-3 text-teal-300" />
                            {item.audioCount}{" "}
                            {item.audioCount === 1 ? "audio" : "audios"}
                          </span>

                          {item.imageCount > 0 && (
                            <span className="bg-sky-950/60 border border-sky-500/30 px-1.5 py-0.5 rounded text-sky-300 flex items-center gap-1">
                              <ImageIcon className="w-3 h-3 text-sky-300" />
                              {item.imageCount}{" "}
                              {item.imageCount === 1 ? "imagen" : "imágenes"}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-[11px] text-teal-300/60 font-mono pr-2">
                        {item.isCollapsed ? "(minimizado)" : `(${item.audioCount} temas)`}
                      </div>
                    </div>
                  );
                }

                // 3. Render Track Row
                const track = item.track;
                const isSelected = selectedPaths.has(track.path);
                const isAnalyzing = analyzingPaths.has(track.path);

                return (
                  <div
                    key={track.path}
                    onClick={(e) => toggleSelect(track.path, e.shiftKey, e.ctrlKey || e.metaKey)}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                    className={`${GRID_COLS_CLASS} px-2 text-xs border-b border-studio-border/30 cursor-pointer transition-colors ${
                      item.isIndented ? "pl-6" : ""
                    } ${
                      isSelected
                        ? "bg-emerald-950/40 text-emerald-200 border-emerald-500/30"
                        : item.index % 2 === 0
                        ? "bg-studio-bg hover:bg-studio-card/80"
                        : "bg-studio-card/30 hover:bg-studio-card/80"
                    }`}
                  >
                    <div
                      className="flex items-center justify-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(track.path, false, true)}
                        className="w-3.5 h-3.5 rounded bg-studio-bg border-studio-border accent-emerald-500 cursor-pointer"
                      />
                    </div>
                    {columns.map((col) => (
                      <div key={String(col.key)} className="overflow-hidden">
                        {col.renderCell(track, item.index, isAnalyzing)}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
