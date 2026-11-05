import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Radio,
  CheckCircle2,
  Undo2,
  Save,
  Music2,
  Search,
  ExternalLink,
  Keyboard,
  Clock,
  X,
  Play,
  Trash2,
  Navigation,
  Edit3,
  Check,
} from "lucide-react";
import { LyricLine } from "../../services/lyricsService";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useNavigationStore } from "../../stores/useNavigationStore";

interface KaraokeStageProps {
  lines: LyricLine[];
  activeIndex: number;
  synced: boolean;
  onSeek: (time: number) => void;
  onFetchOnline?: () => void;
  isLoadingLyrics?: boolean;
}

function formatMmSsCc(totalSec: number): string {
  if (totalSec < 0 || isNaN(totalSec)) return "00:00.00";
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const hundredths = Math.floor((totalSec % 1) * 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
}

export const KaraokeStage: React.FC<KaraokeStageProps> = ({
  lines,
  activeIndex,
  synced,
  onSeek,
  onFetchOnline,
  isLoadingLyrics = false,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [translateY, setTranslateY] = useState<number>(0);
  const [userScrolling, setUserScrolling] = useState<boolean>(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  // Modo Sincronizador Tap-to-Sync con Barra Espaciadora
  const [isStudioMode, setIsStudioMode] = useState<boolean>(false);
  const [syncDraftLines, setSyncDraftLines] = useState<LyricLine[]>([]);
  const [currentSyncIndex, setCurrentSyncIndex] = useState<number>(0);
  const [isSavingSync, setIsSavingSync] = useState<boolean>(false);
  const [syncSavedSuccess, setSyncSavedSuccess] = useState<boolean>(false);

  // Edición Manual Fina de Timestamps
  const [editingLineIndex, setEditingLineIndex] = useState<number | null>(null);
  const [manualTimeInput, setManualTimeInput] = useState<string>("");

  const { saveSyncedLyrics, currentTime } = usePlayerStore();
  const { setActiveTab } = useNavigationStore();

  // 1. Recalcular desplazamiento automático (Tanto en modo normal como en Modo Estudio)
  useEffect(() => {
    if (userScrolling) return;

    const targetIndex = isStudioMode ? currentSyncIndex : (synced ? activeIndex : -1);
    if (targetIndex < 0) return;

    const viewport = viewportRef.current;
    const targetEl = lineRefs.current[targetIndex];

    if (viewport && targetEl) {
      const viewportHeight = viewport.clientHeight;
      const lineTop = targetEl.offsetTop;
      const lineHeight = targetEl.offsetHeight;

      // Centrar el verso enfocado en el 38% superior de la pantalla
      const targetOffset = lineTop - viewportHeight * 0.38 + lineHeight / 2;
      setTranslateY(-Math.max(0, targetOffset));
    }
  }, [activeIndex, currentSyncIndex, synced, userScrolling, lines, isStudioMode]);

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
    const targetIndex = isStudioMode ? currentSyncIndex : activeIndex;
    const viewport = viewportRef.current;
    const targetEl = lineRefs.current[targetIndex];
    if (viewport && targetEl) {
      const viewportHeight = viewport.clientHeight;
      const lineTop = targetEl.offsetTop;
      const lineHeight = targetEl.offsetHeight;
      const targetOffset = lineTop - viewportHeight * 0.38 + lineHeight / 2;
      setTranslateY(-Math.max(0, targetOffset));
    }
  };

  // 3. Iniciar o Reanudar Modo Sincronizador preservando marcas existentes
  const startStudioMode = () => {
    setIsStudioMode(true);
    // Preservar los timestamps que ya tenga la pista o borrador previo
    const baseSource = syncDraftLines.length === lines.length && syncDraftLines.length > 0 ? syncDraftLines : lines;
    const draft = baseSource.map((l) => ({
      text: l.text,
      time: typeof l.time === "number" && l.time >= 0 ? l.time : -1,
    }));
    setSyncDraftLines(draft);

    // Encontrar el primer verso que NO tenga timestamp para continuar exactamente donde iba
    const firstUnsyncedIdx = draft.findIndex((l) => l.time < 0);
    const resumeIdx = firstUnsyncedIdx !== -1 ? firstUnsyncedIdx : 0;
    setCurrentSyncIndex(resumeIdx);
    setUserScrolling(false);
    setSyncSavedSuccess(false);
    setEditingLineIndex(null);
  };

  // Salir del modo sin borrar los timestamps que se marcaron a medias
  const cancelStudioMode = () => {
    setIsStudioMode(false);
    setUserScrolling(false);
    setEditingLineIndex(null);
  };

  // 4. Reiniciar todos los timestamps a cero (Reset All)
  const handleResetAllTimestamps = () => {
    if (window.confirm("¿Deseas reiniciar todos los timestamps de esta canción para empezar desde el primer verso?")) {
      setSyncDraftLines(lines.map((l) => ({ text: l.text, time: -1 })));
      setCurrentSyncIndex(0);
      setUserScrolling(false);
      setEditingLineIndex(null);
    }
  };

  // 5. Capturar marca de tiempo para el verso enfocado (Barra Espaciadora)
  const recordCurrentLineTimestamp = useCallback(() => {
    if (!isStudioMode || currentSyncIndex >= syncDraftLines.length) return;

    const recordedTime = Math.max(0, parseFloat(currentTime.toFixed(2)));
    setSyncDraftLines((prev) => {
      const copy = [...prev];
      copy[currentSyncIndex] = {
        ...copy[currentSyncIndex],
        time: recordedTime,
      };
      return copy;
    });

    // Avanzar al siguiente verso y deshabilitar bloqueo de scroll de usuario
    setUserScrolling(false);
    setCurrentSyncIndex((prev) => Math.min(prev + 1, syncDraftLines.length - 1));
  }, [isStudioMode, currentSyncIndex, syncDraftLines.length, currentTime]);

  // 6. Deshacer última marca (Ctrl+Z)
  const undoLastTimestamp = () => {
    if (currentSyncIndex <= 0) return;
    const targetIdx = currentSyncIndex > 0 ? currentSyncIndex - 1 : 0;
    setCurrentSyncIndex(targetIdx);
    setSyncDraftLines((prev) => {
      const copy = [...prev];
      copy[targetIdx] = {
        ...copy[targetIdx],
        time: -1,
      };
      return copy;
    });
    setUserScrolling(false);
  };

  // 7. Borrar timestamp de un verso individual
  const clearSingleTimestamp = (idx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSyncDraftLines((prev) => {
      const copy = [...prev];
      copy[idx] = {
        ...copy[idx],
        time: -1,
      };
      return copy;
    });
  };

  // 8. Micro-ajuste milimétrico (+/- milisegundos)
  const nudgeTimestamp = (idx: number, deltaSec: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSyncDraftLines((prev) => {
      const copy = [...prev];
      const cur = copy[idx]?.time >= 0 ? copy[idx].time : currentTime;
      const newTime = Math.max(0, parseFloat((cur + deltaSec).toFixed(2)));
      copy[idx] = { ...copy[idx], time: newTime };
      return copy;
    });
  };

  // 9. Asignar manualmente un valor escrito (ej. "01:23.40" o "83.4")
  const applyManualTimestamp = (idx: number, timeString: string) => {
    let seconds = -1;
    const trimmed = timeString.trim();
    if (trimmed.includes(":")) {
      const parts = trimmed.split(":");
      if (parts.length === 2) {
        const mins = parseFloat(parts[0]);
        const secs = parseFloat(parts[1]);
        if (!isNaN(mins) && !isNaN(secs)) {
          seconds = mins * 60 + secs;
        }
      }
    } else {
      const secs = parseFloat(trimmed);
      if (!isNaN(secs)) seconds = secs;
    }

    if (seconds >= 0) {
      setSyncDraftLines((prev) => {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], time: parseFloat(seconds.toFixed(2)) };
        return copy;
      });
    }
    setEditingLineIndex(null);
  };

  // 10. Seleccionar verso para editar y pre-escuchar audio
  const handleSelectVerseToEdit = (idx: number) => {
    setCurrentSyncIndex(idx);
    setUserScrolling(false);
    const line = syncDraftLines[idx] || lines[idx];
    if (line && line.time >= 0) {
      // Saltar 1.5s antes para escuchar el compás de entrada
      onSeek(Math.max(0, line.time - 1.5));
    }
  };

  // 11. Reanudar en el primer verso pendiente
  const firstUnsyncedIdx = isStudioMode
    ? syncDraftLines.findIndex((l) => l.time < 0)
    : lines.findIndex((l) => l.time < 0);

  const handleResumeWhereLeftOff = () => {
    if (firstUnsyncedIdx === -1) return;
    setCurrentSyncIndex(firstUnsyncedIdx);
    setUserScrolling(false);

    // Si el verso anterior tiene timestamp, posicionar el audio justo en ese corte
    const prevLine = firstUnsyncedIdx > 0 ? (syncDraftLines[firstUnsyncedIdx - 1] || lines[firstUnsyncedIdx - 1]) : null;
    if (prevLine && prevLine.time >= 0) {
      onSeek(Math.max(0, prevLine.time + 0.2));
    }
  };

  // 12. Guardar sincronización terminada o parcial en disco
  const handleSaveSyncedLyrics = async () => {
    setIsSavingSync(true);
    try {
      const validLines = syncDraftLines.filter((l) => l.time >= 0);
      if (validLines.length > 0) {
        const ok = await saveSyncedLyrics(syncDraftLines);
        if (ok) {
          setSyncSavedSuccess(true);
          setTimeout(() => {
            setIsStudioMode(false);
            setSyncSavedSuccess(false);
          }, 1200);
        }
      }
    } finally {
      setIsSavingSync(false);
    }
  };

  // Atajos de teclado en Modo Sincronizador
  useEffect(() => {
    if (!isStudioMode) return;

    const handleStudioKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        recordCurrentLineTimestamp();
      } else if (e.code === "KeyZ" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        undoLastTimestamp();
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        setUserScrolling(false);
        setCurrentSyncIndex((prev) => Math.min(prev + 1, syncDraftLines.length - 1));
      } else if (e.code === "ArrowUp") {
        e.preventDefault();
        setUserScrolling(false);
        setCurrentSyncIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.code === "Escape") {
        e.preventDefault();
        cancelStudioMode();
      }
    };

    window.addEventListener("keydown", handleStudioKeyDown);
    return () => {
      window.removeEventListener("keydown", handleStudioKeyDown);
    };
  }, [isStudioMode, recordCurrentLineTimestamp, syncDraftLines.length]);

  const markedCount = isStudioMode
    ? syncDraftLines.filter((l) => l.time >= 0).length
    : lines.filter((l) => l.time >= 0).length;

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-slate-950/60 text-slate-100 relative select-none">
      {/* Barra Superior del Escenario */}
      <div className="px-5 py-3 border-b border-white/[0.08] flex items-center justify-between bg-black/40 backdrop-blur-sm z-20 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-semibold">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>{synced ? "Letra Sincronizada (LRC)" : "Letra en Texto Plano"}</span>
          </div>

          <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">
            {isStudioMode
              ? `Marcados: ${markedCount} de ${syncDraftLines.length}`
              : `Verso ${activeIndex >= 0 ? activeIndex + 1 : 0} de ${lines.length}`}
          </span>
        </div>

        {/* Acciones y Modos */}
        <div className="flex items-center gap-2">
          {!isStudioMode ? (
            <>
              {lines.length > 0 && (
                <button
                  type="button"
                  onClick={startStudioMode}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/40 text-emerald-300 hover:text-white text-xs font-semibold transition active:scale-95 shadow-sm"
                  title="Marcar o editar tiempos de cada verso usando la Barra Espaciadora"
                >
                  <Keyboard className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Sincronizar (Espacio)</span>
                </button>
              )}

              {onFetchOnline && (
                <button
                  type="button"
                  onClick={onFetchOnline}
                  disabled={isLoadingLyrics}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 text-xs font-semibold transition active:scale-95 disabled:opacity-50"
                  title="Buscar letra sincronizada en base de datos abierta (LRCLIB)"
                >
                  <Search className="w-3.5 h-3.5 text-sky-400" />
                  <span>{isLoadingLyrics ? "Buscando..." : "Buscar Online"}</span>
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={undoLastTimestamp}
                disabled={currentSyncIndex <= 0}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 text-xs font-semibold disabled:opacity-40 transition"
                title="Deshacer última marca (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Deshacer</span>
              </button>

              <button
                type="button"
                onClick={handleResetAllTimestamps}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 hover:text-red-200 text-xs font-semibold transition"
                title="Reiniciar todos los timestamps a cero"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reiniciar Todo</span>
              </button>

              <button
                type="button"
                onClick={handleSaveSyncedLyrics}
                disabled={isSavingSync || markedCount === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition disabled:opacity-40 active:scale-95 shadow-md"
                title="Guardar los timestamps actuales en el archivo de audio"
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
                onClick={cancelStudioMode}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
                title="Salir del modo sincronizador (los cambios se mantienen en memoria)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Banner de Ayuda y Controles del Modo Sincronizador */}
      {isStudioMode && (
        <div className="px-5 py-2.5 bg-emerald-950/90 border-b border-emerald-500/40 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-200 z-20 shadow-lg">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-bold tracking-wider uppercase text-[11px] text-emerald-400">
              Modo Sincronizador Activo:
            </span>
            <span className="text-slate-200">
              Presiona <kbd className="px-2 py-0.5 rounded bg-emerald-800 text-white font-mono font-bold shadow-sm">Espacio</kbd> al inicio del verso enfocado. Usa los botones <span className="font-mono text-emerald-300 font-bold">-50ms / +50ms</span> para afinar reflejos.
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono">
            {/* Botón rápido para saltar al primer verso pendiente */}
            {firstUnsyncedIdx !== -1 && firstUnsyncedIdx !== currentSyncIndex && (
              <button
                type="button"
                onClick={handleResumeWhereLeftOff}
                className="px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-400/40 text-[11px] font-bold flex items-center gap-1 active:scale-95 transition"
                title={`Continuar en el primer verso sin marcar (#${firstUnsyncedIdx + 1})`}
              >
                <Navigation className="w-3 h-3 fill-current" />
                <span>Continuar en #{firstUnsyncedIdx + 1}</span>
              </button>
            )}

            <span className="bg-black/50 px-2.5 py-1 rounded border border-emerald-500/30 text-emerald-300 font-bold">
              Verso {currentSyncIndex + 1} de {syncDraftLines.length} ({markedCount} listos)
            </span>

            <button
              type="button"
              onClick={recordCurrentLineTimestamp}
              className="px-3.5 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold active:scale-95 shadow transition"
            >
              Marcar Verso
            </button>
          </div>
        </div>
      )}

      {/* Botón flotante para re-centrar el scroll si el usuario navegó manualmente */}
      {userScrolling && (
        <button
          type="button"
          onClick={centerCurrentVerse}
          className="absolute bottom-6 right-6 z-30 px-3.5 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-2xl transition active:scale-95 animate-bounce"
        >
          <Navigation className="w-3.5 h-3.5 fill-current" />
          <span>Seguir verso actual</span>
        </button>
      )}

      {/* Visor de Letras con GPU Translate3d */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        className="flex-1 w-full overflow-hidden relative cursor-default"
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 10%, black 85%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 10%, black 85%, transparent 100%)",
        }}
      >
        {lines && lines.length > 0 ? (
          <div
            className="w-full px-6 sm:px-10 md:px-14 py-24 will-change-transform"
            style={{
              transform: `translate3d(0, ${translateY}px, 0)`,
              transition: userScrolling
                ? "none"
                : "transform 400ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            {lines.map((line, idx) => {
              const displayLine = isStudioMode && syncDraftLines[idx] ? syncDraftLines[idx] : line;
              const isSyncRecorded = isStudioMode && displayLine.time >= 0;
              const isSyncCurrent = isStudioMode && idx === currentSyncIndex;
              const isEditingThisLine = isStudioMode && editingLineIndex === idx;

              const isActive = !isStudioMode && synced && idx === activeIndex;
              const isPast = !isStudioMode && synced && activeIndex !== -1 && idx < activeIndex;
              const distance = Math.abs(idx - activeIndex);

              return (
                <div
                  key={`${idx}-${line.text}`}
                  ref={(el) => {
                    lineRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    if (isStudioMode) {
                      handleSelectVerseToEdit(idx);
                    } else if (synced && line.time >= 0) {
                      onSeek(line.time);
                    }
                  }}
                  className={`
                    group cursor-pointer my-4 sm:my-5 origin-left transition-all duration-300 ease-out max-w-2xl relative
                    ${
                      isStudioMode
                        ? isSyncCurrent
                          ? "scale-[1.04] text-emerald-300 font-extrabold bg-emerald-950/60 p-4 rounded-xl border-2 border-emerald-400 shadow-[0_0_30px_rgba(52,211,153,0.3)]"
                          : isSyncRecorded
                          ? "text-slate-300 font-medium opacity-90 hover:opacity-100 bg-white/[0.02] p-3 rounded-lg border border-white/5"
                          : "text-slate-500 font-normal opacity-50 hover:opacity-80 p-3"
                        : isActive
                        ? "scale-[1.04] text-white font-black opacity-100 drop-shadow-[0_0_25px_rgba(52,211,153,0.6)]"
                        : isPast
                        ? "scale-95 text-slate-400/50 font-semibold"
                        : "scale-100 text-white/40 font-semibold hover:text-white/80"
                    }
                  `}
                  style={{
                    filter:
                      !isStudioMode && synced && !isActive
                        ? `blur(${Math.min(distance * 0.6, 2.5)}px)`
                        : "blur(0px)",
                  }}
                  title={
                    isStudioMode
                      ? `Clic para saltar el audio y corregir verso ${idx + 1}`
                      : line.time >= 0
                      ? `Saltar a ${Math.floor(line.time / 60)}:${String(Math.floor(line.time % 60)).padStart(2, "0")}`
                      : undefined
                  }
                >
                  <p className="text-xl sm:text-2xl md:text-3xl leading-snug tracking-tight font-sans">
                    {displayLine.text}
                  </p>

                  {/* Fila técnica en Modo Sincronizador con edición manual */}
                  {isStudioMode && (
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-white/10 text-xs">
                      {isSyncRecorded ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {/* Edición Directa de Texto vs Badge */}
                          {isEditingThisLine ? (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1 bg-black/90 p-1 rounded border border-emerald-400 shadow-md"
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
                                className="w-20 px-1.5 py-0.5 rounded bg-black text-emerald-300 font-mono text-xs font-bold border border-white/20 focus:outline-none focus:border-emerald-400"
                              />
                              <button
                                type="button"
                                onClick={() => applyManualTimestamp(idx, manualTimeInput)}
                                className="p-1 text-emerald-400 hover:text-emerald-300"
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
                          ) : (
                            <div className="flex items-center gap-1">
                              <span
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingLineIndex(idx);
                                  setManualTimeInput(formatMmSsCc(displayLine.time));
                                }}
                                className="font-mono text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 cursor-pointer bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30"
                                title="Clic para editar tiempo manualmente"
                              >
                                <Clock className="w-3 h-3 text-emerald-400" />
                                <span>{formatMmSsCc(displayLine.time)}</span>
                                <Edit3 className="w-2.5 h-2.5 text-emerald-400/70 ml-0.5" />
                              </span>
                            </div>
                          )}

                          {/* Botones de Micro-ajuste milimétrico (-100ms / +100ms) */}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-0.5 bg-black/40 px-1 py-0.5 rounded border border-white/10"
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

                          {/* Escuchar compás */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSeek(Math.max(0, displayLine.time - 1.5));
                            }}
                            className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-slate-300 text-[10px] flex items-center gap-1 font-mono transition"
                            title="Escuchar compás de este verso"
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
                        </div>
                      ) : isSyncCurrent ? (
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-400 font-bold text-[11px] animate-pulse">
                            ▶ ESPERANDO GOLPE DE VOZ (BARRA ESPACIADORA)
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              nudgeTimestamp(idx, 0, e);
                            }}
                            className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[10px] font-mono border border-emerald-500/40"
                            title="Fijar este verso en el segundo exacto que suena ahora"
                          >
                            📍 Fijar en {formatMmSsCc(currentTime)}
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-slate-600 text-[10px] font-mono italic">
                            (Pendiente de sincronizar)
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingLineIndex(idx);
                              setManualTimeInput(formatMmSsCc(currentTime));
                            }}
                            className="text-[10px] font-mono text-slate-400 hover:text-sky-300"
                            title="Escribir timestamp manualmente"
                          >
                            ✏️ Manual
                          </button>
                        </div>
                      )}

                      <span className="text-[10px] font-mono text-slate-500">
                        #{idx + 1}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* Estado Vacío: Sin Letra */
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-slate-400">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center mb-4 shadow-xl">
              <Music2 className="w-8 h-8 text-emerald-400" />
            </div>

            <h3 className="text-lg font-bold text-slate-100 mb-1">
              Letra no encontrada en este archivo
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mb-6 leading-relaxed">
              El archivo no contiene letra incrustada ni archivo .lrc en su carpeta. Puedes buscarla automáticamente en internet o escribirla/importarla en el Editor.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {onFetchOnline && (
                <button
                  type="button"
                  onClick={onFetchOnline}
                  disabled={isLoadingLyrics}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg transition active:scale-95 disabled:opacity-50"
                >
                  <Search className="w-4 h-4" />
                  <span>{isLoadingLyrics ? "Buscando..." : "Buscar Letra en Internet"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab("editor")}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 font-semibold text-xs flex items-center gap-2 transition active:scale-95"
              >
                <ExternalLink className="w-4 h-4 text-slate-400" />
                <span>Cargar .txt en el Editor</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
