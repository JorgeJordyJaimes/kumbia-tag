import React, { useRef } from "react";
import {
  Play,
  Pause,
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
    <footer className="h-16 bg-[#121c21] border-t border-studio-border px-3 flex flex-col justify-between select-none text-xs z-30 shadow-2xl">
      {/* Top Scrubbable Progress Line */}
      <div
        ref={progressBarRef}
        onClick={handleSeekClick}
        className="w-full h-1.5 bg-[#091317] hover:h-2.5 transition-all cursor-pointer relative group -mt-0.5"
        title={`${formatTime(currentTime)} / ${formatTime(duration)}`}
      >
        <div
          style={{ width: `${progressPercent}%` }}
          className="h-full bg-gradient-to-r from-emerald-600 via-teal-400 to-emerald-300 relative rounded-r"
        >
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white rounded-full shadow opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>

      {/* Main Controls Row */}
      <div className="flex-1 flex items-center justify-between gap-3 py-1">
        {/* Left: Playback Controls & Volume */}
        <div className="flex items-center gap-2 min-w-[210px]">
          <button
            type="button"
            onClick={playPrevious}
            className="p-1 text-slate-300 hover:text-white transition-colors"
            title="Anterior (o reiniciar tema)"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            className="w-8 h-8 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center transition-all shadow-md active:scale-95"
            title={isPlaying ? "Pausar (Espacio)" : "Reproducir (Espacio)"}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-slate-950" />
            ) : (
              <Play className="w-4 h-4 fill-slate-950 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={playNext}
            className="p-1 text-slate-300 hover:text-white transition-colors"
            title="Siguiente"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {/* Volume Control */}
          <div className="flex items-center gap-1.5 ml-2">
            <button
              type="button"
              onClick={toggleMute}
              className="text-slate-400 hover:text-teal-300 transition-colors p-0.5"
              title={isMuted ? "Activar sonido" : "Silenciar"}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-16 h-1 bg-slate-700 accent-emerald-400 rounded cursor-pointer"
              title={`Volumen: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
            />
          </div>
        </div>

        {/* Center: Track info, Rating, Audio Visualizer, Time */}
        <div className="flex-1 flex flex-col items-center justify-center max-w-xl px-2 overflow-hidden">
          {/* Top Line: Stars + Artist - Title */}
          <div className="flex items-center gap-2 overflow-hidden w-full justify-center">
            {/* 5-Star Interactive Rating (as in MusicBee) */}
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(rating === star ? 0 : star)}
                  className="p-0.5 hover:scale-110 transition-transform"
                  title={`Calificación: ${star} estrellas`}
                >
                  <Star
                    className={`w-3 h-3 ${
                      star <= rating
                        ? "text-amber-400 fill-amber-400"
                        : "text-slate-600 hover:text-amber-300"
                    }`}
                  />
                </button>
              ))}
            </div>

            {/* Track Info */}
            <div className="truncate text-center">
              {currentTrack ? (
                <span className="font-semibold text-slate-100 text-xs">
                  {currentTrack.artist || "Artista Desconocido"}
                  <span className="text-emerald-400 font-normal mx-1.5">-</span>
                  <span className="text-teal-200">{currentTrack.title || currentTrack.filename}</span>
                </span>
              ) : (
                <span className="text-slate-500 text-[11px] italic">
                  Ninguna pista en reproducción. Haz doble clic en una canción para reproducir.
                </span>
              )}
            </div>
          </div>

          {/* Bottom Line: Real-Time Spectrum Visualizer + Time */}
          <div className="flex items-center gap-3 mt-0.5">
            <SpectrumVisualizer
              className="w-40 h-3.5 opacity-90"
              barCount={30}
              barWidth={2}
              gap={1.5}
            />

            <span className="font-mono text-[11px] text-teal-300/80">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right: Quick Batch Actions & Full Player / Queue Toggle */}
        <div className="flex items-center gap-2 min-w-[210px] justify-end">
          {/* Shuffle & Repeat Toggles */}
          <button
            type="button"
            onClick={toggleShuffle}
            className={`p-1 transition-colors ${
              isShuffle ? "text-emerald-400" : "text-slate-400 hover:text-white"
            }`}
            title={isShuffle ? "Aleatorio activado" : "Activar aleatorio"}
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleRepeat}
            className={`p-1 transition-colors ${
              repeatMode !== "off" ? "text-emerald-400" : "text-slate-400 hover:text-white"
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

          <div className="h-4 w-px bg-studio-border/60 mx-1" />

          {/* Quick Batch Actions (DSP & Renamer) */}
          <button
            type="button"
            onClick={onOpenDspModal}
            disabled={targetCount === 0}
            className="px-2 py-1 bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/30 rounded text-[11px] flex items-center gap-1 transition disabled:opacity-40"
            title="Analizar BPM y Key"
          >
            <Activity className="w-3 h-3 text-emerald-400" />
            BPM ({targetCount})
          </button>

          <button
            type="button"
            onClick={onOpenRenameModal}
            disabled={targetCount === 0}
            className="px-2 py-1 bg-sky-950/60 hover:bg-sky-900/80 text-sky-300 border border-sky-500/30 rounded text-[11px] flex items-center gap-1 transition disabled:opacity-40"
            title="Renombrar archivos por plantilla"
          >
            <FileEdit className="w-3 h-3 text-sky-400" />
            Renombrar
          </button>

          {/* Expand to Full "Reproductor" Tab */}
          <button
            type="button"
            onClick={() => setActiveTab(activeTab === "player" ? "editor" : "player")}
            className={`p-1.5 rounded transition-all flex items-center gap-1 ${
              activeTab === "player"
                ? "bg-emerald-600 text-slate-950 shadow"
                : "text-slate-400 hover:text-white hover:bg-studio-card"
            }`}
            title={activeTab === "player" ? "Volver a la vista anterior" : "Abrir vista completa del Reproductor (letras y visualizador)"}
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
