import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Sparkles,
  Radio,
  CheckCircle2,
  Undo2,
  Save,
  RotateCcw,
  Music2,
  Search,
} from "lucide-react";
import { LyricLine } from "../../services/lyricsService";
import { usePlayerStore } from "../../stores/usePlayerStore";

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
  // Arreglo persistente de referencias: NUNCA se vuelve null al cambiar de estrofa
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [translateY, setTranslateY] = useState<number>(0);
  const [userScrolling, setUserScrolling] = useState<boolean>(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  // Estado del "Modo Estudio / Tap-to-Sync" con Barra Espaciadora
  const [isStudioMode, setIsStudioMode] = useState<boolean>(false);
  const [syncDraftLines, setSyncDraftLines] = useState<LyricLine[]>([]);
  const [currentSyncIndex, setCurrentSyncIndex] = useState<number>(0);
  const [isSavingSync, setIsSavingSync] = useState<boolean>(false);
  const [syncSavedSuccess, setSyncSavedSuccess] = useState<boolean>(false);

  const { saveSyncedLyrics, currentTime } = usePlayerStore();

  // 1. Recalcular desplazamiento de GPU cuando cambia activeIndex (efecto suave O(1))
  useEffect(() => {
    if (!synced || activeIndex < 0 || userScrolling || isStudioMode) return;

    const viewport = viewportRef.current;
    const activeEl = lineRefs.current[activeIndex];

    if (viewport && activeEl) {
      const viewportHeight = viewport.clientHeight;
      // offsetTop es inmune a las transformaciones de escala (scale-105) y es instantáneo
      const lineTop = activeEl.offsetTop;
      const lineHeight = activeEl.offsetHeight;

      // Posicionar la línea activa en el 38% superior de la pantalla (punto áureo visual de lectura)
      const targetOffset = lineTop - viewportHeight * 0.38 + lineHeight / 2;
      setTranslateY(-Math.max(0, targetOffset));
    }
  }, [activeIndex, synced, userScrolling, lines, isStudioMode]);

  // 2. Control de rueda del ratón manual con reanudación automática tras 2.5s
  const handleWheel = (e: React.WheelEvent) => {
    if (isStudioMode) return;
    setUserScrolling(true);
    setTranslateY((prev) => Math.min(0, prev - e.deltaY));

    if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = window.setTimeout(() => {
      setUserScrolling(false); // Retoma el control automático guiado por audio
    }, 2500);
  };

  // 3. Iniciar Modo Estudio Tap-to-Sync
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

  // 6. Guardar sincronización terminada en disco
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

  // Atajo de teclado para Modo Estudio: Barra Espaciadora marca verso
  useEffect(() => {
    if (!isStudioMode) return;

    const handleStudioKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowDown") {
        e.preventDefault();
        recordCurrentLineTimestamp();
      } else if (e.code === "Backspace" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        undoLastTimestamp();
      }
    };

    window.addEventListener("keydown", handleStudioKeyDown);
    return () => window.removeEventListener("keydown", handleStudioKeyDown);
  }, [isStudioMode, recordCurrentLineTimestamp]);

  return (
    <div className="relative flex-1 w-full h-full flex flex-col overflow-hidden select-none">
      {/* Barra Superior de Herramientas de Letras */}
      <div className="flex items-center justify-between px-6 py-2 border-b border-white/[0.06] bg-black/20 backdrop-blur-sm z-20 flex-shrink-0">
        <div className="flex items-center gap-2 text-[11px] font-mono font-bold tracking-wider uppercase">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-300">Letras Sincronizadas</span>
          {synced ? (
            <span className="px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 text-[9.5px]">
              LRC Sincronizado (60 FPS)
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-500/40 text-[9.5px]">
              Texto Plano Sin Tiempos
            </span>
          )}
        </div>

        {/* Acciones del Modo Estudio Tap-to-Sync */}
        <div className="flex items-center gap-2">
          {!isStudioMode ? (
            <>
              <button
                type="button"
                onClick={startStudioMode}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-mono font-bold flex items-center gap-1.5 transition active:scale-95 shadow-sm"
                title="Sincronizar las frases con la barra espaciadora mientras escuchas la canción"
              >
                <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                <span>Sincronizar al Ritmo</span>
              </button>

              {onFetchOnline && (
                <button
                  type="button"
                  onClick={onFetchOnline}
                  disabled={isLoadingLyrics}
                  className="px-2.5 py-1 rounded-lg bg-black/40 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-mono flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                  title="Buscar letra en base abierta LRCLIB"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{isLoadingLyrics ? "Buscando..." : "Buscar Online"}</span>
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={undoLastTimestamp}
                disabled={currentSyncIndex === 0}
                className="px-2.5 py-1 rounded-lg bg-black/60 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-mono flex items-center gap-1 transition disabled:opacity-30"
                title="Deshacer último verso marcado"
              >
                <Undo2 className="w-3 h-3" />
                <span>Deshacer</span>
              </button>

              <button
                type="button"
                onClick={handleSaveSyncedLyrics}
                disabled={currentSyncIndex === 0 || isSavingSync}
                className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-mono font-bold flex items-center gap-1.5 transition shadow-lg disabled:opacity-50"
              >
                {syncSavedSuccess ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>¡Guardado en Disco!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSavingSync ? "Guardando..." : "Guardar en Archivo"}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={cancelStudioMode}
                className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 text-xs font-mono transition"
                title="Salir del Modo Estudio"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Banner flotante informativo si está activo el Modo Estudio */}
      {isStudioMode && (
        <div className="px-6 py-2.5 bg-gradient-to-r from-emerald-950/80 via-emerald-900/60 to-black/80 border-b border-emerald-500/30 flex items-center justify-between text-xs font-mono text-emerald-200 z-20 animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-bold">
              MODO ESTUDIO ACTIVO ({currentSyncIndex} de {syncDraftLines.length} versos marcados)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">
              Presiona <kbd className="px-1.5 py-0.5 rounded bg-black/60 border border-white/20 text-white font-bold">ESPACIO</kbd> o toca el botón cuando empiece el verso:
            </span>
            <button
              type="button"
              onClick={recordCurrentLineTimestamp}
              disabled={currentSyncIndex >= syncDraftLines.length}
              className="px-3 py-1 rounded-md bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs shadow-md transition active:scale-95 disabled:opacity-40"
            >
              ⏱️ Marcar Verso ({currentSyncIndex + 1})
            </button>
          </div>
        </div>
      )}

      {/* Escenario Principal Acelerado por GPU */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        className="relative flex-1 w-full h-full overflow-hidden select-none"
        style={{
          // Difuminado gradual superior e inferior estilo Spotify / Apple Music
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 14%, black 82%, transparent 100%)",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 14%, black 82%, transparent 100%)",
        }}
      >
        {lines && lines.length > 0 ? (
          /* Riel desplazable por GPU con translate3d ininterrumpido */
          <div
            className="w-full px-6 sm:px-10 md:px-16 py-28 will-change-transform"
            style={{
              transform: `translate3d(0, ${translateY}px, 0)`,
              transition: userScrolling || isStudioMode
                ? "none"
                : "transform 650ms cubic-bezier(0.16, 1, 0.3, 1)",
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
                    group cursor-pointer my-5 sm:my-6 origin-left transition-all duration-500 ease-out max-w-3xl
                    ${
                      isStudioMode
                        ? isSyncCurrent
                          ? "scale-[1.05] text-emerald-300 font-extrabold bg-emerald-950/40 p-3 rounded-2xl border border-emerald-500/50 shadow-xl"
                          : isSyncRecorded
                          ? "text-slate-400 font-medium opacity-80"
                          : "text-slate-600 font-normal opacity-50"
                        : isActive
                        ? "scale-[1.05] text-white font-extrabold opacity-100 drop-shadow-[0_0_30px_rgba(52,211,153,0.7)]"
                        : isPast
                        ? "scale-95 text-slate-400/50 font-semibold"
                        : "scale-100 text-white/40 font-semibold hover:text-white/80"
                    }
                  `}
                  style={{
                    filter:
                      !isStudioMode && synced && !isActive
                        ? `blur(${Math.min(distance * 0.7, 3.5)}px)`
                        : "blur(0px)",
                  }}
                  title={
                    isStudioMode
                      ? `Clic para seleccionar verso ${idx + 1}`
                      : line.time >= 0
                      ? `Saltar a ${Math.floor(line.time)}s`
                      : undefined
                  }
                >
                  <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl leading-tight tracking-tight font-sans">
                    {displayLine.text}
                  </p>
                  {isStudioMode && displayLine.time >= 0 && (
                    <span className="text-[10px] font-mono text-emerald-400/80">
                      ⏱️ {Math.floor(displayLine.time / 60)}:
                      {String(Math.floor(displayLine.time % 60)).padStart(2, "0")}.
                      {String(Math.floor((displayLine.time % 1) * 100)).padStart(2, "0")}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-slate-400">
            <Music2 className="w-12 h-12 text-slate-700 mb-3" />
            <h3 className="text-base font-semibold text-slate-200 mb-1">
              Letra no encontrada en este archivo
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mb-4">
              El archivo no contiene letra incrustada ni archivo .lrc en su carpeta. Puedes buscar en línea o ingresar una letra en el editor.
            </p>
            {onFetchOnline && (
              <button
                type="button"
                onClick={onFetchOnline}
                disabled={isLoadingLyrics}
                className="px-4 py-2 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg transition active:scale-95 disabled:opacity-50"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{isLoadingLyrics ? "Buscando..." : "Buscar Letra en Internet"}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
