import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  CheckCircle2,
  Undo2,
  Save,
  Music2,
  Search,
  ExternalLink,
  Clock,
  X,
  Play,
  Pause,
  Trash2,
  Navigation,
  Edit3,
  Check,
  Zap,
  Sliders,
  Paintbrush,
  Highlighter,
  Flag,
  LogOut,
} from "lucide-react";
import {
  LyricLine,
  findActiveLineIndex,
  isAnchorLine,
  isInstrumentalLine,
  isNoteLine,
} from "../../services/lyricsService";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useNavigationStore } from "../../stores/useNavigationStore";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { SpectrumVisualizer } from "../../components/SpectrumVisualizer";
import { KaraokeAuroraBackground, KARAOKE_PALETTES } from "./KaraokeAuroraBackground";
import { useSettingsStore, KaraokeGradientPalette } from "../../stores/useSettingsStore";
import { KARAOKE_LYRIC_COLORS } from "./lyricColors";
import {
  findEndAnchorIndex,
  formatMmSsCc,
  getLineEndInfos,
  LINE_END_MARGIN,
  parseTimestampInput,
  resolveEndTarget,
  type KaraokeStageMode as StageMode,
} from "./karaokeUtils";
import { groupStanzas } from "./stanzaUtils";
import { StanzaLyricsView } from "./StanzaLyricsView";
import { openCalibration } from "../lyrics-calibration/openCalibration";

interface KaraokeStageProps {
  lines: LyricLine[];
  activeIndex: number;
  synced: boolean;
  /** Duración total del tema, en segundos. */
  duration?: number;
  /** BPM del tema, para el latido de la nota instrumental. */
  bpm?: number | null;
  onSeek: (time: number) => void;
  onFetchOnline?: () => void;
  isLoadingLyrics?: boolean;
  isLaptop?: boolean;
}

const KaraokeStageComponent: React.FC<KaraokeStageProps> = ({
  lines,
  activeIndex,
  synced,
  duration,
  bpm = null,
  onSeek,
  onFetchOnline,
  isLoadingLyrics = false,
  isLaptop = false,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLElement | null)[]>([]);
  const [translateY, setTranslateY] = useState<number>(0);
  const [userScrolling, setUserScrolling] = useState<boolean>(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  // Modos de operación: "normal" (reproducción), "edit" (calibración individual), "tap_record" (grabación con barra espaciadora)
  const [stageMode, setStageMode] = useState<StageMode>("normal");
  const originalLinesSnapshot = useRef<LyricLine[]>([]);
  const [syncDraftLines, setSyncDraftLines] = useState<LyricLine[]>([]);
  const [currentSyncIndex, setCurrentSyncIndex] = useState<number>(0);
  const [selectedEditIndex, setSelectedEditIndex] = useState<number | null>(null);
  const [isSavingSync, setIsSavingSync] = useState<boolean>(false);
  const [syncSavedSuccess, setSyncSavedSuccess] = useState<boolean>(false);

  // Edición Manual Fina de Timestamps
  const [editingLineIndex, setEditingLineIndex] = useState<number | null>(null);
  const [manualTimeInput, setManualTimeInput] = useState<string>("");
  const [editingEndLineIndex, setEditingEndLineIndex] = useState<number | null>(
    null
  );
  const [manualEndInput, setManualEndInput] = useState<string>("");

  const saveSyncedLyrics = usePlayerStore((s) => s.saveSyncedLyrics);
  const seekAndPlay = usePlayerStore((s) => s.seekAndPlay);
  const updateLyricLinesDraft = usePlayerStore((s) => s.updateLyricLinesDraft);
  const setIsRecordingTapSync = usePlayerStore((s) => s.setIsRecordingTapSync);
  const karaokeStageMode = usePlayerStore((s) => s.karaokeStageMode);
  const setKaraokeStageMode = usePlayerStore((s) => s.setKaraokeStageMode);

  // Escuchar currentTime ÚNICAMENTE si no estamos en modo normal (es decir, en calibración/edición)
  // En modo normal de reproducción, el verso activo viene dado por activeIndex sin disparar re-renders innecesarios
  const currentTime = usePlayerStore((s) => (stageMode !== "normal" ? s.currentTime : 0));
  const { setActiveTab } = useNavigationStore();

  const karaokeGradientAnimated = useSettingsStore((s) => s.karaokeGradientAnimated);
  const setKaraokeGradientAnimated = useSettingsStore((s) => s.setKaraokeGradientAnimated);
  const karaokeGradientPalette = useSettingsStore((s) => s.karaokeGradientPalette);
  const setKaraokeGradientPalette = useSettingsStore((s) => s.setKaraokeGradientPalette);
  const karaokeLyricColor = useSettingsStore((s) => s.karaokeLyricColor);
  const setKaraokeLyricColor = useSettingsStore((s) => s.setKaraokeLyricColor);
  const karaokeLyricStyle = useSettingsStore((s) => s.karaokeLyricStyle);
  const setKaraokeLyricStyle = useSettingsStore((s) => s.setKaraokeLyricStyle);

  const lyricColor =
    KARAOKE_LYRIC_COLORS[karaokeLyricColor] ?? KARAOKE_LYRIC_COLORS.emerald;
  const lyricColorList = Object.keys(
    KARAOKE_LYRIC_COLORS
  ) as (keyof typeof KARAOKE_LYRIC_COLORS)[];
  const handleCycleLyricColor = (e: React.MouseEvent) => {
    e.stopPropagation();
    const currIdx = lyricColorList.indexOf(karaokeLyricColor);
    const nextColor = lyricColorList[(currIdx + 1) % lyricColorList.length];
    setKaraokeLyricColor(nextColor);
  };

  const handleToggleLyricStyle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setKaraokeLyricStyle(
      karaokeLyricStyle === "wipe" ? "highlight" : "wipe"
    );
  };

  const palettesList = Object.keys(KARAOKE_PALETTES) as KaraokeGradientPalette[];  const handleCyclePalette = (e: React.MouseEvent) => {
    e.stopPropagation();
    const currIdx = palettesList.indexOf(karaokeGradientPalette);
    const nextPal = palettesList[(currIdx + 1) % palettesList.length];
    setKaraokeGradientPalette(nextPal);
  };

  // Sincronizar stageMode cuando cambia desde el menú de herramientas lateral
  useEffect(() => {
    if (karaokeStageMode === "edit" && stageMode !== "edit") {
      enterEditMode();
    } else if (karaokeStageMode === "tap_record" && stageMode !== "tap_record") {
      enterTapRecordMode();
    } else if (karaokeStageMode === "normal" && stageMode !== "normal") {
      exitMode();
    }
  }, [karaokeStageMode]);

  // Cerrar el editor de fin al cambiar de modo.
  useEffect(() => {
    setEditingEndLineIndex(null);
  }, [stageMode]);

  // Asegurar que al desmontar se desactive la grabación de tap sync
  useEffect(() => {
    return () => {
      setIsRecordingTapSync(false);
    };
  }, [setIsRecordingTapSync]);

  // Sincronizar draft si cambian las líneas base
  useEffect(() => {
    if (stageMode === "normal") {
      setSyncDraftLines(lines);
    } else {
      // Si la cantidad de líneas o el contenido cambió externamente (ej. edición en inspector de metadatos)
      const baseLen = lines.length;
      if (baseLen !== originalLinesSnapshot.current.length) {
        originalLinesSnapshot.current = lines.map((l) => ({ ...l }));
        setSyncDraftLines(lines);
      }
    }
  }, [lines, stageMode]);

  // Determinar la línea que está sonando en este instante (solo relevante en modo edición o grabación)
  const activeSoundingIndex = useMemo(() => {
    if (stageMode === "normal") return -1;
    const list = syncDraftLines.length > 0 ? syncDraftLines : lines;
    if (!list || list.length === 0) return -1;
    return findActiveLineIndex(list, currentTime, 0.15);
  }, [stageMode, syncDraftLines, lines, currentTime]);

  const currentLines =
    stageMode === "normal"
      ? lines && lines.length > 0
        ? lines
        : syncDraftLines
      : syncDraftLines.length > 0
      ? syncDraftLines
      : lines;
  const markedCount = currentLines.filter((l) => l.time >= 0).length;

  // Verso al que apunta el botón «Finalizar verso»: el que suena o el elegido.
  const finalizeTargetIndex =
    stageMode === "edit"
      ? resolveEndTarget(currentLines, activeSoundingIndex, selectedEditIndex)
      : -1;
  const canFinalizeVerse =
    finalizeTargetIndex >= 0 &&
    currentTime > (currentLines[finalizeTargetIndex]?.time ?? Infinity);
  const isStanzaNormal = stageMode === "normal";
  const stanzaGrouping = useMemo(
    () => groupStanzas(currentLines, synced),
    [currentLines, synced]
  );

  // Fin de cada nota manual: la siguiente línea con tiempo (se saltan anclas).
  // Si no hay siguiente, la nota se mantiene hasta el final de la canción.
  const noteEndTimes = useMemo(() => {
    const ends: (number | null)[] = new Array(currentLines.length).fill(null);
    for (let i = 0; i < currentLines.length; i++) {
      if (!isNoteLine(currentLines[i])) continue;
      for (let j = i + 1; j < currentLines.length; j++) {
        if (isAnchorLine(currentLines[j])) continue;
        if (currentLines[j].time > currentLines[i].time) {
          ends[i] = currentLines[j].time;
          break;
        }
      }
    }
    return ends;
  }, [currentLines]);

  // Fin de cada verso: ancla manual o inicio del siguiente menos 20 ms.
  // El último verso usa la duración de la pista como reserva.
  const lineEndInfos = useMemo(
    () => getLineEndInfos(currentLines, duration),
    [currentLines, duration]
  );
  const lineEndTimes = useMemo(
    () => lineEndInfos.map((info) => info.end),
    [lineEndInfos]
  );

  // Anclas que cierran el verso anterior, para etiquetarlas con claridad.
  const endAnchorIndexes = useMemo(() => {
    const indexes = new Set<number>();
    lineEndInfos.forEach((info, index) => {
      if (info.source !== "manual") return;
      const anchorIndex = findEndAnchorIndex(currentLines, index);
      if (anchorIndex >= 0) indexes.add(anchorIndex);
    });
    return indexes;
  }, [lineEndInfos, currentLines]);

  const focusIndex = activeIndex;
  const stanzaFocusIndex = activeIndex;

  // 1. Recalcular desplazamiento automático
  useEffect(() => {
    if (userScrolling) return;

    let targetIndex = -1;
    if (stageMode === "tap_record") {
      targetIndex = currentSyncIndex;
    } else if (stageMode === "edit") {
      // En modo edición, seguir el verso que está sonando; si está pausado o al inicio, seguir el seleccionado
      targetIndex = activeSoundingIndex >= 0 ? activeSoundingIndex : (selectedEditIndex ?? 0);
    } else {
      // En modo normal, seguir activeIndex si es válido (>=0); si es -1 (intro o pausa antes del primer verso), ir al inicio (0)
      targetIndex = activeIndex >= 0 ? activeIndex : 0;
    }

    const viewport = viewportRef.current;
    const targetEl = lineRefs.current[targetIndex] || lineRefs.current[0];

    if (!viewport || !targetEl) {
      setTranslateY(0);
      return;
    }

    const computeOffset = () => {
      const viewportHeight = viewport.clientHeight;
      const lineTop = targetEl.offsetTop;
      const lineHeight = targetEl.offsetHeight;

      // En modo normal de teleprompter, centrar la línea activa exactamente al 48% vertical del viewport
      return stageMode === "normal"
        ? lineTop - viewportHeight * 0.48 + lineHeight / 2
        : targetIndex === 0
        ? 0
        : Math.max(0, lineTop - viewportHeight * (isLaptop ? 0.35 : 0.38) + lineHeight / 2);
    };

    const targetOffset = computeOffset();
    setTranslateY((prev) => (Math.abs(prev - (-targetOffset)) > 0.5 ? -targetOffset : prev));
  }, [activeIndex, activeSoundingIndex, currentSyncIndex, selectedEditIndex, synced, userScrolling, stageMode, isLaptop, stanzaGrouping]);

  // 2. Control de rueda del ratón manual con reanudación automática tras 3.2s
  const handleWheel = (e: React.WheelEvent) => {
    setUserScrolling(true);
    setTranslateY((prev) => Math.min(0, prev - e.deltaY));

    if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = window.setTimeout(() => {
      setUserScrolling(false);
    }, 3200);
  };

  // Botón para centrar manualmente de inmediato si el usuario navegó con el ratón
  const centerCurrentVerse = () => {
    setUserScrolling(false);
    const targetIndex =
      stageMode === "tap_record"
        ? currentSyncIndex
        : stageMode === "edit"
        ? (activeSoundingIndex >= 0 ? activeSoundingIndex : (selectedEditIndex ?? 0))
        : activeIndex;

    const viewport = viewportRef.current;
    const targetEl = lineRefs.current[targetIndex];
    if (viewport && targetEl) {
      const viewportHeight = viewport.clientHeight;
      const lineTop = targetEl.offsetTop;
      const lineHeight = targetEl.offsetHeight;
      const targetOffset = stageMode === "normal"
        ? lineTop - (viewportHeight * 0.48) + (lineHeight / 2)
        : Math.max(0, lineTop - viewportHeight * 0.38 + lineHeight / 2);
      setTranslateY((prev) => (Math.abs(prev - (-targetOffset)) > 0.5 ? -targetOffset : prev));
    }
  };

  // 3. Abrir el estudio de calibración a pantalla completa desde el escenario.
  // El modo lo decide `openCalibration` según la letra disponible.
  const handleCalibrateLyrics = () => {
    void openCalibration({
      tracks: useLibraryStore.getState().tracks,
      visiblePaths: useLibraryStore.getState().orderedVisiblePaths,
      currentPath: usePlayerStore.getState().currentTrack?.path,
      track: usePlayerStore.getState().currentTrack ?? undefined,
      initialLyrics: usePlayerStore.getState().lyrics?.raw,
    });
  };

  // 3.1. Entrar a Modo Edición y Calibración Individual
  const enterEditMode = () => {
    setIsRecordingTapSync(false);
    const baseSource = syncDraftLines.length === lines.length && syncDraftLines.length > 0 ? syncDraftLines : lines;
    const draft = baseSource.map((l) => ({
      text: l.text,
      time: typeof l.time === "number" && l.time >= 0 ? l.time : -1,
    }));
    // Guardar copia exacta de respaldo para poder cancelar sin alterar nada
    originalLinesSnapshot.current = draft.map((l) => ({ ...l }));
    setSyncDraftLines(draft);
    updateLyricLinesDraft(draft);
    setStageMode("edit");
    setKaraokeStageMode("edit");
    setUserScrolling(false);
    setSyncSavedSuccess(false);
    setEditingLineIndex(null);
  };

  // 3.1. Cancelar edición y revertir todos los cambios de la sesión
  const handleCancelEdit = () => {
    setIsRecordingTapSync(false);
    if (originalLinesSnapshot.current.length > 0) {
      setSyncDraftLines(originalLinesSnapshot.current);
      updateLyricLinesDraft(originalLinesSnapshot.current);
    }
    setStageMode("normal");
    setKaraokeStageMode("normal");
    setUserScrolling(false);
    setEditingLineIndex(null);
  };

  // 4. Entrar a Modo Grabación al Vuelo (Barra Espaciadora)
  const enterTapRecordMode = () => {
    setIsRecordingTapSync(true);
    const baseSource = syncDraftLines.length === lines.length && syncDraftLines.length > 0 ? syncDraftLines : lines;
    const draft = baseSource.map((l) => ({
      text: l.text,
      time: typeof l.time === "number" && l.time >= 0 ? l.time : -1,
    }));
    setSyncDraftLines(draft);
    updateLyricLinesDraft(draft);

    const firstUnsyncedIdx = draft.findIndex((l) => l.time < 0);
    const resumeIdx = firstUnsyncedIdx !== -1 ? firstUnsyncedIdx : 0;
    setCurrentSyncIndex(resumeIdx);
    setStageMode("tap_record");
    setKaraokeStageMode("tap_record");
    setUserScrolling(false);
    setSyncSavedSuccess(false);
    setEditingLineIndex(null);
  };

  // Salir de cualquier modo y volver a normal
  const exitMode = () => {
    setIsRecordingTapSync(false);
    setStageMode("normal");
    setKaraokeStageMode("normal");
    setUserScrolling(false);
    setEditingLineIndex(null);
    setSelectedEditIndex(null);

    // Asegurar que si hay líneas en syncDraftLines, se sincronicen de inmediato con el reproductor
    if (syncDraftLines.length > 0) {
      updateLyricLinesDraft(syncDraftLines);
    }

    // Recalcular inmediatamente la posición visible en pantalla para evitar que quede fuera de cuadro
    requestAnimationFrame(() => {
      const list = lines && lines.length > 0 ? lines : syncDraftLines;
      const targetIdx = findActiveLineIndex(list, currentTime, 0.15);
      const safeIdx = targetIdx >= 0 ? targetIdx : 0;
      const viewport = viewportRef.current;
      const targetEl = lineRefs.current[safeIdx] || lineRefs.current[0];
      if (viewport && targetEl) {
        const viewportHeight = viewport.clientHeight;
        const lineTop = targetEl.offsetTop;
        const lineHeight = targetEl.offsetHeight;
        const targetOffset = lineTop - (viewportHeight * 0.48) + (lineHeight / 2);
        setTranslateY((prev) => (Math.abs(prev - (-targetOffset)) > 0.5 ? -targetOffset : prev));
      } else {
        setTranslateY(0);
      }
    });
  };

  // 5. Reiniciar todos los timestamps a cero (Reset All)
  const handleResetAllTimestamps = () => {
    if (window.confirm("¿Deseas reiniciar todos los timestamps de esta canción a cero para calibrar desde el inicio?")) {
      const reset = (lines.length > 0 ? lines : syncDraftLines)
        .filter((l) => !isAnchorLine(l))
        .map((l) => ({ ...l, time: -1 }));
      setSyncDraftLines(reset);
      updateLyricLinesDraft(reset);
      setCurrentSyncIndex(0);
      setUserScrolling(false);
      setEditingLineIndex(null);
    }
  };

  // 6. Capturar marca de tiempo para el verso enfocado (EXCLUSIVO de Modo Grabación Tap)
  const recordCurrentLineTimestamp = useCallback(() => {
    if (stageMode !== "tap_record" || currentSyncIndex >= syncDraftLines.length) return;

    const curAudioTime = usePlayerStore.getState().currentTime;
    const recordedTime = Math.max(0, parseFloat(curAudioTime.toFixed(2)));
    const updated = syncDraftLines.map((l, i) => (i === currentSyncIndex ? { ...l, time: recordedTime } : l));
    setSyncDraftLines(updated);
    updateLyricLinesDraft(updated);

    setUserScrolling(false);
    setCurrentSyncIndex((prev) => Math.min(prev + 1, syncDraftLines.length - 1));
  }, [stageMode, currentSyncIndex, syncDraftLines, updateLyricLinesDraft]);

  // 7. Deshacer última marca en Modo Grabación (Ctrl+Z)
  const undoLastTimestamp = () => {
    if (currentSyncIndex <= 0) return;
    const targetIdx = currentSyncIndex - 1;
    setCurrentSyncIndex(targetIdx);
    const updated = syncDraftLines.map((l, i) => (i === targetIdx ? { ...l, time: -1 } : l));
    setSyncDraftLines(updated);
    updateLyricLinesDraft(updated);
    setUserScrolling(false);
  };

  // 8. Borrar timestamp de un verso individual
  const clearSingleTimestamp = (idx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = syncDraftLines.map((l, i) => (i === idx ? { ...l, time: -1 } : l));
    setSyncDraftLines(updated);
    updateLyricLinesDraft(updated);
  };

  // 8b. Insertar un marcador explícito en el tiempo actual del audio.
  const insertMarker = (kind: "instrumental" | "note") => {
    const time = Math.max(
      0,
      parseFloat(usePlayerStore.getState().currentTime.toFixed(2))
    );
    const marker: LyricLine = {
      time,
      text: kind === "instrumental" ? "♪" : "♫",
      kind,
      isStanzaStart: false,
    };
    const base = syncDraftLines.length > 0 ? syncDraftLines : lines;
    const next = [...base];
    const insertAt = next.findIndex((line) => line.time > time);
    const index = insertAt === -1 ? next.length : insertAt;
    next.splice(index, 0, marker);
    setSyncDraftLines(next);
    updateLyricLinesDraft(next);
    setSelectedEditIndex(index);
    setCurrentSyncIndex((prev) => Math.min(prev, Math.max(0, next.length - 1)));
  };

  // 8c. Eliminar un marcador insertado por error.
  const removeDraftLine = (idx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const next = syncDraftLines.filter((_, i) => i !== idx);
    setSyncDraftLines(next);
    updateLyricLinesDraft(next);
    setSelectedEditIndex(null);
    setEditingLineIndex(null);
    setCurrentSyncIndex((prev) => Math.min(prev, Math.max(0, next.length - 1)));
  };

  // 9. Micro-ajuste milimétrico (+/- milisegundos) con actualización reactiva instantánea
  const nudgeTimestamp = (idx: number, deltaSec: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const curAudioTime = usePlayerStore.getState().currentTime;
    const cur = syncDraftLines[idx]?.time >= 0 ? syncDraftLines[idx].time : curAudioTime;
    const newTime = Math.max(0, parseFloat((cur + deltaSec).toFixed(2)));
    const updated = syncDraftLines.map((l, i) => (i === idx ? { ...l, time: newTime } : l));
    setSyncDraftLines(updated);
    updateLyricLinesDraft(updated);
  };

  // 10. Asignar manualmente un valor escrito (ej. "01:23.40" o "83.4")
  const applyManualTimestamp = (idx: number, timeString: string) => {
    const seconds = parseTimestampInput(timeString);

    if (seconds >= 0) {
      const newTime = parseFloat(seconds.toFixed(2));
      const updated = syncDraftLines.map((l, i) => (i === idx ? { ...l, time: newTime } : l));
      setSyncDraftLines(updated);
      updateLyricLinesDraft(updated);
    }
    setEditingLineIndex(null);
  };

  // 10b. Asignar un fin de barrido: actualiza el ancla existente o la inserta.
  const applyLineEndSeconds = (idx: number, seconds: number) => {
    const line = syncDraftLines[idx];
    if (!line || line.time < 0 || !Number.isFinite(seconds)) return;

    const info = lineEndInfos[idx];
    const minEnd = parseFloat((line.time + 0.02).toFixed(2));
    let end = Math.max(minEnd, seconds);
    if (info?.next != null) {
      const maxEnd = Math.max(minEnd, info.next - LINE_END_MARGIN);
      end = Math.min(end, maxEnd);
    }
    end = parseFloat(end.toFixed(2));

    const anchorIndex = findEndAnchorIndex(syncDraftLines, idx);
    let updated: LyricLine[];
    if (anchorIndex >= 0) {
      updated = syncDraftLines.map((item, i) =>
        i === anchorIndex
          ? { ...item, time: end, text: "", kind: "anchor", isStanzaStart: false }
          : item
      );
    } else {
      updated = [...syncDraftLines];
      updated.splice(idx + 1, 0, {
        time: end,
        text: "",
        kind: "anchor",
        isStanzaStart: false,
      });
    }
    setSyncDraftLines(updated);
    updateLyricLinesDraft(updated);
  };

  const applyManualLineEnd = (idx: number, timeString: string) => {
    const seconds = parseTimestampInput(timeString);
    if (seconds >= 0) applyLineEndSeconds(idx, seconds);
    setEditingEndLineIndex(null);
  };

  const snapLineEndToNow = (idx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    applyLineEndSeconds(idx, usePlayerStore.getState().currentTime);
  };

  const finalizeSoundingLine = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!canFinalizeVerse || finalizeTargetIndex < 0) return;
    applyLineEndSeconds(finalizeTargetIndex, usePlayerStore.getState().currentTime);
  };

  const clearManualLineEnd = (idx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const anchorIndex = findEndAnchorIndex(syncDraftLines, idx);
    if (anchorIndex < 0) return;
    const updated = syncDraftLines.filter((_, i) => i !== anchorIndex);
    setSyncDraftLines(updated);
    updateLyricLinesDraft(updated);
  };

  // 11. Fijar en el segundo exacto que suena ahora
  const snapToCurrentTime = (idx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const curAudioTime = usePlayerStore.getState().currentTime;
    const snapSec = Math.max(0, parseFloat(curAudioTime.toFixed(2)));
    const updated = syncDraftLines.map((l, i) => (i === idx ? { ...l, time: snapSec } : l));
    setSyncDraftLines(updated);
    updateLyricLinesDraft(updated);
  };

  // 12. Escuchar el verso: usa el tiempo EDITADO actual, rebobina 1.2s y arranca reproducción de inmediato
  const handleListenVerse = (idx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedEditIndex(idx);
    const line = syncDraftLines[idx] || lines[idx];
    if (!line) return;
    if (line.time >= 0) {
      const startTime = Math.max(0, parseFloat((line.time - 1.2).toFixed(2)));
      seekAndPlay(startTime);
    } else {
      for (let i = idx - 1; i >= 0; i--) {
        const prev = syncDraftLines[i] || lines[i];
        if (prev && prev.time >= 0) {
          seekAndPlay(Math.max(0, prev.time));
          return;
        }
      }
      seekAndPlay(0);
    }
  };

  // 13. Reanudar en el primer verso pendiente en modo grabación
  const firstUnsyncedIdx = syncDraftLines.findIndex((l) => l.time < 0);

  const handleResumeWhereLeftOff = () => {
    if (firstUnsyncedIdx === -1) return;
    setCurrentSyncIndex(firstUnsyncedIdx);
    setUserScrolling(false);

    const prevLine = firstUnsyncedIdx > 0 ? syncDraftLines[firstUnsyncedIdx - 1] : null;
    if (prevLine && prevLine.time >= 0) {
      seekAndPlay(Math.max(0, prevLine.time + 0.2));
    }
  };

  // 14. Guardar sincronización en disco de forma persistente
  const handleSaveSyncedLyrics = async () => {
    setIsSavingSync(true);
    try {
      const validLines = syncDraftLines.filter((l) => l.time >= 0);
      if (validLines.length > 0) {
        const ok = await saveSyncedLyrics(syncDraftLines);
        if (ok) {
          setSyncSavedSuccess(true);
          setTimeout(() => {
            setSyncSavedSuccess(false);
          }, 1500);
        }
      }
    } finally {
      setIsSavingSync(false);
    }
  };

  // Refs estables para evitar registrar y destruir listeners en cada frame de reproducción
  const recordRef = useRef(recordCurrentLineTimestamp);
  recordRef.current = recordCurrentLineTimestamp;
  const undoRef = useRef(undoLastTimestamp);
  undoRef.current = undoLastTimestamp;
  const exitRef = useRef(exitMode);
  exitRef.current = exitMode;
  const syncDraftLinesLenRef = useRef(syncDraftLines.length);
  syncDraftLinesLenRef.current = syncDraftLines.length;

  // Atajos de teclado: en Modo Grabación Tap intercepta Barra Espaciadora; en Modo Edición la deja para Play/Pause
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement).isContentEditable
      ) {
        return;
      }

      if (stageMode === "tap_record") {
        if (e.code === "Space") {
          e.preventDefault();
          e.stopImmediatePropagation();
          recordRef.current();
        } else if (e.code === "KeyZ" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          undoRef.current();
        } else if (e.code === "ArrowDown") {
          e.preventDefault();
          setUserScrolling(false);
          setCurrentSyncIndex((prev) => Math.min(prev + 1, syncDraftLinesLenRef.current - 1));
        } else if (e.code === "ArrowUp") {
          e.preventDefault();
          setUserScrolling(false);
          setCurrentSyncIndex((prev) => Math.max(prev - 1, 0));
        } else if (e.code === "Escape") {
          e.preventDefault();
          exitRef.current();
        }
      } else if (stageMode === "edit") {
        if (e.code === "Escape") {
          e.preventDefault();
          if (editingLineIndex !== null) {
            setEditingLineIndex(null);
          } else {
            exitRef.current();
          }
        }
        // En Modo Edición la Barra Espaciadora NO se previene: fluye libremente hacia App.tsx para Play/Pausa
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [stageMode, editingLineIndex]);

  return (
    <div className="w-full h-full flex flex-col overflow-hidden relative select-none group/stage">
      {/* Botones flotantes discretos de ajuste de escenario (sólo visibles en hover) */}
      {stageMode === "normal" && (
        <div className="absolute top-2 right-2 z-30 opacity-0 group-hover/stage:opacity-100 transition-opacity flex items-center gap-1.5">
          {/* Botón rápido de paleta y alternar animación */}
          <div className="flex items-center rounded-lg bg-white/90 hover:bg-white dark:bg-black/60 dark:hover:bg-black/80 border border-slate-300/70 dark:border-white/15 shadow-sm backdrop-blur-md overflow-hidden text-[11px] font-semibold">
            {/* Ciclar Paleta */}
            <button
              type="button"
              onClick={handleCyclePalette}
              className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition"
              title={`Paleta actual: ${KARAOKE_PALETTES[karaokeGradientPalette]?.label || "Esmeralda"}. Clic para cambiar.`}
            >
              <span>{KARAOKE_PALETTES[karaokeGradientPalette]?.emoji || "✨"}</span>
              <span className="hidden sm:inline font-mono text-[10px] uppercase">
                {KARAOKE_PALETTES[karaokeGradientPalette]?.label?.split(" ")[0] || "Aurora"}
              </span>
            </button>

            {/* Separador */}
            <span className="h-3 w-[1px] bg-slate-300 dark:bg-white/15" />

            {/* Ciclar color de la letra */}
            <button
              type="button"
              onClick={handleCycleLyricColor}
              className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition"
              title={`Color de letra: ${lyricColor.label}. Clic para cambiar.`}
            >
              <span>{lyricColor.emoji}</span>
              <span className="hidden sm:inline font-mono text-[10px] uppercase">
                {lyricColor.label}
              </span>
            </button>

            {/* Separador */}
            <span className="h-3 w-[1px] bg-slate-300 dark:bg-white/15" />

            {/* Alternar estilo del verso: resaltado o barrido */}
            <button
              type="button"
              onClick={handleToggleLyricStyle}
              className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition"
              title={
                karaokeLyricStyle === "wipe"
                  ? "Letra con barrido progresivo. Clic para volver al resaltado completo."
                  : "Letra resaltada por línea. Clic para pintarla de izquierda a derecha."
              }
            >
              {karaokeLyricStyle === "wipe" ? (
                <Paintbrush className="w-3 h-3" />
              ) : (
                <Highlighter className="w-3 h-3" />
              )}
              <span className="hidden sm:inline font-mono text-[10px] uppercase">
                {karaokeLyricStyle === "wipe" ? "Barrido" : "Resalte"}
              </span>
            </button>

            {/* Separador */}
            <span className="h-3 w-[1px] bg-slate-300 dark:bg-white/15" />

            {/* Alternar Animación Pausa/Play */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setKaraokeGradientAnimated(!karaokeGradientAnimated);
              }}
              className="p-1 px-1.5 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
              title={karaokeGradientAnimated ? "Pausar animación de gradiente" : "Reanudar animación fluida"}
            >
              {karaokeGradientAnimated ? (
                <Pause className="w-3 h-3 text-emerald-500 fill-emerald-500" />
              ) : (
                <Play className="w-3 h-3 text-slate-400 fill-slate-400" />
              )}
            </button>
          </div>

          {/* Botón Calibrar */}
          {lines.length > 0 && (
            <button
              type="button"
              onClick={handleCalibrateLyrics}
              className="px-2 py-1 rounded-lg bg-white/95 hover:bg-white text-slate-700 dark:bg-black/80 dark:hover:bg-black dark:text-slate-300 dark:hover:text-white border border-slate-300/70 dark:border-white/15 shadow-sm active:scale-95 flex items-center gap-1 text-[11px] font-semibold"
              title="Abrir el estudio para escribir y calibrar la letra de esta canción"
            >
              <Edit3 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">Calibrar</span>
            </button>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* BARRA SUPERIOR DEL ESCENARIO (Exclusiva de Modos de Calibración / Grabación) */}
      {/* ========================================================================= */}
      {stageMode !== "normal" && (
        <div className={`${isLaptop ? "px-3 py-1.5" : "px-5 py-3"} border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-white/95 dark:bg-black/60 backdrop-blur-md z-20 flex-shrink-0 shadow-sm`}>
          <div className="flex items-center gap-2">
            {stageMode === "edit" ? (
              <div className={`flex items-center gap-1.5 ${isLaptop ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"} rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-600 dark:text-sky-400 font-mono font-semibold`}>
                <Sliders className="w-3.5 h-3.5 animate-pulse" />
                <span>Modo Edición y Calibración</span>
              </div>
            ) : (
              <div className={`flex items-center gap-1.5 ${isLaptop ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"} rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-mono font-semibold`}>
                <Zap className="w-3.5 h-3.5 animate-pulse" />
                <span>Grabación al Vuelo (Espacio)</span>
              </div>
            )}

            <span className={`${isLaptop ? "text-[10px]" : "text-[11px]"} font-mono text-slate-500 dark:text-slate-400 hidden sm:inline`}>
              Calibrados: {markedCount} de {currentLines.length}
            </span>
          </div>

          {/* Acciones de Edición o Grabación */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1 mr-0.5 pr-1.5 border-r border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => insertMarker("instrumental")}
                className={`flex items-center gap-1 ${isLaptop ? "px-1.5 py-1 text-[11px]" : "px-2 py-1.5 text-xs"} rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-semibold transition active:scale-95`}
                title="Insertar un pasaje instrumental en el tiempo actual"
              >
                <Music2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Pasaje</span>
              </button>
              <button
                type="button"
                onClick={() => insertMarker("note")}
                className={`flex items-center gap-1 ${isLaptop ? "px-1.5 py-1 text-[11px]" : "px-2 py-1.5 text-xs"} rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-700 dark:text-sky-300 font-semibold transition active:scale-95`}
                title="Insertar una nota musical en el tiempo actual"
              >
                <Music2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Nota</span>
              </button>
            </div>
            {stageMode === "edit" ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className={`flex items-center gap-1 ${isLaptop ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs"} rounded-lg bg-slate-100 hover:bg-red-500/15 text-slate-700 hover:text-red-600 dark:bg-white/10 dark:hover:bg-red-500/20 dark:text-slate-300 dark:hover:text-red-300 border border-slate-200 dark:border-white/10 font-semibold transition active:scale-95 shadow-sm`}
                  title="Descartar los cambios de esta sesión y volver al modo normal"
                >
                  <X className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
                  <span>Cancelar</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetAllTimestamps}
                  className={`flex items-center gap-1 ${isLaptop ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs"} rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-600 dark:text-red-300 font-semibold transition`}
                  title="Reiniciar todos los timestamps a cero"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reiniciar Todo</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveSyncedLyrics}
                  disabled={isSavingSync || markedCount === 0}
                  className={`flex items-center gap-1.5 ${isLaptop ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"} rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition disabled:opacity-40 active:scale-95 shadow-md`}
                  title="Guardar los timestamps actuales directamente en las etiquetas del archivo de audio"
                >
                  {syncSavedSuccess ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>¡Guardado en Disco!</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{isSavingSync ? "Guardando..." : "Guardar Cambios"}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={exitMode}
                  className={`flex items-center gap-1 ${isLaptop ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs"} rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-600 dark:text-sky-300 hover:text-sky-700 dark:hover:text-white font-semibold transition active:scale-95`}
                  title="Salir de la edición manteniendo los cambios en pantalla"
                >
                  <LogOut className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
                  <span>Salir</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={undoLastTimestamp}
                  disabled={currentSyncIndex <= 0}
                  className={`flex items-center gap-1 ${isLaptop ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs"} rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-300 font-semibold disabled:opacity-40 transition`}
                  title="Deshacer última marca (Ctrl+Z)"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Deshacer</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetAllTimestamps}
                  className={`flex items-center gap-1 ${isLaptop ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs"} rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-600 dark:text-red-300 font-semibold transition`}
                  title="Reiniciar todos los timestamps a cero"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reiniciar Todo</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveSyncedLyrics}
                  disabled={isSavingSync || markedCount === 0}
                  className={`flex items-center gap-1.5 ${isLaptop ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"} rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition disabled:opacity-40 active:scale-95 shadow-md`}
                  title="Guardar los timestamps en el archivo de audio"
                >
                  {syncSavedSuccess ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>¡Guardado!</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{isSavingSync ? "Guardando..." : "Guardar Sincronía"}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={exitMode}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition"
                  title="Salir del modo grabación (los cambios se mantienen en memoria)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* BANNER GUÍA ESPECÍFICO SEGÚN EL MODO ACTIVO */}
      {/* ========================================================================= */}
      {stageMode === "edit" ? (
        <div className={`${isLaptop ? "px-3 py-1.5 text-[11px]" : "px-5 py-2.5 text-xs"} bg-sky-950/80 border-b border-sky-500/40 flex flex-wrap items-center justify-between gap-2 text-sky-200 z-20 shadow-lg`}>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
            <span className="font-bold tracking-wider uppercase text-[10.5px] text-sky-300">
              Modo Edición Milimétrica:
            </span>
            <span className="text-slate-200">
              Usa <span className="font-bold text-amber-300 font-mono">-50ms / +50ms</span> para corregir reflejos. Pulsa <span className="font-bold text-emerald-300 font-mono">▶ Escuchar</span> para pre-escuchar el compás editado. Con el estilo <span className="font-bold text-fuchsia-300">Barrido</span>, pulsa <span className="font-bold text-fuchsia-300">Finalizar verso</span> al terminar la frase.
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="px-1.5 py-0.5 rounded bg-black/50 text-sky-300 border border-sky-500/30 font-bold">
              Tiempo Audio: {formatMmSsCc(currentTime)}
            </span>
            {karaokeLyricStyle === "wipe" && (
              <button
                type="button"
                onClick={finalizeSoundingLine}
                disabled={!canFinalizeVerse}
                className={`flex items-center gap-1.5 ${isLaptop ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"} rounded-lg bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-bold transition disabled:opacity-40 active:scale-95 shadow`}
                title={
                  canFinalizeVerse
                    ? `Fijar el fin del verso #${finalizeTargetIndex + 1} en ${formatMmSsCc(
                        currentTime
                      )}`
                    : "Reproduce la canción hasta el final de una frase para poder finalizarla"
                }
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Finalizar verso</span>
              </button>
            )}
          </div>
        </div>
      ) : stageMode === "tap_record" ? (
        <div className={`${isLaptop ? "px-3 py-1.5 text-[11px]" : "px-5 py-2.5 text-xs"} bg-amber-950/90 border-b border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-amber-200 z-20 shadow-lg`}>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span className="font-bold tracking-wider uppercase text-[10.5px] text-amber-400">
              Grabación al Vuelo:
            </span>
            <span className="text-slate-200">
              Presiona <kbd className="px-1.5 py-0.5 rounded bg-amber-800 text-white font-mono font-bold shadow-sm">Espacio</kbd> al iniciar cada frase cantada.
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono">
            {firstUnsyncedIdx !== -1 && firstUnsyncedIdx !== currentSyncIndex && (
              <button
                type="button"
                onClick={handleResumeWhereLeftOff}
                className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 text-[11px] font-bold flex items-center gap-1 active:scale-95 transition"
                title={`Continuar en el primer verso sin marcar (#${firstUnsyncedIdx + 1})`}
              >
                <Navigation className="w-3 h-3 fill-current" />
                <span>Continuar en #{firstUnsyncedIdx + 1}</span>
              </button>
            )}

            <span className="bg-black/50 px-2.5 py-1 rounded border border-amber-500/30 text-amber-300 font-bold">
              Verso {currentSyncIndex + 1} de {syncDraftLines.length}
            </span>

            <button
              type="button"
              onClick={recordCurrentLineTimestamp}
              className="px-3.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold active:scale-95 shadow transition"
            >
              Marcar Verso
            </button>
          </div>
        </div>
      ) : null}

      {/* Botón flotante para re-centrar el scroll si el usuario navegó manualmente */}
      {userScrolling && (
        <button
          type="button"
          onClick={centerCurrentVerse}
          className="absolute bottom-6 right-6 z-30 px-3.5 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-2xl transition active:scale-95"
        >
          <Navigation className="w-3.5 h-3.5 fill-current" />
          <span>Seguir verso actual</span>
        </button>
      )}

      {/* ========================================================================= */}
      {/* VISOR DE LETRAS CON GPU TRANSLATE3D */}
      {/* ========================================================================= */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        className="flex-1 w-full overflow-hidden relative cursor-default"
        style={{
          maskImage:
            !isLaptop && stageMode === "normal" && synced
              ? "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)"
              : !isLaptop
              ? "linear-gradient(to bottom, transparent 0%, black 5%, black 95%, transparent 100%)"
              : undefined,
          WebkitMaskImage:
            !isLaptop && stageMode === "normal" && synced
              ? "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)"
              : !isLaptop
              ? "linear-gradient(to bottom, transparent 0%, black 5%, black 95%, transparent 100%)"
              : undefined,
        }}
      >
        {/* Fondo en Gradiente Aurora Animado Estilo Apple Music (EXCLUSIVO detrás de la letra) */}
        <KaraokeAuroraBackground isLaptop={isLaptop} />

        {/* Micro-Espectro Orgánico de Fondo: late suavemente con el audio sin invadir la lectura */}
        <div className="absolute inset-x-0 bottom-2 flex justify-center pointer-events-none opacity-20 dark:opacity-25 z-0 select-none">
          <SpectrumVisualizer
            className={isLaptop ? "w-44 h-6" : "w-60 h-7"}
            barColor="#10b981"
            barWidth={2}
            gap={2}
            barCount={isLaptop ? 26 : 34}
          />
        </div>

        {/* En modo Laptop: gradientes de desvanecimiento superior e inferior livianos de coste 0% GPU */}
        {isLaptop && (
          <>
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-6 bg-gradient-to-b from-white/90 to-transparent z-10 dark:from-[#0b0f17]/90" />
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-white/90 to-transparent z-10 dark:from-[#0b0f17]/90" />
          </>
        )}
        {currentLines && currentLines.length > 0 ? (
          <div
            className={`w-full ${isLaptop ? "px-3 sm:px-4 md:px-5" : "px-4 sm:px-6 md:px-8"} will-change-transform motion-reduce:transition-none ${
              stageMode === "normal" && synced
                ? isLaptop
                  ? "py-3 sm:py-4"
                  : "py-5 sm:py-6"
                : isLaptop
                ? "py-3 sm:py-4"
                : "py-4 sm:py-5"
            }`}
            style={{
              transform: `translate3d(0, ${translateY}px, 0)`,
              transition: userScrolling
                ? "none"
                : "transform 420ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            {isStanzaNormal ? (
              <StanzaLyricsView
                grouping={stanzaGrouping}
                focusIndex={focusIndex}
                stanzaFocusIndex={stanzaFocusIndex}
                noteEndTimes={noteEndTimes}
                lineEndTimes={lineEndTimes}
                bpm={bpm}
                synced={synced}
                isLaptop={isLaptop}
                userScrolling={userScrolling}
                lyricStyle={karaokeLyricStyle}
                lyricColor={lyricColor}
                onSeek={onSeek}
                lineRefs={lineRefs}
              />
            ) : (
              currentLines.map((line, idx) => {
              const isSyncRecorded = line.time >= 0;
              const isSyncCurrentTap = stageMode === "tap_record" && idx === currentSyncIndex;
              const isCurrentlySounding = activeSoundingIndex === idx;
              const isEditingThisLine = editingLineIndex === idx;
              const isSelectedInEdit = stageMode === "edit" && selectedEditIndex === idx;

              const isStanzaStart = idx > 0 && line.isStanzaStart;

              return (
                <div
                  key={`${idx}-${line.text}`}
                  ref={(el) => {
                    lineRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    if (stageMode === "edit") {
                      setSelectedEditIndex(idx);
                    } else if (stageMode === "tap_record") {
                      setCurrentSyncIndex(idx);
                      setUserScrolling(false);
                      if (line.time >= 0) {
                        seekAndPlay(Math.max(0, line.time - 1.2));
                      }
                    } else if (synced && line.time >= 0) {
                      onSeek(line.time);
                    }
                  }}
                  className={`
                    group cursor-pointer origin-center text-center flex flex-col items-center justify-center transition-[opacity,transform,color] duration-300 ease-out w-full relative
                    ${isStanzaStart ? (isLaptop ? "mt-3 sm:mt-3.5" : "mt-4 sm:mt-5") : (isLaptop ? "mt-1.5 sm:mt-2" : "mt-2 sm:mt-2.5")}
                    ${isLaptop ? "mb-1 sm:mb-1.5" : "mb-1 sm:mb-1.5"}
                    ${
                      stageMode === "edit"
                        ? isCurrentlySounding
                          ? `scale-[1.01] text-emerald-300 font-extrabold bg-emerald-950/50 ${isLaptop ? "p-2 sm:p-2.5 rounded-lg border" : "p-3 sm:p-4 rounded-xl border-2"} border-emerald-400/90 shadow-md`
                          : isSelectedInEdit
                          ? `scale-[1.01] text-sky-200 font-semibold bg-sky-950/40 ${isLaptop ? "p-2 sm:p-2.5 rounded-lg" : "p-3 sm:p-4 rounded-xl"} border border-sky-400/60 shadow-md`
                          : isSyncRecorded
                          ? `text-slate-200 font-medium opacity-90 hover:opacity-100 bg-white/[0.03] ${isLaptop ? "p-1.5 sm:p-2 rounded-md" : "p-2.5 sm:p-3 rounded-lg"} border border-white/5`
                          : `text-slate-500 font-normal opacity-50 hover:opacity-80 ${isLaptop ? "p-1.5 sm:p-2" : "p-2.5 sm:p-3"}`
                        : stageMode === "tap_record"
                        ? isSyncCurrentTap
                          ? `scale-[1.02] text-amber-300 font-extrabold bg-amber-950/60 ${isLaptop ? "p-2 sm:p-2.5 rounded-lg border" : "p-3 sm:p-4 rounded-xl border-2"} border-amber-400 shadow-md`
                          : isSyncRecorded
                          ? `text-slate-300 font-medium opacity-90 hover:opacity-100 bg-white/[0.02] ${isLaptop ? "p-1.5 sm:p-2 rounded-md" : "p-2.5 sm:p-3 rounded-lg"} border border-white/5`
                          : `text-slate-500 font-normal opacity-50 hover:opacity-80 ${isLaptop ? "p-1.5 sm:p-2" : "p-2.5 sm:p-3"}`
                        : ""
                    }
                  `}
                >
                  {/* Encabezado de estado en vivo al sonar */}
                  {stageMode === "edit" && isCurrentlySounding && (
                    <div className="flex items-center gap-1.5 mb-1 text-[11px] font-mono font-bold text-emerald-400 animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span>▶ SONANDO EN VIVO AHORA</span>
                    </div>
                  )}

                  <p
                    className={`leading-tight tracking-tight font-sans select-none transition-all duration-300 text-center mx-auto ${
                      isLaptop
                        ? "text-base sm:text-lg font-semibold text-center"
                        : "text-xl sm:text-2xl md:text-3xl font-semibold text-center"
                    }`}
                  >
                    {isInstrumentalLine(line) ? (
                      <span className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-mono font-bold tracking-wider border border-emerald-500/30 shadow-sm mx-auto">
                        <Music2 className="w-4 h-4 animate-pulse" />
                        <span>Pasaje Instrumental</span>
                      </span>
                    ) : isNoteLine(line) ? (
                      <span className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-sky-500/15 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs sm:text-sm font-mono font-bold tracking-wider border border-sky-500/30 shadow-sm mx-auto">
                        <Music2 className="w-4 h-4" />
                        <span>Nota musical</span>
                      </span>
                    ) : isAnchorLine(line) ? (
                      <span className="inline-flex items-center justify-center gap-2 px-3 py-1 rounded-full bg-slate-500/10 dark:bg-white/5 text-slate-500 dark:text-slate-400 text-[10px] sm:text-xs font-mono tracking-wider border border-slate-400/20 mx-auto">
                        {endAnchorIndexes.has(idx)
                          ? "Fin de la línea anterior"
                          : "Ancla de tiempo"}
                      </span>
                    ) : (
                      line.text
                    )}
                  </p>

                  {/* ========================================================= */}
                  {/* FILA DE CONTROLES EN MODO EDICIÓN */}
                  {/* ========================================================= */}
                  {stageMode === "edit" && (
                    <div className={`flex flex-wrap items-center justify-between gap-1.5 ${isLaptop ? "mt-1 pt-1 text-[11px]" : "mt-2 pt-2 text-xs"} border-t border-white/10`}>
                      {isSyncRecorded ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {/* Edición Directa de Texto vs Badge */}
                          {isEditingThisLine ? (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1 bg-black/90 p-1 rounded border border-sky-400 shadow-md"
                            >
                              <input
                                type="text"
                                value={manualTimeInput}
                                autoFocus
                                onChange={(e) => setManualTimeInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    applyManualTimestamp(idx, manualTimeInput);
                                  } else if (e.key === "Escape") {
                                    setEditingLineIndex(null);
                                  }
                                }}
                                placeholder="01:23.45"
                                className="w-20 px-1.5 py-0.5 rounded bg-black text-sky-300 font-mono text-xs font-bold border border-white/20 focus:outline-none focus:border-sky-400"
                              />
                              <button
                                type="button"
                                onClick={() => applyManualTimestamp(idx, manualTimeInput)}
                                className="p-1 text-sky-400 hover:text-sky-300"
                                title="Guardar tiempo (Enter)"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingLineIndex(null)}
                                className="p-1 text-slate-400 hover:text-white"
                                title="Cancelar (Esc)"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : line.time >= 0 ? (
                            <div className="flex items-center gap-1">
                              <span
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingLineIndex(idx);
                                  setEditingEndLineIndex(null);
                                  setManualTimeInput(formatMmSsCc(line.time));
                                }}
                                className="font-mono text-sky-400 hover:text-sky-300 font-bold flex items-center gap-1 cursor-pointer bg-sky-950/40 px-2 py-0.5 rounded border border-sky-500/30"
                                title="Clic para escribir el tiempo numérico manualmente"
                              >
                                <Clock className="w-3 h-3 text-sky-400" />
                                <span>{formatMmSsCc(line.time)}</span>
                                <Edit3 className="w-2.5 h-2.5 text-sky-400/70 ml-0.5" />
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => snapToCurrentTime(idx, e)}
                              className="font-mono text-amber-300 hover:text-amber-200 font-bold flex items-center gap-1 cursor-pointer bg-amber-950/50 px-2 py-0.5 rounded border border-amber-500/40 text-[10.5px]"
                              title="Verso sin timestamp. Clic para fijar con el tiempo actual"
                            >
                              <Clock className="w-3 h-3 text-amber-400" />
                              <span>Sin marca (Fijar)</span>
                            </button>
                          )}

                          {/* Fin del barrido: manual o automático */}
                          {karaokeLyricStyle === "wipe" &&
                            !isAnchorLine(line) &&
                            !isNoteLine(line) &&
                            !isInstrumentalLine(line) &&
                            line.time >= 0 && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="flex items-center gap-1"
                              >
                                {editingEndLineIndex === idx ? (
                                  <div className="flex items-center gap-1 bg-black/90 p-1 rounded border border-fuchsia-400 shadow-md">
                                    <input
                                      type="text"
                                      value={manualEndInput}
                                      autoFocus
                                      onChange={(e) =>
                                        setManualEndInput(e.target.value)
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          applyManualLineEnd(
                                            idx,
                                            manualEndInput
                                          );
                                        } else if (e.key === "Escape") {
                                          setEditingEndLineIndex(null);
                                        }
                                      }}
                                      placeholder="00:21.95"
                                      className="w-20 px-1.5 py-0.5 rounded bg-black text-fuchsia-300 font-mono text-xs font-bold border border-white/20 focus:outline-none focus:border-fuchsia-400"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        applyManualLineEnd(idx, manualEndInput)
                                      }
                                      className="p-1 text-fuchsia-400 hover:text-fuchsia-300"
                                      title="Guardar fin (Enter)"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingEndLineIndex(null)
                                      }
                                      className="p-1 text-slate-400 hover:text-white"
                                      title="Cancelar (Esc)"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : lineEndInfos[idx]?.source === "manual" ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingLineIndex(null);
                                        setEditingEndLineIndex(idx);
                                        setManualEndInput(
                                          formatMmSsCc(
                                            lineEndInfos[idx]?.end ?? line.time
                                          )
                                        );
                                      }}
                                      className="font-mono font-bold flex items-center gap-1 px-2 py-0.5 rounded border text-[10.5px] text-fuchsia-300 bg-fuchsia-950/40 border-fuchsia-500/40 hover:text-fuchsia-200 transition"
                                      title={`Fin manual: ${formatMmSsCc(
                                        lineEndInfos[idx]?.end ?? line.time
                                      )}. Clic para editarlo.`}
                                    >
                                      <Flag className="w-3 h-3" />
                                      <span>
                                        Fin{" "}
                                        {formatMmSsCc(
                                          lineEndInfos[idx]?.end ?? line.time
                                        )}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) =>
                                        clearManualLineEnd(idx, e)
                                      }
                                      className="flex items-center gap-0.5 text-slate-500 hover:text-fuchsia-300 px-1 py-0.5 rounded transition text-[10px] font-mono"
                                      title="Quitar el fin manual y volver al automático"
                                    >
                                      <Undo2 className="w-3 h-3" />
                                      <span>Auto</span>
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) => snapLineEndToNow(idx, e)}
                                    disabled={currentTime <= line.time}
                                    className="font-mono font-bold flex items-center gap-1 px-2 py-0.5 rounded border text-[10.5px] text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-500/40 hover:bg-fuchsia-500/25 hover:text-white transition disabled:opacity-40 disabled:hover:bg-fuchsia-500/15"
                                    title={
                                      currentTime > line.time
                                        ? `Finalizar el barrido de este verso en el tiempo actual (${formatMmSsCc(
                                            currentTime
                                          )}). Fin automático actual: ${formatMmSsCc(
                                            lineEndInfos[idx]?.end ?? line.time
                                          )}.`
                                        : "Reproduce este verso para poder fijar su final"
                                    }
                                  >
                                    <Flag className="w-3 h-3" />
                                    <span>Finalizar</span>
                                  </button>
                                )}
                              </div>
                            )}

                          {/* Botonera de micro-ajuste milimétrico */}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-0.5 bg-black/50 px-1 py-0.5 rounded border border-white/10"
                          >
                            <button
                              type="button"
                              onClick={(e) => nudgeTimestamp(idx, -0.2, e)}
                              className="px-1.5 py-0.5 text-[9.5px] font-mono font-bold rounded hover:bg-white/10 text-slate-400 hover:text-amber-400 transition"
                              title="Restar 200 milisegundos (-0.2s)"
                            >
                              -0.2s
                            </button>
                            <button
                              type="button"
                              onClick={(e) => nudgeTimestamp(idx, -0.05, e)}
                              className="px-1.5 py-0.5 text-[9.5px] font-mono font-bold rounded hover:bg-white/10 text-slate-300 hover:text-amber-300 transition"
                              title="Restar 50 milisegundos (-50ms, si te pasaste por reflejos)"
                            >
                              -50ms
                            </button>
                            <button
                              type="button"
                              onClick={(e) => nudgeTimestamp(idx, +0.05, e)}
                              className="px-1.5 py-0.5 text-[9.5px] font-mono font-bold rounded hover:bg-white/10 text-slate-300 hover:text-emerald-300 transition"
                              title="Sumar 50 milisegundos (+50ms)"
                            >
                              +50ms
                            </button>
                            <button
                              type="button"
                              onClick={(e) => nudgeTimestamp(idx, +0.2, e)}
                              className="px-1.5 py-0.5 text-[9.5px] font-mono font-bold rounded hover:bg-white/10 text-slate-400 hover:text-emerald-400 transition"
                              title="Sumar 200 milisegundos (+0.2s)"
                            >
                              +0.2s
                            </button>
                          </div>

                          {/* BOTÓN ESCUCHAR: Salta al tiempo editado exacto (-1.2s) y reproduce de inmediato */}
                          <button
                            type="button"
                            onClick={(e) => handleListenVerse(idx, e)}
                            className="px-2 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/40 text-emerald-300 hover:text-white text-[10.5px] flex items-center gap-1 font-mono font-semibold transition shadow-sm active:scale-95"
                            title="Reproducir compás de entrada de este verso para verificar el nuevo tiempo"
                          >
                            <Play className="w-2.5 h-2.5 fill-current" />
                            <span>Escuchar</span>
                          </button>

                          {/* Borrar timestamp de esta línea */}
                          <button
                            type="button"
                            onClick={(e) => clearSingleTimestamp(idx, e)}
                            className="text-slate-500 hover:text-red-400 p-0.5 rounded transition"
                            title="Quitar timestamp de este verso"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>

                          {(isInstrumentalLine(line) ||
                            isNoteLine(line) ||
                            isAnchorLine(line)) && (
                            <button
                              type="button"
                              onClick={(e) => removeDraftLine(idx, e)}
                              className="text-slate-500 hover:text-red-400 p-0.5 rounded transition"
                              title="Eliminar este marcador de la letra"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        /* Verso sin sincronizar en Modo Edición */
                        <div className="flex items-center gap-2">
                          <span className="text-slate-500 text-[10px] font-mono italic">
                            (Sin marca)
                          </span>
                          <button
                            type="button"
                            onClick={(e) => snapToCurrentTime(idx, e)}
                            className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[10.5px] font-mono font-semibold border border-sky-500/40"
                            title="Asignar a este verso el segundo exacto que suena en el reproductor en este instante"
                          >
                            📍 Capturar tiempo actual ({formatMmSsCc(currentTime)})
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingLineIndex(idx);
                              setManualTimeInput(formatMmSsCc(currentTime));
                            }}
                            className="text-[10px] font-mono text-slate-400 hover:text-sky-300 underline"
                            title="Escribir timestamp manualmente"
                          >
                            ✏️ Escribir
                          </button>
                          {(isInstrumentalLine(line) ||
                            isNoteLine(line) ||
                            isAnchorLine(line)) && (
                            <button
                              type="button"
                              onClick={(e) => removeDraftLine(idx, e)}
                              className="text-slate-500 hover:text-red-400 p-0.5 rounded transition"
                              title="Eliminar este marcador de la letra"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}

                      <span className="text-[10px] font-mono text-slate-500">
                        #{idx + 1}
                      </span>
                    </div>
                  )}

                  {/* ========================================================= */}
                  {/* FILA DE CONTROLES EN MODO GRABACIÓN TAP */}
                  {/* ========================================================= */}
                  {stageMode === "tap_record" && (
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-white/10 text-xs">
                      {isSyncRecorded ? (
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-emerald-400 font-bold bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                            {formatMmSsCc(line.time)}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleListenVerse(idx, e)}
                            className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-slate-300 text-[10px] flex items-center gap-1 font-mono transition"
                            title="Escuchar compás de este verso"
                          >
                            <Play className="w-2.5 h-2.5 fill-current" />
                            <span>Escuchar</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => clearSingleTimestamp(idx, e)}
                            className="text-slate-500 hover:text-red-400 p-0.5 rounded transition"
                            title="Quitar marca"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : isSyncCurrentTap ? (
                        <div className="flex items-center gap-2">
                          <span className="text-amber-400 font-bold text-[11px] animate-pulse">
                            ▶ ESPERANDO GOLPE DE VOZ (ESPACIO)
                          </span>
                          <button
                            type="button"
                            onClick={(e) => snapToCurrentTime(idx, e)}
                            className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-mono border border-amber-500/40"
                            title="Registrar marca en este instante con el ratón"
                          >
                            📍 Marcar ahora ({formatMmSsCc(currentTime)})
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-600 text-[10px] font-mono italic">
                          (Pendiente de grabar)
                        </span>
                      )}

                      <span className="text-[10px] font-mono text-slate-500">
                        #{idx + 1}
                      </span>
                    </div>
                  )}
                </div>
              );
            }))}
          </div>
        ) : (
          /* Estado Vacío: Sin Letra */
          <div className={`w-full h-full flex flex-col items-center justify-center ${isLaptop ? "p-4" : "p-8"} text-center text-slate-400`}>
            <div className={`${isLaptop ? "w-10 h-10 mb-2" : "w-16 h-16 mb-4"} rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center shadow-xl`}>
              <Music2 className={`${isLaptop ? "w-5 h-5" : "w-8 h-8"} text-emerald-400`} />
            </div>

            <h3 className={`${isLaptop ? "text-sm mb-0.5" : "text-lg mb-1"} font-bold text-slate-100`}>
              Letra no encontrada en este archivo
            </h3>
            <p className={`${isLaptop ? "text-[11px] mb-3 max-w-xs" : "text-xs mb-6 max-w-sm"} text-slate-400 leading-relaxed`}>
              El archivo no contiene letra incrustada ni archivo .lrc en su carpeta. Puedes buscarla automáticamente en internet o escribirla/importarla en el Editor.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {onFetchOnline && (
                <button
                  type="button"
                  onClick={onFetchOnline}
                  disabled={isLoadingLyrics}
                  className={`rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg transition active:scale-95 disabled:opacity-50 ${isLaptop ? "px-3 py-1.5" : "px-4 py-2.5"}`}
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{isLoadingLyrics ? "Buscando..." : "Buscar Letra en Internet"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab("editor")}
                className={`rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 font-semibold text-xs flex items-center gap-2 transition active:scale-95 ${isLaptop ? "px-3 py-1.5" : "px-4 py-2.5"}`}
              >
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                <span>Cargar .txt en el Editor</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const KaraokeStage = React.memo(KaraokeStageComponent);
KaraokeStage.displayName = "KaraokeStage";
