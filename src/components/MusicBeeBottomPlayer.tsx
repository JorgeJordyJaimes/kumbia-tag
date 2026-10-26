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
  Activity,
} from "lucide-react";
import { usePlayerStore } from "../stores/usePlayerStore";
import { FormatBadge } from "./FormatBadge";

interface MusicBeeBottomPlayerProps {
  onOpenDspModal?: () => void;
  onOpenRenameModal?: () => void;
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export const MusicBeeBottomPlayer: React.FC<MusicBeeBottomPlayerProps> = ({ onOpenDspModal }) => {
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

  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    seek(ratio * duration);
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const remainingTime = Math.max(0, duration - currentTime);
  const isWarningRemainingTime = remainingTime < 30 && duration > 0;

  // Extracción desambiguada de metadatos (Grupo vs. Cantante)
  let title = "";
  let groupName: string | null = null;
  let singerName: string | null = null;
  let albumName: string | null = null;
  let genreName: string | null = null;
  let bpmDisplay: string | null = null;
  let keyDisplay: string | null = null;

  if (currentTrack) {
    title = currentTrack.title || currentTrack.filename;
    const rawArtist = (currentTrack.artist || "").trim();
    const rawAlbumArtist = (currentTrack.album_artist || "").trim();

    if (rawArtist && rawAlbumArtist && rawArtist.toLowerCase() !== rawAlbumArtist.toLowerCase()) {
      groupName = rawArtist;
      singerName = rawAlbumArtist;
    } else if (rawArtist) {
      groupName = rawArtist;
    } else if (rawAlbumArtist) {
      groupName = rawAlbumArtist;
    }

    if (currentTrack.album && currentTrack.album.trim()) {
      albumName = currentTrack.album.trim();
    }
    if (currentTrack.genre && currentTrack.genre.trim()) {
      genreName = currentTrack.genre.trim();
    }
    if (currentTrack.bpm) {
      bpmDisplay = `${currentTrack.bpm.toFixed(1)} BPM`;
    }
    if (currentTrack.initial_key && currentTrack.initial_key.trim()) {
      keyDisplay = currentTrack.initial_key.trim();
    }
  }

  return (
    <footer className="h-16 bg-[#0B0F12] border-t border-white/[0.08] px-3 sm:px-4 flex flex-col justify-between select-none text-xs z-30 shadow-[0_-15px_35px_rgba(0,0,0,0.9)]">
      {/* Barra de progreso de audio con límites resaltados */}
      <div
        ref={progressBarRef}
        onClick={handleSeekClick}
        className="w-full h-2 bg-[#050505] border-y border-emerald-500/30 hover:h-2.5 transition-all cursor-pointer relative group -mt-0.5 shadow-inner"
        title={`${formatTime(currentTime)} / ${formatTime(duration)}`}
      >
        {/* Delimitador de inicio (0:00) */}
        <div
          className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] z-10 pointer-events-none"
          title="Inicio (0:00)"
        />

        {/* Delimitador de final de pista */}
        <div
          className="absolute right-0 top-0 bottom-0 w-1 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] z-10 pointer-events-none"
          title={`Final (${formatTime(duration)})`}
        />

        {/* Barra de progreso con gradiente esmeralda */}
        <div
          style={{ width: `${progressPercent}%` }}
          className="h-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300 relative shadow-[0_0_12px_rgba(52,211,153,0.6)]"
        >
          {/* Scrubber Dot */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-[0_0_10px_#34d399] border-2 border-slate-950 transition-transform group-hover:scale-125" />
        </div>
      </div>

      {/* Renglón Principal de la Consola de Audio */}
      <div className="flex-1 flex items-center justify-between gap-3 py-1 overflow-hidden">
        
        {/* =================================================================== */}
        {/* ZONA IZQUIERDA: TRANSPORTE + VOLUMEN + BARRA NEÓN + TIEMPO + FORMATO + BARRA NEÓN */}
        {/* =================================================================== */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          
          {/* Botón Aleatorio */}
          <button
            type="button"
            onClick={toggleShuffle}
            className={`p-1.5 rounded-md transition-all active:translate-y-[1px] ${
              isShuffle
                ? "text-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-500/30"
                : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
            }`}
            title={isShuffle ? "Aleatorio activado" : "Activar aleatorio"}
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>

          {/* Anterior */}
          <button
            type="button"
            onClick={playPrevious}
            className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/[0.05] transition-all active:translate-y-[1px]"
            title="Anterior"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {/* Botón Play / Pause Joya Maquinado (Mantiene escalado por ser circular aislado) */}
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

          {/* Stop */}
          <button
            type="button"
            onClick={stopTrack}
            className="p-1.5 text-slate-400 hover:text-red-400 rounded-md hover:bg-red-500/10 transition-all active:translate-y-[1px]"
            title="Detener (Stop)"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>

          {/* Siguiente */}
          <button
            type="button"
            onClick={playNext}
            className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/[0.05] transition-all active:translate-y-[1px]"
            title="Siguiente"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {/* Repetir */}
          <button
            type="button"
            onClick={toggleRepeat}
            className={`p-1.5 rounded-md transition-all active:translate-y-[1px] ${
              repeatMode !== "off"
                ? "text-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-500/30"
                : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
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

          {/* Control de Volumen */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#050505] ring-1 ring-white/[0.06] ml-0.5 shadow-inner">
            <button
              type="button"
              onClick={toggleMute}
              className="text-slate-400 hover:text-emerald-300 transition-colors p-0.5"
              title={isMuted ? "Activar sonido" : "Silenciar"}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5 text-red-400" />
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
              className="w-14 sm:w-16 h-1 bg-white/10 accent-emerald-400 rounded-full cursor-pointer hover:bg-white/20 transition-all"
              title={`Volumen: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
            />
          </div>

          {/* 1ª Barra fluorescente separadora */}
          <div
            className="w-[2px] h-5 bg-emerald-400 shadow-[0_0_8px_#34d399,0_0_2px_#ffffff] rounded-full mx-1 flex-shrink-0"
            title="Separador"
          />

          {/* CONTADOR DE TIEMPO CON LÓGICA DINÁMICA DE ALERTA (< 30s) */}
          <div className="flex items-center gap-1 font-mono text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md bg-[#050505] border border-white/[0.08] flex-shrink-0 shadow-inner">
            <span className="text-emerald-300" title="Tiempo transcurrido">
              {formatTime(currentTime)}
            </span>
            <span className="text-white/20">/</span>
            <span
              className={
                isWarningRemainingTime
                  ? "text-red-400 font-mono tabular-nums animate-pulse"
                  : "text-slate-400 font-mono tabular-nums"
              }
              title={
                isWarningRemainingTime
                  ? "Alerta: menos de 30 segundos restantes"
                  : "Tiempo restante (-)"
              }
            >
              -{formatTime(remainingTime)}
            </span>
          </div>

          {/* BADGE DEL FORMATO DE AUDIO (Racionalizado a 3 niveles acústicos) */}
          {currentTrack?.format && (
            <div className="flex-shrink-0">
              <FormatBadge
                format={currentTrack.format}
                bitrateKbps={currentTrack.bitrate_kbps}
                size="xs"
              />
            </div>
          )}

          {/* 2ª Barra fluorescente separadora (después del formato de audio) */}
          <div
            className="w-[2px] h-5 bg-emerald-400 shadow-[0_0_8px_#34d399,0_0_2px_#ffffff] rounded-full mx-1 flex-shrink-0"
            title="Separador"
          />
        </div>

        {/* =================================================================== */}
        {/* ZONA CENTRAL: ARQUITECTURA DE DOS PISOS (h-16 / 64px) */}
        {/* Piso 1: Título • Grupo • Cantante */}
        {/* Piso 2: Álbum • [Badge Género] • BPM • Key */}
        {/* =================================================================== */}
        <div className="flex flex-col justify-center min-w-0 flex-1 px-3 border-x border-white/[0.06] h-full overflow-hidden">
          {currentTrack ? (
            <>
              {/* Piso 1: Identidad Principal */}
              <div className="flex items-center gap-2 truncate text-xs tracking-[-0.015em]">
                <span
                  className="font-sans font-semibold text-slate-50 truncate"
                  title={`Tema: ${title}`}
                >
                  {title}
                </span>

                {groupName && (
                  <>
                    <span className="text-slate-600 select-none flex-shrink-0">•</span>
                    <span
                      className="font-sans font-medium text-emerald-400 truncate"
                      title={`Grupo: ${groupName}`}
                    >
                      {groupName}
                    </span>
                  </>
                )}

                {singerName && (
                  <>
                    <span className="text-slate-600 select-none flex-shrink-0">•</span>
                    <span
                      className="font-sans text-[11px] text-sky-400 truncate"
                      title={`Cantante: ${singerName}`}
                    >
                      🎤 {singerName}
                    </span>
                  </>
                )}
              </div>

              {/* Piso 2: Contexto Técnico y Catalogación */}
              <div className="flex items-center gap-2 truncate mt-0.5">
                {albumName ? (
                  <span
                    className="font-sans text-[11px] text-slate-400 italic truncate"
                    title={`Álbum: ${albumName}`}
                  >
                    {albumName}
                  </span>
                ) : (
                  <span className="font-sans text-[11px] text-slate-500 italic truncate">
                    Sin Álbum
                  </span>
                )}

                {genreName && (
                  <>
                    <span className="text-slate-600 select-none flex-shrink-0">•</span>
                    <span
                      className="rounded px-1.5 py-0.2 bg-purple-400/10 text-purple-300 border border-purple-400/25 font-sans text-[10.5px] font-medium flex-shrink-0"
                      title={`Género: ${genreName}`}
                    >
                      {genreName}
                    </span>
                  </>
                )}

                {bpmDisplay && (
                  <>
                    <span className="text-slate-600 select-none flex-shrink-0">•</span>
                    <button
                      type="button"
                      onClick={onOpenDspModal}
                      className="font-mono text-[10.5px] font-bold tabular-nums text-amber-400 hover:text-amber-300 hover:underline flex-shrink-0"
                      title={`Tempo: ${bpmDisplay} (clic para abrir analizador DSP)`}
                    >
                      {bpmDisplay}
                    </button>
                  </>
                )}

                {keyDisplay && (
                  <>
                    <span className="text-slate-600 select-none flex-shrink-0">•</span>
                    <button
                      type="button"
                      onClick={onOpenDspModal}
                      className="font-mono text-[10.5px] font-bold tabular-nums text-sky-400 hover:text-sky-300 hover:underline flex-shrink-0"
                      title={`Tonalidad Camelot: ${keyDisplay} (clic para abrir analizador DSP)`}
                    >
                      {keyDisplay}
                    </button>
                  </>
                )}

                {!bpmDisplay && !keyDisplay && onOpenDspModal && (
                  <>
                    <span className="text-slate-600 select-none flex-shrink-0">•</span>
                    <button
                      type="button"
                      onClick={onOpenDspModal}
                      className="font-mono text-[10px] text-sky-400/80 hover:text-sky-300 hover:underline flex items-center gap-1 flex-shrink-0"
                      title="Analizar BPM y Tonalidad de esta pista"
                    >
                      <Activity className="w-3 h-3 text-sky-400" />
                      <span>Analizar DSP</span>
                    </button>
                  </>
                )}
              </div>
            </>
          ) : (
            <span className="text-slate-500 text-xs italic">
              Sin pista en reproducción. Haz doble clic en una canción para reproducir.
            </span>
          )}
        </div>

        {/* =================================================================== */}
        {/* ZONA DERECHA: 5 ESTRELLAS DORADAS RESALTADAS (Navegación redundante eliminada) */}
        {/* =================================================================== */}
        <div className="flex items-center gap-2 flex-shrink-0 justify-end">
          {currentTrack && (
            <div className="flex items-center gap-0.5 bg-[#050505] px-2 py-1 rounded-md border border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.15)] flex-shrink-0">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(rating === star ? 0 : star)}
                  className="p-0.5 hover:scale-125 transition-transform"
                  title={`Calificación: ${star} estrellas`}
                >
                  <Star
                    className={`w-3.5 h-3.5 transition-all ${
                      star <= rating
                        ? "fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.7)]"
                        : "fill-transparent text-amber-400/70 hover:text-amber-300"
                    }`}
                    strokeWidth={1.8}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

      </div>
    </footer>
  );
};
