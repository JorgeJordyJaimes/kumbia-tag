import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Radio,
  CheckCircle2,
  Undo2,
  Save,
  RotateCcw,
  Music2,
  Search,
  ExternalLink,
  Keyboard,
  Clock,
  X,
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

  const { saveSyncedLyrics, currentTime } = usePlayerStore();
  const { setActiveTab } = useNavigationStore();

  // 1. Recalcular desplazamiento cuando cambia activeIndex (O(1), fluido y liviano)
  useEffect(() => {
    if (!synced || activeIndex < 0 || userScrolling || isStudioMode) return;

    const viewport = viewportRef.current;
    const activeEl = lineRefs.current[activeIndex];

    if (viewport && activeEl) {
      const viewportHeight = viewport.clientHeight;
      const lineTop = activeEl.offsetTop;
      const lineHeight = activeEl.offsetHeight;

      // Centrar la línea activa en el 40% superior de la pantalla
      const targetOffset = lineTop - viewportHeight * 0.4 + lineHeight / 2;
      setTranslateY(-Math.max(0, targetOffset));
    }
  }, [activeIndex, synced, userScrolling, lines, isStudioMode]);

  // 2. Control de rueda del ratón manual con reanudación automática tras 3s
  const handleWheel = (e: React.WheelEvent) => {
    if (isStudioMode) return;
    setUserScrolling(true);
    setTranslateY((prev) => Math.min(0, prev - e.deltaY));

    if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = window.setTimeout(() => {
      setUserScrolling(false);
    }, 3000);
  };

  // 3. Iniciar Modo Sincronizador
  const startStudioMode = () => {
    setIsStudioMode(true);
    setSyncDraftLines(lines.map((l) => ({ ...l, time: -1 })));
    setCurrentSyncIndex(0);
    setSyncSavedSuccess(false);
  };

  const cancelStudioMode = () => {
    setIsStudioMode(false);
    setCurrentSyncIndex(0);
    setSyncDraftLines([]);
  };

  // 4. Capturar marca de tiempo para el verso actual
  const recordCurrentLineTimestamp = useCallback(() => {
    if (!isStudioMode || currentSyncIndex >= syncDraftLines.length) return;

    const recordedTime = Math.max(0, currentTime);
    setSyncDraftLines((prev) => {
      const copy = [...prev];
      copy[currentSyncIndex] = {
        ...copy[currentSyncIndex],
        time: recordedTime,
      };
      return copy;
    });

    setCurrentSyncIndex((prev) => prev + 1);
  }, [isStudioMode, currentSyncIndex, syncDraftLines.length, currentTime]);

  // 5. Deshacer última marca
  const undoLastTimestamp = () => {
    if (currentSyncIndex <= 0) return;
    setCurrentSyncIndex((prev) => prev - 1);
    setSyncDraftLines((prev) => {
      const copy = [...prev];
      copy[currentSyncIndex - 1] = {
        ...copy[currentSyncIndex - 1],
        time: -1,
      };
      return copy;
    });
  };

  // 6. Guardar sincronización terminada en disco y archivo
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

  // Atajo de teclado: Barra Espaciadora en Modo Sincronizador marca verso
  useEffect(() => {
    if (!isStudioMode) return;

    const handleStudioKeyDown = (e: KeyboardEvent) => {
      // Ignorar si el foco está en un input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        recordCurrentLineTimestamp();
      } else if (e.code === "KeyZ" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        undoLastTimestamp();
      } else if (e.code === "Escape") {
        e.preventDefault();
        cancelStudioMode();
      }
    };

    window.addEventListener("keydown", handleStudioKeyDown);
    return () => {
      window.removeEventListener("keydown", handleStudioKeyDown);
    };
  }, [isStudioMode, recordCurrentLineTimestamp]);

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-slate-950/60 text-slate-100 relative select-none">
      {/* Barra Superior del Escenario */}
      <div className="px-5 py-3 border-b border-white/[0.08] flex items-center justify-between bg-black/40 backdrop-blur-sm z-20 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-semibold">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>{synced ? "Letra Sincronizada (LRC)" : "Letra en Texto Plano"}</span>
          </div>

          {synced && (
            <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">
              Verso {activeIndex >= 0 ? activeIndex + 1 : 0} de {lines.length}
            </span>
          )}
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
                  title="Marcar tiempos de cada verso usando la Barra Espaciadora"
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
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 text-xs font-semibold disabled:opacity-40"
                title="Deshacer última marca (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Deshacer</span>
              </button>

              <button
                type="button"
                onClick={startStudioMode}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 text-xs font-semibold"
                title="Reiniciar todas las marcas de tiempo"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar</span>
              </button>

              <button
                type="button"
                onClick={handleSaveSyncedLyrics}
                disabled={isSavingSync || syncDraftLines.filter((l) => l.time >= 0).length === 0}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition disabled:opacity-40 active:scale-95 shadow-md"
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
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                title="Salir del modo sincronizador (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Banner flotante instructivo para Modo Sincronizador */}
      {isStudioMode && (
        <div className="px-5 py-2.5 bg-emerald-950/80 border-b border-emerald-500/40 flex items-center justify-between text-xs text-emerald-200 z-20">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-bold">MODO SINCRONIZADOR:</span>
            <span>
              Presiona la <kbd className="px-1.5 py-0.5 rounded bg-emerald-800 text-white font-mono font-bold">Barra Espaciadora</kbd> en el instante exacto en que empieza a cantarse el verso destacado.
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono">
            <span>
              Progreso: {currentSyncIndex} / {syncDraftLines.length}
            </span>
            <button
              type="button"
              onClick={recordCurrentLineTimestamp}
              className="px-3 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold active:scale-95 shadow"
            >
              Marcar Verso
            </button>
          </div>
        </div>
      )}

      {/* Visor de Letras con GPU Translate3d */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        className="flex-1 w-full overflow-hidden relative"
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 12%, black 85%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 12%, black 85%, transparent 100%)",
        }}
      >
        {lines && lines.length > 0 ? (
          <div
            className="w-full px-6 sm:px-10 md:px-14 py-24 will-change-transform"
            style={{
              transform: `translate3d(0, ${translateY}px, 0)`,
              transition:
                userScrolling || isStudioMode
                  ? "none"
                  : "transform 450ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            {lines.map((line, idx) => {
              const displayLine = isStudioMode && syncDraftLines[idx] ? syncDraftLines[idx] : line;
              const isSyncRecorded = isStudioMode && displayLine.time >= 0;
              const isSyncCurrent = isStudioMode && idx === currentSyncIndex;

              const isActive = !isStudioMode && synced && idx === activeIndex;
              const isPast = !isStudioMode && synced && activeIndex !== -1 && idx < activeIndex;
              const distance = Math.abs(idx - activeIndex);

              return (
                <div
                  key={`${idx}-${line.time}`}
                  ref={(el) => {
                    lineRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    if (isStudioMode) {
                      setCurrentSyncIndex(idx);
                    } else if (synced && line.time >= 0) {
                      onSeek(line.time);
                    }
                  }}
                  className={`
                    group cursor-pointer my-5 sm:my-6 origin-left transition-all duration-300 ease-out max-w-2xl
                    ${
                      isStudioMode
                        ? isSyncCurrent
                          ? "scale-[1.04] text-emerald-300 font-extrabold bg-emerald-950/50 p-4 rounded-xl border border-emerald-400/50 shadow-xl"
                          : isSyncRecorded
                          ? "text-slate-400 font-medium opacity-80"
                          : "text-slate-600 font-normal opacity-50"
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
                      ? `Clic para marcar verso ${idx + 1}`
                      : line.time >= 0
                      ? `Saltar a ${Math.floor(line.time / 60)}:${String(Math.floor(line.time % 60)).padStart(2, "0")}`
                      : undefined
                  }
                >
                  <p className="text-xl sm:text-2xl md:text-3xl leading-snug tracking-tight font-sans">
                    {displayLine.text}
                  </p>

                  {/* Indicador de tiempo individual en modo sincronización */}
                  {isStudioMode && displayLine.time >= 0 && (
                    <span className="text-[11px] font-mono text-emerald-400 font-bold flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3" />
                      <span>
                        {Math.floor(displayLine.time / 60)}:
                        {String(Math.floor(displayLine.time % 60)).padStart(2, "0")}.
                        {String(Math.floor((displayLine.time % 1) * 100)).padStart(2, "0")}
                      </span>
                    </span>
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
