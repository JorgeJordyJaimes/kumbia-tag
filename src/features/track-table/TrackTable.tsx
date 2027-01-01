import React, { useState, useRef, useMemo, useEffect, useLayoutEffect } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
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
  Pin,
} from "lucide-react";
import { calculateRatingAverage, formatRatingValue } from "../../lib/rating";
import { FolderRatingSummary } from "./FolderRatingSummary";
import { useLibraryStore, isTrackMatchingFilters } from "../../stores/useLibraryStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useLyricsCalibrationStore } from "../../stores/useLyricsCalibrationStore";
import {
  columns,
  moveColumnKey,
  DEFAULT_COLUMN_KEYS,
  DEFAULT_COLUMN_WIDTHS,
  ADVANCED_FLAG_COLUMN_KEYS,
} from "./TableColumns";
import { ColumnHeaderMenu } from "./ColumnHeaderMenu";
import {
  FREEZE_COLUMNS_STORAGE_KEY,
  PINNED_COLUMNS_STORAGE_KEY,
  computePinnedOffsets,
  getLastPinnedColumnKey,
  parsePinnedColumnKeys,
} from "./columnFreeze";
import { FolderQuickScrubber } from "./FolderQuickScrubber";
import { useTableHotkeys } from "./useTableHotkeys";
import { useScrollingClass } from "../../lib/useScrollingClass";
import { ipc } from "../../lib/ipc";
import { AudioMetadata } from "../../types";

import {
  tableCollator,
  extractFolderHierarchy,
  getVirtualRowHeight,
  type MotherGroup,
  type VirtualTableItem,
} from "./grouping";
import {
  captureNavigationAnchor,
  computeAnchorScrollTop,
  type NavigationAnchor,
} from "./navigationAnchor";

/**
 * Fondo opaco de una celda fijada para tapar las columnas que pasan por
 * debajo. Los tonos reproducen el color sólido resultante del fondo
 * translúcido de la fila sobre la tabla (claro y oscuro), incluyendo hover.
 */
function pinnedCellBackgroundClass(
  isPlaying: boolean,
  isSelectedRow: boolean,
  isCursorRow: boolean
): string {
  if (isPlaying && isSelectedRow) {
    return isCursorRow
      ? "bg-[#fdf9ce] dark:bg-[#362a0b] group-hover:bg-[#fdf195] dark:group-hover:bg-[#45350d]"
      : "bg-[#fcfbee] dark:bg-[#191408] group-hover:bg-[#fdf9ce] dark:group-hover:bg-[#271f09]";
  }
  if (isPlaying) {
    return "bg-[#e5f5f2] dark:bg-[#070f0c] group-hover:bg-[#f1f5f9] dark:group-hover:bg-[#12181D]";
  }
  if (isSelectedRow) {
    return isCursorRow
      ? "bg-[#fcf9d4] dark:bg-[#2c230a] group-hover:bg-[#fdf9c9] dark:group-hover:bg-[#3b2e0c]"
      : "bg-[#fcfbf0] dark:bg-[#161207] group-hover:bg-[#fcfbee] dark:group-hover:bg-[#231b09]";
  }
  return "bg-[#f8fafc] dark:bg-[#050505] group-hover:bg-[#f8fafc] dark:group-hover:bg-[#12181D]";
}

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
    coverFilter,
    lyricsFilter,
    searchQuery,
    isLoading,
    loadingProgress,
  } = useLibraryStore();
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
          const result = [...parsed];
          if (!result.includes("energy_level")) {
            const keyIdx = result.indexOf("initial_key");
            if (keyIdx !== -1) {
              result.splice(keyIdx + 1, 0, "energy_level");
            } else {
              result.push("energy_level");
            }
          }
          if (!result.includes("conductor")) {
            const composerIdx = result.indexOf("composer");
            if (composerIdx !== -1) {
              result.splice(composerIdx + 1, 0, "conductor");
            } else {
              result.push("conductor");
            }
          }
          if (!result.includes("rating")) {
            const energyIdx = result.indexOf("energy_level");
            if (energyIdx !== -1) {
              result.splice(energyIdx + 1, 0, "rating");
            } else {
              result.push("rating");
            }
          }
          const missingAdvanced = ADVANCED_FLAG_COLUMN_KEYS.filter(
            (key) => !result.includes(key)
          );
          if (missingAdvanced.length > 0) {
            const sideIdx = result.indexOf("physical_side");
            if (sideIdx !== -1) {
              result.splice(sideIdx + 1, 0, ...missingAdvanced);
            } else {
              result.push(...missingAdvanced);
            }
          }
          const set = new Set(result);
          const missing = DEFAULT_COLUMN_KEYS.filter((k) => !set.has(k));
          return [...result, ...missing];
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
          const next = new Set<string>(parsed);
          if (!localStorage.getItem("kumbia_tag_energy_col_v1")) {
            next.add("energy_level");
            localStorage.setItem("kumbia_tag_visible_columns", JSON.stringify(Array.from(next)));
            localStorage.setItem("kumbia_tag_energy_col_v1", "1");
          }
          if (!localStorage.getItem("kumbia_tag_director_col_v1")) {
            next.add("conductor");
            localStorage.setItem("kumbia_tag_visible_columns", JSON.stringify(Array.from(next)));
            localStorage.setItem("kumbia_tag_director_col_v1", "1");
          }
          if (!localStorage.getItem("kumbia_tag_rating_col_v1")) {
            next.add("rating");
            localStorage.setItem("kumbia_tag_visible_columns", JSON.stringify(Array.from(next)));
            localStorage.setItem("kumbia_tag_rating_col_v1", "1");
          }
          if (!localStorage.getItem("kumbia_tag_advanced_flags_cols_v1")) {
            for (const key of ADVANCED_FLAG_COLUMN_KEYS) next.add(key);
            localStorage.setItem("kumbia_tag_visible_columns", JSON.stringify(Array.from(next)));
            localStorage.setItem("kumbia_tag_advanced_flags_cols_v1", "1");
          }
          return next;
        }
      }
    } catch {}
    return new Set(DEFAULT_COLUMN_KEYS);
  });

  // Fijación de columnas (opcional, desactivada por defecto). Solo afecta al Editor.
  const [freezeColumnsEnabled, setFreezeColumnsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(FREEZE_COLUMNS_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [pinnedColumnKeys, setPinnedColumnKeys] = useState<Set<string>>(() => {
    try {
      if (localStorage.getItem(FREEZE_COLUMNS_STORAGE_KEY) !== "1") return new Set();
      const restored = parsePinnedColumnKeys(
        localStorage.getItem(PINNED_COLUMNS_STORAGE_KEY),
        new Set(columnMap.keys())
      );
      // Solo cuentan las columnas visibles en la disposición actual.
      return new Set(Array.from(restored).filter((key) => visibleColumns.has(key)));
    } catch {
      return new Set();
    }
  });

  const persistPinnedColumns = (next: Set<string>) => {
    try {
      localStorage.setItem(PINNED_COLUMNS_STORAGE_KEY, JSON.stringify(Array.from(next)));
    } catch {}
  };

  const handleToggleFreezeColumns = () => {
    const next = !freezeColumnsEnabled;
    setFreezeColumnsEnabled(next);
    if (next) {
      try {
        localStorage.setItem(FREEZE_COLUMNS_STORAGE_KEY, "1");
      } catch {}
      // Al activar no se fija ninguna columna automáticamente.
      setPinnedColumnKeys(new Set());
      persistPinnedColumns(new Set());
    } else {
      setPinnedColumnKeys(new Set());
      try {
        localStorage.removeItem(FREEZE_COLUMNS_STORAGE_KEY);
        localStorage.removeItem(PINNED_COLUMNS_STORAGE_KEY);
      } catch {}
    }
  };

  const handleTogglePinnedColumn = (colKey: string) => {
    if (!freezeColumnsEnabled) return;
    const next = new Set(pinnedColumnKeys);
    if (next.has(colKey)) next.delete(colKey);
    else next.add(colKey);
    setPinnedColumnKeys(next);
    persistPinnedColumns(next);
  };

  const handleClearPinnedColumns = () => {
    setPinnedColumnKeys(new Set());
    persistPinnedColumns(new Set());
  };

  // Reordenado de columnas arrastrando con el puntero (WebView2 no siempre
  // dispara el HTML5 drag&drop de forma fiable; el puntero sí). El clic sin
  // desplazamiento sigue ordenando los datos; tras un arrastre se suprime.
  const [draggingColKey, setDraggingColKey] = useState<string | null>(null);
  const [dragOverColKey, setDragOverColKey] = useState<string | null>(null);
  const pointerDragRef = useRef<{
    key: string;
    startX: number;
    moved: boolean;
    targetKey: string | null;
    cells: HTMLElement[];
  } | null>(null);
  const suppressSortClickRef = useRef(false);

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
      const res = await ipc.renamer.renameSingleFile(oldPath, trimmed);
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

  // Desplazamiento izquierdo acumulado de cada columna fijada visible.
  // Solo hay columnas fijadas si la función opcional está activada.
  const pinnedOffsets = useMemo(
    () =>
      computePinnedOffsets(
        activeColumns,
        columnWidths,
        pinnedColumnKeys,
        freezeColumnsEnabled
      ),
    [freezeColumnsEnabled, activeColumns, pinnedColumnKeys, columnWidths]
  );

  const lastPinnedColumnKey = useMemo(
    () =>
      getLastPinnedColumnKey(activeColumns, pinnedColumnKeys, freezeColumnsEnabled),
    [freezeColumnsEnabled, activeColumns, pinnedColumnKeys]
  );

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
      } else if (colKey === "energy_level") {
        text = t.energy_level ? `${t.energy_level}` : "";
        extraWidth += 16;
      } else if (colKey === "rating") {
        const ratingText = formatRatingValue(t.rating);
        text = ratingText ? `★ ${ratingText}` : "";
        extraWidth += 16;
      } else if (colKey === "format") {
        text = t.format || "";
      } else if (colKey === "release_format") {
        text = t.release_format || "";
      } else if (colKey === "physical_side") {
        text = t.physical_side || "";
      } else if (colKey === "origin_45_catalog") {
        text = t.is_unreleased_recording ? "" : t.origin_45_catalog || "";
      } else if (ADVANCED_FLAG_COLUMN_KEYS.includes(colKey as (typeof ADVANCED_FLAG_COLUMN_KEYS)[number])) {
        text = (t as unknown as Record<string, unknown>)[colKey] ? "Sí" : "";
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

  // Arrastre de columna con eventos de puntero: al superar unos píxeles se
  // considera arrastre (la columna destino se resalta) y al soltar se
  // reordena; dentro del umbral, el gesto es un clic y ordena los datos.
  const handleHeaderPointerDown = (e: React.MouseEvent, colKey: string) => {
    if (e.button !== 0 || resizingColKey) return;
    if ((e.target as HTMLElement).closest("[data-col-resizer]")) return;

    const cells = headerContainerRef.current
      ? Array.from(
          headerContainerRef.current.querySelectorAll<HTMLElement>(
            "[data-col-key]"
          )
        )
      : [];
    pointerDragRef.current = {
      key: colKey,
      startX: e.clientX,
      moved: false,
      targetKey: null,
      cells,
    };

    const handlePointerMove = (moveEvent: MouseEvent) => {
      const drag = pointerDragRef.current;
      if (!drag) return;

      if (!drag.moved) {
        if (Math.abs(moveEvent.clientX - drag.startX) <= 4) return;
        drag.moved = true;
        setDraggingColKey(drag.key);
        document.body.style.cursor = "grabbing";
        document.body.style.userSelect = "none";
      }

      let target: string | null = null;
      for (const cell of drag.cells) {
        const rect = cell.getBoundingClientRect();
        if (moveEvent.clientX >= rect.left && moveEvent.clientX <= rect.right) {
          target = cell.dataset.colKey ?? null;
          break;
        }
      }
      if (target !== drag.targetKey) {
        drag.targetKey = target;
        setDragOverColKey(target);
      }
    };

    const finishPointerDrag = () => {
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("mouseup", finishPointerDrag);
      const drag = pointerDragRef.current;
      pointerDragRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      setDraggingColKey(null);
      setDragOverColKey(null);
      if (!drag?.moved) return;

      // Hubo arrastre: el clic que sigue al soltar no debe ordenar datos.
      suppressSortClickRef.current = true;
      const { key: sourceKey, targetKey } = drag;
      if (!targetKey || targetKey === sourceKey) return;
      setColumnOrder((prev) => {
        const next = moveColumnKey(prev, sourceKey, targetKey);
        try {
          localStorage.setItem("kumbia_tag_column_order_v4", JSON.stringify(next));
        } catch {}
        return next;
      });
    };

    window.addEventListener("mousemove", handlePointerMove);
    window.addEventListener("mouseup", finishPointerDrag);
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
    const isVisible = visibleColumns.has(colKey);
    if (isVisible && visibleColumns.size <= 1) return;

    const next = new Set(visibleColumns);
    if (isVisible) next.delete(colKey);
    else next.add(colKey);

    setVisibleColumns(next);
    if (isVisible && pinnedColumnKeys.has(colKey)) {
      const pinnedNext = new Set(pinnedColumnKeys);
      pinnedNext.delete(colKey);
      setPinnedColumnKeys(pinnedNext);
      persistPinnedColumns(pinnedNext);
    }
    try {
      localStorage.setItem("kumbia_tag_visible_columns", JSON.stringify(Array.from(next)));
    } catch {}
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
    setPinnedColumnKeys(new Set());
    try {
      localStorage.removeItem("kumbia_tag_column_order_v4");
      localStorage.removeItem("kumbia_tag_column_widths");
      localStorage.removeItem("kumbia_tag_visible_columns");
      localStorage.removeItem(PINNED_COLUMNS_STORAGE_KEY);
    } catch {}
    setContextMenuPos(null);
  };

  // 1. Filter tracks
  const filteredTracks = useMemo(() => {
    return tracks.filter((t) => isTrackMatchingFilters(t, formatFilter, coverFilter, lyricsFilter, searchQuery));
  }, [tracks, formatFilter, coverFilter, lyricsFilter, searchQuery]);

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
        valA = a.album_artist || a.vocal_lead || '';
        valB = b.album_artist || b.vocal_lead || '';
      } else if (column === 'origin_45_catalog') {
        valA = a.is_unreleased_recording ? '' : (a.origin_45_catalog || '');
        valB = b.is_unreleased_recording ? '' : (b.origin_45_catalog || '');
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

      // Promedio ponderado por pista valorada de todo el grupo (incluye subcarpetas)
      const motherRating = calculateRatingAverage(mother.allTracks.map((t) => t.rating));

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
        averageRating: motherRating.average,
        ratedCount: motherRating.ratedCount,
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
          const subRating = calculateRatingAverage(sub.tracks.map((t) => t.rating));

          items.push({
            type: "sub_header",
            id: `sub-${sub.subPath}`,
            motherPath: mother.motherPath,
            subPath: sub.subPath,
            displayName: `${sub.subName}\\`,
            audioCount: subAudioCount,
            imageCount: subImageCount,
            lyricsCount: subLyricsCount,
            averageRating: subRating.average,
            ratedCount: subRating.ratedCount,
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

  // Última lista virtual disponible para capturar el ancla de navegación
  // desde manejadores nativos (scroll) sin depender de un cierre obsoleto.
  const virtualItemsRef = useRef<VirtualTableItem[]>([]);
  virtualItemsRef.current = virtualItems;

  useEffect(() => {
    useLibraryStore.getState().setOrderedVisiblePaths(visibleTrackPaths);
  }, [visibleTrackPaths]);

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
    if (suppressSortClickRef.current) return;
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
    estimateSize: (index) => getVirtualRowHeight(virtualItems[index]),
    overscan: 25,
  });

  // Preserva el contexto de navegación al entrar en una búsqueda y lo
  // restaura al limpiarla. Sin esto, al reducirse la lista durante la
  // búsqueda el navegador recorta `scrollTop` y al limpiar la tabla salta
  // a la parte superior, dejando el scrubber de carpetas desincronizado.
  const navigationAnchorRef = useRef<NavigationAnchor | null>(null);
  const previousSearchQueryRef = useRef(searchQuery);
  const suppressAnchorCaptureRef = useRef(false);

  useLayoutEffect(() => {
    const wasSearching = previousSearchQueryRef.current.trim() !== "";
    const isSearching = searchQuery.trim() !== "";

    if (!wasSearching && isSearching) {
      // La búsqueda comienza: conservar el ancla que había antes de filtrar.
      if (!navigationAnchorRef.current && selectionAnchorPath) {
        navigationAnchorRef.current = {
          itemId: selectionAnchorPath,
          offsetPx: 0,
        };
      }
    } else if (wasSearching && !isSearching) {
      // La búsqueda se limpió: volver exactamente al elemento y offset previos.
      const anchor =
        navigationAnchorRef.current ??
        (selectionAnchorPath
          ? { itemId: selectionAnchorPath, offsetPx: 0 }
          : null);
      const target = computeAnchorScrollTop(virtualItems, anchor);
      const fallbackTarget =
        target ?? (selectionAnchorPath
          ? computeAnchorScrollTop(virtualItems, {
              itemId: selectionAnchorPath,
              offsetPx: 0,
            })
          : null);

      if (fallbackTarget !== null && parentRef.current) {
        suppressAnchorCaptureRef.current = true;
        parentRef.current.scrollTop = fallbackTarget;
        window.requestAnimationFrame(() => {
          suppressAnchorCaptureRef.current = false;
          if (parentRef.current) {
            navigationAnchorRef.current = captureNavigationAnchor(
              virtualItemsRef.current,
              parentRef.current.scrollTop
            );
          }
        });
      }
    }

    previousSearchQueryRef.current = searchQuery;
  }, [searchQuery, virtualItems, selectionAnchorPath]);

  // Mantener actualizado el ancla mientras no hay búsqueda activa (cambios de
  // carpeta, selección o recarga de la lista).
  useEffect(() => {
    if (searchQuery.trim() !== "" || suppressAnchorCaptureRef.current) return;
    if (!parentRef.current) return;
    navigationAnchorRef.current = captureNavigationAnchor(
      virtualItemsRef.current,
      parentRef.current.scrollTop
    );
  }, [virtualItems, searchQuery, selectionAnchorPath, currentPath]);

  // Al cambiar de biblioteca/carpeta raíz no arrastrar anclas de la anterior.
  useEffect(() => {
    navigationAnchorRef.current = null;
    previousSearchQueryRef.current = searchQuery;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPath]);

  // Navegación por teclado con flechas Arriba/Abajo para moverse por canciones
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // El estudio de calibración es un overlay modal: sus teclas no deben
      // navegar ni reproducir la tabla de fondo.
      if (useLyricsCalibrationStore.getState().isOpen) return;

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
        freezeColumnsEnabled={freezeColumnsEnabled}
        pinnedColumns={pinnedColumnKeys}
        onToggleFreezeColumns={handleToggleFreezeColumns}
        onTogglePinnedColumn={handleTogglePinnedColumn}
        onClearPinnedColumns={handleClearPinnedColumns}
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
                const pinnedOffset = pinnedOffsets.get(colKeyStr);
                const isPinned = pinnedOffset !== undefined;
                const isLastPinned = isPinned && colKeyStr === lastPinnedColumnKey;

                return (
                  <div
                    key={colKeyStr}
                    data-col-key={colKeyStr}
                    data-pinned-column={isPinned ? "true" : undefined}
                    style={
                      isPinned
                        ? { position: "sticky", left: `${pinnedOffset}px`, zIndex: 30 }
                        : undefined
                    }
                    onMouseDown={(e) => handleHeaderPointerDown(e, colKeyStr)}
                    onClick={() => {
                      if (suppressSortClickRef.current) {
                        suppressSortClickRef.current = false;
                        return;
                      }
                      handleSort(col.key);
                    }}
                    className={`relative group font-sans font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate cursor-grab active:cursor-grabbing hover:text-slate-900 dark:hover:text-white transition-all flex items-center justify-between select-none px-2 h-7 ${
                      isOver
                        ? "bg-emerald-500/20 border-l-4 border-emerald-400 shadow-[inset_0_0_8px_rgba(52,211,153,0.3)]"
                        : isDragging
                        ? "opacity-40 bg-slate-200 dark:bg-white/10 ring-1 ring-emerald-400/50"
                        : ""
                    } ${
                      isPinned
                        ? `bg-slate-100 dark:bg-[#090d12] ${
                            isLastPinned
                              ? "border-r-2 border-emerald-500/60 dark:border-emerald-400/50 shadow-[6px_0_10px_-6px_rgba(15,23,42,0.45)] dark:shadow-[6px_0_12px_-6px_rgba(0,0,0,0.95)]"
                              : "border-r border-emerald-500/25 dark:border-emerald-400/20"
                          }`
                        : ""
                    }`}
                    title={`Arrastrar: reordenar columna | Clic: ordenar | Clic derecho: configurar orden${
                      isPinned ? " | Columna fijada" : ""
                    }`}
                  >
                    <div className="pointer-events-none select-none flex items-center justify-center text-center gap-1 overflow-hidden w-full">
                      <span className="truncate">{col.label}</span>
                      {isSorted && (
                        <span className="text-[10px] text-emerald-400 font-mono flex-shrink-0">
                          {sortConfig.direction === "asc" ? "▲" : "▼"}
                        </span>
                      )}
                    </div>

                    {/* Resizer Divider: línea sutil siempre visible y resaltado al pasar/arrastrar */}
                    <div
                      data-col-resizer
                      onMouseDown={(e) => startResizing(colKeyStr, e)}
                      onDoubleClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        autoFitColumn(colKeyStr);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="group/resizer absolute -right-1 top-0 bottom-0 w-2.5 cursor-col-resize flex justify-center z-20"
                      title="Arrastrar para cambiar ancho | Doble clic para autoajustar"
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none block h-full transition-all ${
                          resizingColKey === colKeyStr
                            ? "w-0.5 bg-emerald-500 dark:bg-emerald-400"
                            : "w-px bg-slate-400/60 dark:bg-white/25 group-hover/resizer:w-0.5 group-hover/resizer:bg-emerald-500 dark:group-hover/resizer:bg-emerald-400"
                        }`}
                      />
                    </div>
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
              if (searchQuery.trim() === "" && !suppressAnchorCaptureRef.current) {
                navigationAnchorRef.current = captureNavigationAnchor(
                  virtualItemsRef.current,
                  e.currentTarget.scrollTop
                );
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

                            <FolderRatingSummary
                              average={item.averageRating ?? null}
                              ratedCount={item.ratedCount ?? 0}
                            />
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

                            <FolderRatingSummary
                              average={item.averageRating ?? null}
                              ratedCount={item.ratedCount ?? 0}
                            />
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
                      className={`group grid items-center px-2 text-xs cursor-pointer ${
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
                        const colKeyStr = String(col.key);
                        const pinnedOffset = pinnedOffsets.get(colKeyStr);
                        const isPinned = pinnedOffset !== undefined;
                        const isLastPinned = isPinned && colKeyStr === lastPinnedColumnKey;

                        return (
                          <div
                            key={colKeyStr}
                            data-pinned-column={isPinned ? "true" : undefined}
                            style={
                              isPinned
                                ? { position: "sticky", left: `${pinnedOffset}px`, zIndex: 20 }
                                : undefined
                            }
                            className={`overflow-hidden ${
                              isPinned
                                ? `self-stretch flex items-center [&>*]:w-full [&>*]:min-w-0 ${pinnedCellBackgroundClass(
                                    isCurrentlyPlaying,
                                    isSelected,
                                    isCursor
                                  )} ${
                                    isLastPinned
                                      ? "border-r-2 border-emerald-500/60 dark:border-emerald-400/50 shadow-[6px_0_10px_-6px_rgba(15,23,42,0.35)] dark:shadow-[6px_0_12px_-6px_rgba(0,0,0,0.95)]"
                                      : "border-r border-emerald-500/25 dark:border-emerald-400/20"
                                  }`
                                : ""
                            }`}
                          >
                            {col.renderCell(track, item.index, {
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
              <button
                type="button"
                role="switch"
                aria-checked={freezeColumnsEnabled}
                aria-label="Activar o desactivar fijación de columnas"
                onClick={handleToggleFreezeColumns}
                title={
                  freezeColumnsEnabled
                    ? "Fijación de columnas activada. Haz clic derecho en las cabeceras para fijar o desfijar columnas; pulsa aquí para desactivar."
                    : "Activar fijación de columnas (por defecto desactivada). Después podrás fijar columnas desde el menú de cabeceras."
                }
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 border font-mono transition-colors ${
                  freezeColumnsEnabled
                    ? "bg-emerald-500/15 border-emerald-500/45 text-emerald-700 dark:text-emerald-300"
                    : "bg-transparent border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10"
                }`}
              >
                <Pin className={`w-3 h-3 ${freezeColumnsEnabled ? "fill-current" : ""}`} />
                <span>
                  {freezeColumnsEnabled
                    ? `Fijación activa${
                        pinnedColumnKeys.size > 0 ? ` (${pinnedColumnKeys.size})` : ""
                      }`
                    : "Fijar columnas"}
                </span>
              </button>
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
          onScrollToIndex={(idx, align = "start") => {
            virtualizer.scrollToIndex(idx, { align });
          }}
          scrollRef={parentRef}
        />
      </div>
    </div>
  );
};
