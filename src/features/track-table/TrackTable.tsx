import React, { useState, useRef, useMemo, useEffect } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { invoke } from "@tauri-apps/api/core";
import {
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Folder,
  FolderOpen,
  Disc,
  Music,
  ScrollText,
  ImageIcon,
  Loader2,
  ChevronsDownUp,
  ChevronsUpDown,
} from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { useTaskQueueStore } from "../../stores/useTaskQueueStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import {
  columns,
  DEFAULT_COLUMN_KEYS,
  DEFAULT_COLUMN_WIDTHS,
} from "./TableColumns";
import { ColumnHeaderMenu } from "./ColumnHeaderMenu";
import { FolderQuickScrubber } from "./FolderQuickScrubber";
import { useTableHotkeys } from "./useTableHotkeys";
import { useScrollingClass } from "../../lib/useScrollingClass";
import { AudioMetadata } from "../../types";

const tableCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

function extractFolderHierarchy(
  trackPath: string,
  rootPath: string
): {
  motherPath: string;
  motherName: string;
  subPath: string;
  subName: string;
} {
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
      lyricsCount: number;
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
  useScrollingClass(parentRef);
  const headerContainerRef = useRef<HTMLDivElement>(null);

  const {
    currentPath,
    tracks,
    folderStats,
    selectedPaths,
    selectionAnchorPath,
    toggleSelect,
    selectAll,
    renameTrack,
    formatFilter,
    searchQuery,
    isLoading,
    loadingProgress,
  } = useLibraryStore();
  const { analyzingPaths } = useTaskQueueStore();
  const activePlayingTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const [sortConfig, setSortConfig] = useState<{
    column: keyof AudioMetadata | "index" | null;
    direction: "asc" | "desc";
  }>({ column: null, direction: "asc" });

  const [collapsedMothers, setCollapsedMothers] = useState<Set<string>>(new Set());
  const [collapsedSubfolders, setCollapsedSubfolders] = useState<Set<string>>(new Set());

  // --- Dynamic Column Management (Order, Widths, Visibility) ---
  const columnMap = useMemo(() => new Map(columns.map((c) => [String(c.key), c])), []);

  const [columnOrder, setColumnOrder] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("kumbia_tag_column_order_v4");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const set = new Set(parsed);
          const missing = DEFAULT_COLUMN_KEYS.filter((k) => !set.has(k));
          return [...parsed, ...missing];
        }
      }
    } catch {}
    return DEFAULT_COLUMN_KEYS;
  });

  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem("kumbia_tag_column_widths");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          return { ...DEFAULT_COLUMN_WIDTHS, ...parsed };
        }
      }
    } catch {}
    return DEFAULT_COLUMN_WIDTHS;
  });

  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem("kumbia_tag_visible_columns");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return new Set(parsed);
        }
      }
    } catch {}
    return new Set(DEFAULT_COLUMN_KEYS);
  });

  // Drag & drop column reordering state
  const [draggingColKey, setDraggingColKey] = useState<string | null>(null);
  const [dragOverColKey, setDragOverColKey] = useState<string | null>(null);
  const dragSourceKeyRef = useRef<string | null>(null);
  const isDraggingRef = useRef<boolean>(false);

  // Column resizing state
  const [resizingColKey, setResizingColKey] = useState<string | null>(null);

  // Right-click context menu state
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null);

  // --- Inline Filename Renaming State (Doble clic espaciado) ---
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState<string>("");
  const [renameError, setRenameError] = useState<string | null>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const lastFilenameClickRef = useRef<{ path: string; time: number }>({ path: "", time: 0 });

  useTableHotkeys();

  // Focus & select basename when entering rename mode
  useEffect(() => {
    if (renamingPath && renameInputRef.current) {
      renameInputRef.current.focus();
      const val = renameInputRef.current.value;
      const lastDot = val.lastIndexOf(".");
      if (lastDot > 0) {
        renameInputRef.current.setSelectionRange(0, lastDot);
      } else {
        renameInputRef.current.select();
      }
    }
  }, [renamingPath]);

  const handleFilenameClick = (
    track: AudioMetadata,
    e: React.MouseEvent,
    orderedPaths?: string[]
  ) => {
    e.stopPropagation();
    const isCurrentlySelected = selectedPaths.has(track.path);
    const now = Date.now();
    const last = lastFilenameClickRef.current;

    // Slow double click: track is already selected, clicked the same track between 350ms and 2000ms
    if (
      isCurrentlySelected &&
      last.path === track.path &&
      now - last.time >= 350 &&
      now - last.time <= 2000
    ) {
      setRenamingPath(track.path);
      setRenameValue(track.filename);
      setRenameError(null);
      lastFilenameClickRef.current = { path: "", time: 0 };
    } else {
      toggleSelect(track.path, e.shiftKey, e.ctrlKey || e.metaKey, orderedPaths);
      lastFilenameClickRef.current = { path: track.path, time: now };
    }
  };

  const commitRename = async (oldPath: string, targetName: string) => {
    const trimmed = targetName.trim();
    if (!trimmed) {
      setRenamingPath(null);
      setRenameError(null);
      return;
    }

    const currentTrack = tracks.find((t) => t.path === oldPath);
    if (currentTrack && currentTrack.filename === trimmed) {
      setRenamingPath(null);
      setRenameError(null);
      return;
    }

    try {
      const res = await invoke<{ new_path: string; new_filename: string }>(
        "rename_single_file",
        {
          oldPath,
          newName: trimmed,
        }
      );
      renameTrack(oldPath, res.new_path, res.new_filename);
      setRenamingPath(null);
      setRenameError(null);
    } catch (err: any) {
      console.error("Error al renombrar archivo:", err);
      const errMsg = typeof err === "string" ? err : err?.message || "Error al renombrar archivo";
      setRenameError(errMsg);
      renameInputRef.current?.focus();
    }
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, oldPath: string) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitRename(oldPath, renameValue);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setRenamingPath(null);
      setRenameError(null);
    }
  };

  const handleRenameBlur = (oldPath: string) => {
    commitRename(oldPath, renameValue);
  };

  // Active ordered columns that are visible
  const activeColumns = useMemo(() => {
    return columnOrder
      .filter((k) => visibleColumns.has(k) && columnMap.has(k))
      .map((k) => columnMap.get(k)!);
  }, [columnOrder, visibleColumns, columnMap]);

  // Dynamic Grid Template Columns CSS
  const gridTemplateColumns = useMemo(() => {
    const colsCss = activeColumns
      .map((c) => `${columnWidths[String(c.key)] || c.defaultWidth}px`)
      .join(" ");
    return `38px ${colsCss}`;
  }, [activeColumns, columnWidths]);

  // Total min-width for table header and rows
  const totalTableWidth = useMemo(() => {
    const colsTotal = activeColumns.reduce(
      (sum, c) => sum + (columnWidths[String(c.key)] || c.defaultWidth),
      0
    );
    return Math.max(800, 38 + colsTotal);
  }, [activeColumns, columnWidths]);

  // Resizing mouse handlers
  const startResizing = (colKey: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setResizingColKey(colKey);

    const startX = e.clientX;
    const colDef = columnMap.get(colKey);
    const minW = colDef?.minWidth || 45;
    const startWidth = columnWidths[colKey] || colDef?.defaultWidth || 100;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientX - startX;
      const newWidth = Math.max(minW, startWidth + delta);
      setColumnWidths((prev) => {
        const next = { ...prev, [colKey]: newWidth };
        try {
          localStorage.setItem("kumbia_tag_column_widths", JSON.stringify(next));
        } catch {}
        return next;
      });
    };

    const onMouseUp = () => {
      setResizingColKey(null);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  // Auto-fit column width to content (Excel-style double click on divider)
  const autoFitColumn = (colKey: string) => {
    const colDef = columnMap.get(colKey);
    if (!colDef) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    // Measure header label width first
    let maxW = colDef.label.length * 9 + 45;
    if (ctx) {
      ctx.font = "bold 12px system-ui, sans-serif";
      maxW = ctx.measureText(colDef.label).width + 45;
    }

    // Measure values across sample of tracks
    const sample = sortedTracks.slice(0, 200);
    for (const t of sample) {
      let text = "";
      let extraWidth = 20;

      if (colKey === "filename") {
        text = t.filename || "";
        extraWidth += 26; // cover icon + gap
      } else if (colKey === "artist") {
        text = t.artist || "";
      } else if (colKey === "title") {
        text = t.title || "";
      } else if (colKey === "album") {
        text = t.album || "";
      } else if (colKey === "album_artist") {
        text = t.album_artist || "";
      } else if (colKey === "genre") {
        text = t.genre || "";
      } else if (colKey === "composer") {
        text = t.composer || "";
      } else if (colKey === "catalog_number") {
        text = t.catalog_number || "";
      } else if (colKey === "publisher") {
        text = t.publisher || "";
      } else if (colKey === "comment") {
        text = t.comment || "";
      } else if (colKey === "track_number") {
        text = t.total_tracks ? `${t.track_number}/${t.total_tracks}` : `${t.track_number || ""}`;
      } else if (colKey === "year") {
        text = t.year ? `${t.year}` : "";
      } else if (colKey === "bpm") {
        text = t.bpm ? `${t.bpm.toFixed(1)}` : "";
      } else if (colKey === "initial_key") {
        text = t.initial_key || "";
      } else if (colKey === "format") {
        text = t.format || "";
      }

      if (text) {
        let textWidth = text.length * 8;
        if (ctx) {
          ctx.font =
            colKey === "filename" || colKey === "catalog_number" || colKey === "track_number"
              ? "11px monospace"
              : "11px system-ui, sans-serif";
          textWidth = ctx.measureText(text).width;
        }
        const totalW = textWidth + extraWidth;
        if (totalW > maxW) {
          maxW = totalW;
        }
      }
    }

    const newWidth = Math.min(650, Math.max(colDef.minWidth || 50, Math.ceil(maxW)));
    setColumnWidths((prev) => {
      const next = { ...prev, [colKey]: newWidth };
      try {
        localStorage.setItem("kumbia_tag_column_widths", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Drag and drop handlers with strict HTML5 standard compliance & WebView2 fallback
  const handleDragStart = (e: React.DragEvent, colKey: string) => {
    if (resizingColKey) {
      e.preventDefault();
      return;
    }
    dragSourceKeyRef.current = colKey;
    isDraggingRef.current = true;
    setDraggingColKey(colKey);
    try {
      e.dataTransfer.setData("text/plain", colKey);
      e.dataTransfer.setData("application/x-col-key", colKey);
    } catch {}
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnter = (e: React.DragEvent, colKey: string) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    if (dragOverColKey !== colKey) {
      setDragOverColKey(colKey);
    }
  };

  const handleDragOver = (e: React.DragEvent, colKey: string) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    if (dragOverColKey !== colKey) {
      setDragOverColKey(colKey);
    }
  };

  const handleDragLeave = (e: React.DragEvent, _colKey: string) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent, targetColKey: string) => {
    e.preventDefault();
    e.stopPropagation();
    const sourceKey =
      dragSourceKeyRef.current ||
      draggingColKey ||
      e.dataTransfer.getData("application/x-col-key") ||
      e.dataTransfer.getData("text/plain");

    setDragOverColKey(null);
    setDraggingColKey(null);
    dragSourceKeyRef.current = null;
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 120);

    if (!sourceKey || sourceKey === targetColKey) return;

    setColumnOrder((prev) => {
      const next = [...prev];
      const sourceIdx = next.indexOf(sourceKey);
      const targetIdx = next.indexOf(targetColKey);
      if (sourceIdx === -1 || targetIdx === -1) return prev;
      next.splice(sourceIdx, 1);
      next.splice(targetIdx, 0, sourceKey);
      try {
        localStorage.setItem("kumbia_tag_column_order_v4", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleMoveColumn = (key: string, direction: "up" | "down") => {
    setColumnOrder((prev) => {
      const next = [...prev];
      const idx = next.indexOf(key);
      if (idx === -1) return prev;
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      next.splice(idx, 1);
      next.splice(targetIdx, 0, key);
      try {
        localStorage.setItem("kumbia_tag_column_order_v4", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Visibility context menu handlers
  const handleHeaderContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenuPos({ x: e.clientX, y: e.clientY });
  };

  const handleToggleColumn = (colKey: string) => {
    setVisibleColumns((prev) => {
      const next = new Set(prev);
      if (next.has(colKey)) {
        if (next.size > 1) {
          next.delete(colKey);
        }
      } else {
        next.add(colKey);
      }
      try {
        localStorage.setItem("kumbia_tag_visible_columns", JSON.stringify(Array.from(next)));
      } catch {}
      return next;
    });
  };

  const handleShowAll = () => {
    const allKeys = new Set(DEFAULT_COLUMN_KEYS);
    setVisibleColumns(allKeys);
    try {
      localStorage.setItem("kumbia_tag_visible_columns", JSON.stringify(Array.from(allKeys)));
    } catch {}
  };

  const handleResetDefaults = () => {
    setColumnOrder(DEFAULT_COLUMN_KEYS);
    setColumnWidths(DEFAULT_COLUMN_WIDTHS);
    setVisibleColumns(new Set(DEFAULT_COLUMN_KEYS));
    try {
      localStorage.removeItem("kumbia_tag_column_order_v4");
      localStorage.removeItem("kumbia_tag_column_widths");
      localStorage.removeItem("kumbia_tag_visible_columns");
    } catch {}
    setContextMenuPos(null);
  };

  // 1. Filter tracks
  const filteredTracks = useMemo(() => {
    return tracks.filter((t) => {
      const matchFormat =
        formatFilter.length === 0 ||
        formatFilter.includes("TODOS") ||
        formatFilter.some((f) => f.toUpperCase() === t.format?.toUpperCase());
      if (!matchFormat) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (t.title && t.title.toLowerCase().includes(q)) ||
        (t.artist && t.artist.toLowerCase().includes(q)) ||
        (t.album && t.album.toLowerCase().includes(q)) ||
        (t.album_artist && t.album_artist.toLowerCase().includes(q)) ||
        (t.conductor && t.conductor.toLowerCase().includes(q)) ||
        (t.composer && t.composer.toLowerCase().includes(q)) ||
        (t.publisher && t.publisher.toLowerCase().includes(q)) ||
        (t.catalog_number && t.catalog_number.toLowerCase().includes(q)) ||
        (t.genre && t.genre.toLowerCase().includes(q)) ||
        (t.year && t.year.toString().includes(q)) ||
        (t.comment && t.comment.toLowerCase().includes(q)) ||
        (t.bpm && t.bpm.toString().includes(q)) ||
        (t.initial_key && t.initial_key.toLowerCase().includes(q)) ||
        (t.lyrics && t.lyrics.toLowerCase().includes(q)) ||
        (t.filename && t.filename.toLowerCase().includes(q))
      );
    });
  }, [tracks, formatFilter, searchQuery]);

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

      let valA: any = a[column];
      let valB: any = b[column];

      if (column === 'real_composer') {
        valA = a.real_composer || a.composer || '';
        valB = b.real_composer || b.composer || '';
      } else if (column === 'support_credit') {
        valA = a.support_credit || a.composer || '';
        valB = b.support_credit || b.composer || '';
      } else if (column === 'vocal_lead') {
        valA = a.vocal_lead || a.album_artist || '';
        valB = b.vocal_lead || b.album_artist || '';
      }

      if (valA === undefined || valA === null || valA === '') return 1;
      if (valB === undefined || valB === null || valB === '') return -1;

      if (typeof valA === "number" && typeof valB === "number") {
        return (valA - valB) * multiplier;
      }

      return tableCollator.compare(String(valA), String(valB)) * multiplier;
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
      tableCollator.compare(a.motherName, b.motherName)
    );

    return sortedMothers;
  }, [sortedTracks, currentPath]);

  // 4. Flatten into Virtual Items with Hierarchical Nesting
  const virtualItems: VirtualTableItem[] = useMemo(() => {
    const items: VirtualTableItem[] = [];

    for (const mother of hierarchicalGroups) {
      const isMotherCollapsed = collapsedMothers.has(mother.motherPath);
      const subfolderList = Array.from(mother.subfolders.values()).sort((a, b) =>
        tableCollator.compare(a.subName, b.subName)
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

      // Count lyrics across mother and its subfolders
      const lyricsCount = mother.allTracks.filter(
        (t) => t.has_lyrics || Boolean(t.lyrics && t.lyrics.trim().length > 0)
      ).length;

      // Add Mother Header
      items.push({
        type: "mother_header",
        id: `mother-${mother.motherPath}`,
        motherPath: mother.motherPath,
        displayName: `${mother.motherName}\\`,
        subfolderCount,
        audioCount,
        imageCount,
        lyricsCount,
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
          const subLyricsCount = sub.tracks.filter(
            (t) => t.has_lyrics || Boolean(t.lyrics && t.lyrics.trim().length > 0)
          ).length;

          items.push({
            type: "sub_header",
            id: `sub-${sub.subPath}`,
            motherPath: mother.motherPath,
            subPath: sub.subPath,
            displayName: `${sub.subName}\\`,
            audioCount: subAudioCount,
            imageCount: subImageCount,
            lyricsCount: subLyricsCount,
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

  // 5. Visual order of all currently visible track paths in the table
  const visibleTrackPaths = useMemo(() => {
    const paths: string[] = [];
    for (const item of virtualItems) {
      if (item.type === "track") {
        paths.push(item.track.path);
      }
    }
    return paths;
  }, [virtualItems]);

  const trackPathToVirtualIndex = useMemo(() => {
    const map = new Map<string, number>();
    virtualItems.forEach((item, idx) => {
      if (item.type === "track") {
        map.set(item.track.path, idx);
      }
    });
    return map;
  }, [virtualItems]);

  const focusedPathRef = useRef<string | null>(null);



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
    if (isDraggingRef.current) return;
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

  // Navegación por teclado con flechas Arriba/Abajo para moverse por canciones
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (visibleTrackPaths.length === 0) return;
        e.preventDefault();

        const currentSelected = useLibraryStore.getState().selectedPaths;
        let activePath = focusedPathRef.current;
        if (!activePath || !currentSelected.has(activePath)) {
          activePath = Array.from(currentSelected)[0] || null;
        }

        let targetIndex = 0;
        if (activePath) {
          const currentIndex = visibleTrackPaths.indexOf(activePath);
          if (currentIndex !== -1) {
            if (e.key === "ArrowDown") {
              targetIndex = Math.min(visibleTrackPaths.length - 1, currentIndex + 1);
            } else {
              targetIndex = Math.max(0, currentIndex - 1);
            }
          } else {
            targetIndex = e.key === "ArrowDown" ? 0 : visibleTrackPaths.length - 1;
          }
        } else {
          targetIndex = e.key === "ArrowDown" ? 0 : visibleTrackPaths.length - 1;
        }

        const targetPath = visibleTrackPaths[targetIndex];
        if (!targetPath) return;

        focusedPathRef.current = targetPath;

        if (e.shiftKey) {
          useLibraryStore.getState().toggleSelect(targetPath, true, false, visibleTrackPaths);
        } else {
          useLibraryStore.setState({
            selectedPaths: new Set([targetPath]),
            selectionAnchorPath: targetPath,
          });
        }

        const vIdx = trackPathToVirtualIndex.get(targetPath);
        if (vIdx !== undefined) {
          virtualizer.scrollToIndex(vIdx, { align: "auto" });
        }
      }

      // Enter para reproducir la canción actualmente seleccionada
      if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.altKey) {
        const currentSelected = useLibraryStore.getState().selectedPaths;
        const targetPath = focusedPathRef.current || Array.from(currentSelected)[0];
        if (targetPath) {
          const targetTrack = tracks.find((t) => t.path === targetPath);
          if (targetTrack) {
            e.preventDefault();
            usePlayerStore.getState().playTrack(targetTrack, sortedTracks);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visibleTrackPaths, trackPathToVirtualIndex, virtualizer, tracks, sortedTracks]);

  const allSelected = sortedTracks.length > 0 && selectedPaths.size === sortedTracks.length;
  const someSelected = selectedPaths.size > 0 && !allSelected;

  const loadPercent =
    loadingProgress && loadingProgress.total > 0
      ? Math.round((loadingProgress.current / loadingProgress.total) * 100)
      : 0;

  return (
    <div className="flex-1 flex flex-col h-full bg-studio-bg overflow-hidden select-none relative panel-contained">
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
              className="h-full bg-emerald-400 transition-[width] duration-150"
              style={{ width: `${loadPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Column Visibility & Configuration Context Menu */}
      <ColumnHeaderMenu
        isOpen={contextMenuPos !== null}
        position={contextMenuPos}
        onClose={() => setContextMenuPos(null)}
        allColumns={columns}
        visibleColumns={visibleColumns}
        columnOrder={columnOrder}
        onToggleColumn={handleToggleColumn}
        onMoveColumn={handleMoveColumn}
        onShowAll={handleShowAll}
        onResetDefaults={handleResetDefaults}
      />

      {/* Main Table Area: Always-visible scrollbars + synced horizontal scroll + folder quick slide */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Table Column (Header + Body) */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {/* Synced Table Header Container */}
          <div
            ref={headerContainerRef}
            onWheel={(e) => {
              if (parentRef.current) {
                parentRef.current.scrollLeft += e.deltaY || e.deltaX;
              }
            }}
            className="overflow-hidden w-full flex-shrink-0 z-10 bg-slate-100 dark:bg-[#090d12] dark:bg-gradient-to-b dark:from-[#0e141b] dark:to-[#090d12] border-b border-slate-300 dark:border-white/[0.08] shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
          >
            <div
              onContextMenu={handleHeaderContextMenu}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
              }}
              style={{
                gridTemplateColumns,
                minWidth: `${totalTableWidth}px`,
              }}
              className="grid items-center text-xs text-studio-textMuted font-mono px-2 py-1 shadow-sm"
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

              {activeColumns.map((col) => {
                const isSorted = sortConfig.column === col.key;
                const colKeyStr = String(col.key);
                const isOver = dragOverColKey === colKeyStr;
                const isDragging = draggingColKey === colKeyStr;

                return (
                  <div
                    key={colKeyStr}
                    draggable={!resizingColKey && renamingPath === null}
                    onDragStart={(e) => handleDragStart(e, colKeyStr)}
                    onDragEnter={(e) => handleDragEnter(e, colKeyStr)}
                    onDragOver={(e) => handleDragOver(e, colKeyStr)}
                    onDragLeave={(e) => handleDragLeave(e, colKeyStr)}
                    onDragEnd={() => {
                      setDraggingColKey(null);
                      setDragOverColKey(null);
                      dragSourceKeyRef.current = null;
                      setTimeout(() => {
                        isDraggingRef.current = false;
                      }, 120);
                    }}
                    onDrop={(e) => handleDrop(e, colKeyStr)}
                    onClick={() => handleSort(col.key)}
                    className={`relative group font-sans font-semibold text-slate-700 dark:text-slate-300 truncate cursor-grab active:cursor-grabbing hover:text-slate-900 dark:hover:text-white transition-all flex items-center justify-between select-none px-2 h-7 ${
                      isOver
                        ? "bg-emerald-500/20 border-l-4 border-emerald-400 shadow-[inset_0_0_8px_rgba(52,211,153,0.3)]"
                        : isDragging
                        ? "opacity-40 bg-slate-200 dark:bg-white/10 ring-1 ring-emerald-400/50"
                        : ""
                    }`}
                    title={`Arrastrar: reordenar columna | Clic: ordenar | Clic derecho: configurar orden`}
                  >
                    <div
                      className={`pointer-events-none select-none flex items-center gap-1 overflow-hidden w-full ${
                        col.headerAlign === "center" ? "justify-center text-center" : ""
                      }`}
                    >
                      <span className="truncate">{col.label}</span>
                      {isSorted && (
                        <span className="text-[10px] text-emerald-400 font-mono flex-shrink-0">
                          {sortConfig.direction === "asc" ? "▲" : "▼"}
                        </span>
                      )}
                    </div>

                    {/* Resizer Divider */}
                    <div
                      onMouseDown={(e) => startResizing(colKeyStr, e)}
                      onDoubleClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        autoFitColumn(colKeyStr);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-emerald-400 active:bg-emerald-400 transition-colors z-20"
                      title="Arrastrar para cambiar ancho | Doble clic para autoajustar"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Body Grid with Virtualization: Both overflow-y-auto and overflow-x-auto with prominent visible scrollbars */}
          <div
            ref={parentRef}
            onScroll={(e) => {
              if (headerContainerRef.current) {
                headerContainerRef.current.scrollLeft = e.currentTarget.scrollLeft;
              }
            }}
            className="flex-1 overflow-y-auto overflow-x-auto relative [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar]:h-2.5 [&::-webkit-scrollbar-track]:bg-slate-100 dark:[&::-webkit-scrollbar-track]:bg-[#070b0e] [&::-webkit-scrollbar-track]:border-t [&::-webkit-scrollbar-track]:border-slate-200 dark:[&::-webkit-scrollbar-track]:border-white/[0.08] [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600/80 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-500 dark:hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border [&::-webkit-scrollbar-thumb]:border-slate-200 dark:[&::-webkit-scrollbar-thumb]:border-black/50"
          >
            {virtualItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-studio-textMuted text-xs gap-2 py-12">
                {isLoading ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                    <p className="font-semibold text-slate-700 dark:text-slate-300">Escaneando archivos de audio...</p>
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
                className="track-table-body"
                style={{
                  height: `${virtualizer.getTotalSize()}px`,
                  minWidth: `${totalTableWidth}px`,
                  position: "relative",
                }}
              >
                {virtualizer.getVirtualItems().map((virtualRow) => {
                  const item = virtualItems[virtualRow.index];
                  if (!item) return null;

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
                          minWidth: `${totalTableWidth}px`,
                          height: `${virtualRow.size}px`,
                          transform: `translateY(${virtualRow.start}px)`,
                        }}
                        onClick={() => toggleMother(item.motherPath)}
                        className="flex items-center justify-between px-3 text-xs bg-sky-50 dark:bg-[#0d1e26] hover:bg-sky-100 dark:hover:bg-[#112732] text-sky-950 dark:text-teal-100 border-y border-sky-200 dark:border-emerald-500/30 ring-1 ring-inset ring-sky-200/50 dark:ring-white/[0.05] shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] cursor-pointer transition-colors"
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
                                useLibraryStore.setState({
                                  selectedPaths: next,
                                  selectionAnchorPath: checked ? item.allTrackPaths[0] ?? null : null,
                                });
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
                          <span className="font-bold text-slate-900 dark:text-white font-mono truncate text-[13px] tracking-wide">
                            {item.displayName}
                          </span>

                          <span className="text-teal-400/50 font-mono">•</span>

                          {/* Content Counts (Línea compacta mono de precisión) */}
                          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                            {item.subfolderCount > 0 && (
                              <span className="flex items-center gap-1 text-teal-600 dark:text-teal-300">
                                <Folder className="w-3.5 h-3.5 text-teal-500" />
                                <span>{item.subfolderCount} dir</span>
                              </span>
                            )}

                            <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                              <Music className="w-3.5 h-3.5 text-emerald-500" />
                              <span>{item.audioCount}</span>
                            </span>

                            {item.imageCount > 0 && (
                              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-300">
                                <ImageIcon className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                                <span>{item.imageCount}</span>
                              </span>
                            )}

                            {item.lyricsCount > 0 && (
                              <span className="flex items-center gap-1 text-sky-600 dark:text-sky-300">
                                <ScrollText className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />
                                <span>{item.lyricsCount}</span>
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
                          minWidth: `${totalTableWidth}px`,
                          height: `${virtualRow.size}px`,
                          transform: `translateY(${virtualRow.start}px)`,
                        }}
                        onClick={() => toggleSubfolder(item.subPath)}
                        className="flex items-center justify-between pl-8 pr-3 text-xs bg-slate-100 dark:bg-[#0b1721] hover:bg-slate-200 dark:hover:bg-[#10202e] text-slate-800 dark:text-sky-100 border-y border-slate-300 dark:border-sky-500/25 ring-1 ring-inset ring-slate-200 dark:ring-white/[0.03] shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] cursor-pointer transition-colors"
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
                                useLibraryStore.setState({
                                  selectedPaths: next,
                                  selectionAnchorPath: checked ? item.trackPaths[0] ?? null : null,
                                });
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

                          {/* Counts for this album (Línea compacta mono) */}
                          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                            <span className="flex items-center gap-1 text-teal-600 dark:text-teal-300 font-semibold">
                              <Music className="w-3.5 h-3.5 text-teal-500" />
                              <span>{item.audioCount}</span>
                            </span>

                            {item.imageCount > 0 && (
                              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-300">
                                <ImageIcon className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                                <span>{item.imageCount}</span>
                              </span>
                            )}

                            {item.lyricsCount > 0 && (
                              <span className="flex items-center gap-1 text-sky-600 dark:text-sky-300">
                                <ScrollText className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />
                                <span>{item.lyricsCount}</span>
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
                  const isCurrentlyPlaying = activePlayingTrack?.path === track.path && isPlaying;

                  const isCursor = focusedPathRef.current === track.path || selectionAnchorPath === track.path;
                  
                  const rowStateClass = isCurrentlyPlaying && isSelected
                    ? isCursor
                      ? "border-l-[3px] border-l-yellow-400 bg-yellow-100/80 dark:bg-yellow-400/[0.20] hover:bg-yellow-200/90 dark:hover:bg-yellow-400/[0.26] border-b border-yellow-300 dark:border-yellow-400/30"
                      : "border-l-2 border-l-yellow-400/60 bg-yellow-50/70 dark:bg-yellow-400/[0.08] hover:bg-yellow-100/80 dark:hover:bg-yellow-400/[0.14] border-b border-slate-200 dark:border-white/[0.04]"
                    : isCurrentlyPlaying && !isSelected
                    ? "border-l-[3px] border-l-emerald-500 dark:border-l-emerald-400 bg-emerald-500/[0.08] dark:bg-emerald-400/[0.05] hover:bg-slate-100 dark:hover:bg-[#12181D] border-b border-slate-100 dark:border-white/[0.04]"
                    : !isCurrentlyPlaying && isSelected
                    ? isCursor
                      ? "border-l-[3px] border-l-yellow-400 bg-yellow-100/70 dark:bg-yellow-400/[0.16] hover:bg-yellow-100/90 dark:hover:bg-yellow-400/[0.22] border-b border-yellow-300 dark:border-yellow-400/25"
                      : "border-l-2 border-l-yellow-400/50 bg-yellow-50/60 dark:bg-yellow-400/[0.07] hover:bg-yellow-100/70 dark:hover:bg-yellow-400/[0.12] border-b border-slate-200 dark:border-white/[0.04]"
                    : "border-l-2 border-l-transparent bg-transparent hover:bg-slate-50 dark:hover:bg-[#12181D] text-slate-900 dark:text-slate-50 border-b border-slate-100 dark:border-white/[0.04]";

                  return (
                    <div
                      key={track.path}
                      onClick={(e) => {
                        focusedPathRef.current = track.path;
                        toggleSelect(track.path, e.shiftKey, e.ctrlKey || e.metaKey, visibleTrackPaths);
                      }}
                      onDoubleClick={() => usePlayerStore.getState().playTrack(track, sortedTracks)}
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        minWidth: `${totalTableWidth}px`,
                        gridTemplateColumns,
                        height: `${virtualRow.size}px`,
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                      className={`grid items-center px-2 text-xs cursor-pointer ${
                        item.isIndented ? "pl-6" : ""
                      } ${rowStateClass}`}
                    >
                      <div
                        className="flex items-center justify-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isCurrentlyPlaying && (
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34D399] flex-shrink-0 animate-pulse"
                            title="En reproducción"
                          />
                        )}
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(track.path, false, true, visibleTrackPaths)}
                          className="w-3.5 h-3.5 rounded bg-white dark:bg-[#050505] border border-slate-300 dark:border-white/20 accent-yellow-500 cursor-pointer"
                        />
                      </div>
                      {activeColumns.map((col) => {
                        const isRenaming = col.key === "filename" && renamingPath === track.path;

                        return (
                          <div key={String(col.key)} className="overflow-hidden">
                            {col.renderCell(track, item.index, isAnalyzing, {
                              isRenaming,
                              renameValue,
                              renameError,
                              onRenameChange: setRenameValue,
                              onRenameKeyDown: (e) => handleRenameKeyDown(e, track.path),
                              onRenameBlur: () => handleRenameBlur(track.path),
                              renameInputRef,
                              onFilenameClick: (e) => handleFilenameClick(track, e, visibleTrackPaths),
                              isPlaying: isCurrentlyPlaying,
                              isSelected,
                            })}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Barra de Desplazamiento y Estado Inferior de la Tabla */}
          <div className="h-6 flex-shrink-0 bg-slate-100 dark:bg-[#070b0e] border-t border-slate-300 dark:border-white/[0.08] px-2.5 flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-400 select-none z-10">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => parentRef.current?.scrollBy({ left: -250, behavior: "smooth" })}
                className="p-0.5 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/10 rounded transition text-slate-500 dark:text-slate-400"
                title="Desplazar columnas a la izquierda"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => parentRef.current?.scrollBy({ left: 250, behavior: "smooth" })}
                className="p-0.5 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/10 rounded transition text-slate-500 dark:text-slate-400"
                title="Desplazar columnas a la derecha"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] text-slate-500 hidden sm:inline ml-1">
                Desplazar columnas (Shift + Rueda o arrastrar barra)
              </span>
            </div>

            <div className="flex items-center gap-2 text-[10px]">
              <span className="text-slate-500">
                {activeColumns.length} columnas activas
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400/90 font-semibold">
                {filteredTracks.length} {filteredTracks.length === 1 ? "tema" : "temas"}
              </span>
              {selectedPaths.size > 0 && (
                <>
                  <span className="text-slate-600">•</span>
                  <span className="text-sky-400 font-semibold">
                    {selectedPaths.size} seleccionados
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Quick Vertical Slide Rail (Deslizador vertical para cientos de carpetas) */}
        <FolderQuickScrubber
          virtualItems={virtualItems}
          onScrollToIndex={(idx) => {
            virtualizer.scrollToIndex(idx, { align: "start" });
          }}
          scrollElement={parentRef.current}
        />
      </div>
    </div>
  );
};
