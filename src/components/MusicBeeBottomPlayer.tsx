import React, { useRef } from "react";
import {
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Repeat,
  Repeat1,
  Shuffle,
  Star,
  Maximize2,
  ListMusic,
  Activity,
  FileEdit,
} from "lucide-react";
import { usePlayerStore } from "../stores/usePlayerStore";
import { useNavigationStore } from "../stores/useNavigationStore";
import { useLibraryStore } from "../stores/useLibraryStore";
import { SpectrumVisualizer } from "./SpectrumVisualizer";
import { FormatBadge } from "./FormatBadge";

interface MusicBeeBottomPlayerProps {
  onOpenDspModal: () => void;
  onOpenRenameModal: () => void;
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export const MusicBeeBottomPlayer: React.FC<MusicBeeBottomPlayerProps> = ({
  onOpenDspModal,
  onOpenRenameModal,
}) => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    rating,
    isShuffle,
    repeatMode,
    togglePlay,
    stopTrack,
    playNext,
    playPrevious,
    seek,
    setVolume,
    toggleMute,
    setRating,
    toggleShuffle,
    toggleRepeat,
  } = usePlayerStore();

  const { activeTab, setActiveTab } = useNavigationStore();
  const { tracks, selectedPaths } = useLibraryStore();
  const targetCount = selectedPaths.size > 0 ? selectedPaths.size : tracks.length;

  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    seek(ratio * duration);
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <footer className="h-16 bg-[#070a0e]/95 backdrop-blur-2xl border-t border-white/[0.08] px-4 flex flex-col justify-between select-none text-xs z-30 shadow-[0_-15px_35px_rgba(0,0,0,0.9)]">
      {/* Top Scrubbable Progress Line with Delimited Colored Bounds */}
      <div
        ref={progressBarRef}
        onClick={handleSeekClick}
        className="w-full h-2 bg-[#0a1017] border-y border-emerald-500/30 hover:h-2.5 transition-all cursor-pointer relative group -mt-0.5 shadow-inner"
        title={`${formatTime(currentTime)} / ${formatTime(duration)}`}
      >
        {/* Delimitador de inicio (0:00) */}
        <div
          className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] z-10 pointer-events-none"
          title="Inicio (0:00)"
        />

        {/* Delimitador de final de pista (100%) */}
        <div
          className="absolute right-0 top-0 bottom-0 w-1 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] z-10 pointer-events-none"
          title={`Final (${formatTime(duration)})`}
        />

        {/* Barra de progreso de audio con gradiente vivo */}
        <div
          style={{ width: `${progressPercent}%` }}
          className="h-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300 relative shadow-[0_0_12px_rgba(52,211,153,0.6)]"
        >
          {/* Cabezal de reproducción (Scrubber Dot) */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-[0_0_10px_#34d399] border-2 border-slate-950 transition-transform group-hover:scale-125" />
        </div>
      </div>

      {/* Main Controls Console Row */}
      <div className="flex-1 flex items-center justify-between gap-4 py-1">
        {/* Left: Transport Controls & Volume */}
        <div className="flex items-center gap-2.5 min-w-[220px]">
          {/* Skip Previous */}
          <button
            type="button"
            onClick={playPrevious}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.05] transition-all active:scale-[0.92]"
            title="Anterior (o reiniciar tema)"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {/* Machined Circular Jewel Play Button */}
          <button
            type="button"
            onClick={togglePlay}
            className="w-9 h-9 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-slate-950 flex items-center justify-center transition-all shadow-[0_2px_12px_rgba(52,211,153,0.4),inset_0_1px_0_rgba(255,255,255,0.45)] active:scale-[0.92]"
            title={isPlaying ? "Pausar (Espacio)" : "Reproducir (Espacio)"}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-slate-950 text-slate-950" />
            ) : (
              <Play className="w-4 h-4 fill-slate-950 text-slate-950 ml-0.5" />
            )}
          </button>

          {/* Stop Button */}
          <button
            type="button"
            onClick={stopTrack}
            className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-all active:scale-[0.92]"
            title="Detener (Stop)"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>

          {/* Skip Next */}
          <button
            type="button"
            onClick={playNext}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.05] transition-all active:scale-[0.92]"
            title="Siguiente"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {/* Volume Control Slot */}
          <div className="flex items-center gap-2 ml-1 px-2 py-1 rounded-lg bg-black/40 ring-1 ring-white/[0.06]">
            <button
              type="button"
              onClick={toggleMute}
              className="text-slate-400 hover:text-emerald-300 transition-colors p-0.5"
              title={isMuted ? "Activar sonido" : "Silenciar"}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-16 h-1 bg-white/10 accent-emerald-400 rounded-full cursor-pointer hover:bg-white/20 transition-all"
              title={`Volumen: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
            />
          </div>
        </div>

        {/* Center: Track Details, 5-Star Jewel Rating, Visualizer & Timestamp */}
        <div className="flex-1 flex flex-col items-center justify-center max-w-xl px-2 overflow-hidden">
          {/* Top Line: Stars + Track Title & Artist */}
          <div className="flex items-center gap-2.5 overflow-hidden w-full justify-center">
            {/* 5-Star Interactive Rating */}
            <div className="flex items-center gap-0.5 bg-black/40 px-1.5 py-0.5 rounded-md ring-1 ring-white/[0.06]">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(rating === star ? 0 : star)}
                  className="p-0.5 hover:scale-125 transition-transform"
                  title={`Calificación: ${star} estrellas`}
                >
                  <Star
                    className={`w-3 h-3 ${
                      star <= rating
                        ? "text-amber-400 fill-amber-400 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]"
                        : "text-slate-600 hover:text-amber-300"
                    }`}
                  />
                </button>
              ))}
            </div>

            {/* Track Info */}
            <div className="truncate text-center">
              {currentTrack ? (
                <span className="font-medium text-slate-100 text-xs">
                  <span className="text-white font-semibold">{currentTrack.artist || "Artista Desconocido"}</span>
                  <span className="text-emerald-400 font-normal mx-1.5">•</span>
                  <span className="text-slate-200">{currentTrack.title || currentTrack.filename}</span>
                </span>
              ) : (
                <span className="text-slate-500 text-[11px] italic">
                  Ninguna pista en reproducción. Haz doble clic en una canción para reproducir.
                </span>
              )}
            </div>
          </div>

          {/* Bottom Line: Real-Time Spectrum Visualizer + Time + Audio Format */}
          <div className="flex items-center gap-2.5 mt-0.5">
            <SpectrumVisualizer
              className="w-40 h-3.5 opacity-90"
              barCount={32}
              barWidth={2}
              gap={1.5}
            />

            <span className="font-mono text-[11px] text-emerald-300/80 font-medium tracking-wider tabular-nums">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            {currentTrack?.format && (
              <FormatBadge format={currentTrack.format} size="xs" />
            )}
          </div>
        </div>

        {/* Right: Quick Tools (DSP & Renamer) + Mode Toggles + Expand */}
        <div className="flex items-center gap-2 min-w-[220px] justify-end">
          {/* Shuffle & Repeat Toggles */}
          <button
            type="button"
            onClick={toggleShuffle}
            className={`p-1.5 rounded-lg transition-all active:scale-[0.92] ${
              isShuffle ? "text-emerald-400 bg-emerald-500/10 ring-1 ring-emerald-500/30" : "text-slate-400 hover:text-white"
            }`}
            title={isShuffle ? "Aleatorio activado" : "Activar aleatorio"}
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleRepeat}
            className={`p-1.5 rounded-lg transition-all active:scale-[0.92] ${
              repeatMode !== "off" ? "text-emerald-400 bg-emerald-500/10 ring-1 ring-emerald-500/30" : "text-slate-400 hover:text-white"
            }`}
            title={
              repeatMode === "one"
                ? "Repetir una canción"
                : repeatMode === "all"
                ? "Repetir toda la lista"
                : "Activar repetición"
            }
          >
            {repeatMode === "one" ? (
              <Repeat1 className="w-3.5 h-3.5" />
            ) : (
              <Repeat className="w-3.5 h-3.5" />
            )}
          </button>

          <div className="h-4 w-px bg-white/[0.08] mx-1" />

          {/* Botón BPM DSP */}
          <button
            type="button"
            onClick={onOpenDspModal}
            disabled={targetCount === 0}
            className="px-2.5 py-1 bg-gradient-to-b from-[#111c19] to-[#0a1210] hover:from-[#182a25] hover:to-[#0f1b17] text-emerald-300 ring-1 ring-emerald-500/30 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all disabled:opacity-30 active:scale-[0.95]"
            title="Analizar BPM y Key armónico"
          >
            <Activity className="w-3 h-3 text-emerald-400" />
            <span>BPM ({targetCount})</span>
          </button>

          {/* Botón Renombrar */}
          <button
            type="button"
            onClick={onOpenRenameModal}
            disabled={targetCount === 0}
            className="px-2.5 py-1 bg-gradient-to-b from-[#101b24] to-[#091016] hover:from-[#162733] hover:to-[#0e1922] text-sky-300 ring-1 ring-sky-500/30 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all disabled:opacity-30 active:scale-[0.95]"
            title="Renombrar archivos por plantilla"
          >
            <FileEdit className="w-3 h-3 text-sky-400" />
            <span>Renombrar</span>
          </button>

          {/* Expand to Full "Reproductor" Tab */}
          <button
            type="button"
            onClick={() => setActiveTab(activeTab === "player" ? "editor" : "player")}
            className={`p-1.5 rounded-lg transition-all active:scale-[0.92] ${
              activeTab === "player"
                ? "bg-emerald-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(52,211,153,0.5)]"
                : "text-slate-400 hover:text-white hover:bg-white/[0.06] ring-1 ring-white/[0.08]"
            }`}
            title={activeTab === "player" ? "Volver a la vista de edición" : "Abrir vista completa del Reproductor (vinilo y letras)"}
          >
            {activeTab === "player" ? (
              <ListMusic className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>
        </div>
      </div>
    </footer>
  );
};
