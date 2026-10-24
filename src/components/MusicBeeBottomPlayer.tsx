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
} from "lucide-react";
import { usePlayerStore } from "../stores/usePlayerStore";
import { useNavigationStore } from "../stores/useNavigationStore";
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

export const MusicBeeBottomPlayer: React.FC<MusicBeeBottomPlayerProps> = () => {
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

  // Cadena horizontal de metadatos ordenados: Tema * Grupo * Album * Cantante * Genero * BPM
  const metadataItems: React.ReactNode[] = [];

  if (currentTrack) {
    // 1. TEMA (Negrita color blanco)
    const title = currentTrack.title || currentTrack.filename;
    if (title) {
      metadataItems.push(
        <span
          key="meta-title"
          className="text-sm font-black text-white tracking-tight flex-shrink-0 truncate max-w-[280px]"
          title={`Tema: ${title}`}
        >
          {title}
        </span>
      );
    }

    // Identificación de Grupo vs Cantante
    const rawArtist = (currentTrack.artist || "").trim();
    const rawAlbumArtist = (currentTrack.album_artist || "").trim();
    let groupName: string | null = null;
    let singerName: string | null = null;

    if (rawArtist && rawAlbumArtist && rawArtist.toLowerCase() !== rawAlbumArtist.toLowerCase()) {
      groupName = rawArtist;
      singerName = rawAlbumArtist;
    } else if (rawArtist) {
      groupName = rawArtist;
    } else if (rawAlbumArtist) {
      groupName = rawAlbumArtist;
    }

    // 2. GRUPO (Verde fluorescente brillante)
    if (groupName) {
      metadataItems.push(
        <span
          key="meta-group"
          className="text-xs sm:text-sm font-bold text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.35)] flex-shrink-0 truncate max-w-[220px]"
          title={`Grupo: ${groupName}`}
        >
          {groupName}
        </span>
      );
    }

    // 3. ÁLBUM (Sin formato recargado, texto limpio en cursiva suave)
    if (currentTrack.album && currentTrack.album.trim()) {
      metadataItems.push(
        <span
          key="meta-album"
          className="text-xs text-slate-300 font-normal italic flex-shrink-0 truncate max-w-[220px]"
          title={`Álbum: ${currentTrack.album}`}
        >
          {currentTrack.album}
        </span>
      );
    }

    // 4. CANTANTE (Cyan satinado con distintivo)
    if (singerName) {
      metadataItems.push(
        <span
          key="meta-singer"
          className="text-xs font-semibold text-sky-300 tracking-wide flex-shrink-0 truncate max-w-[200px]"
          title={`Cantante: ${singerName}`}
        >
          🎤 {singerName}
        </span>
      );
    }

    // 5. GÉNERO (Píldora violeta/fucsia con tipografía mono técnica)
    if (currentTrack.genre && currentTrack.genre.trim()) {
      metadataItems.push(
        <span
          key="meta-genre"
          className="text-[11px] font-mono font-medium text-fuchsia-300 bg-fuchsia-950/40 border border-fuchsia-500/30 px-1.5 py-0.5 rounded flex-shrink-0 uppercase tracking-wider"
          title={`Género: ${currentTrack.genre}`}
        >
          {currentTrack.genre}
        </span>
      );
    }

    // 6. BPM (Ámbar dorado técnico)
    if (currentTrack.bpm) {
      metadataItems.push(
        <span
          key="meta-bpm"
          className="text-[11px] font-mono font-bold text-amber-300 bg-amber-950/40 border border-amber-500/30 px-1.5 py-0.5 rounded flex-shrink-0"
          title={`BPM: ${currentTrack.bpm.toFixed(0)}`}
        >
          {currentTrack.bpm.toFixed(0)} BPM
        </span>
      );
    }
  }

  return (
    <footer className="h-16 bg-[#070a0e]/95 backdrop-blur-2xl border-t border-white/[0.08] px-3 sm:px-4 flex flex-col justify-between select-none text-xs z-30 shadow-[0_-15px_35px_rgba(0,0,0,0.9)]">
      {/* Barra de progreso de audio con límites resaltados */}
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
            className={`p-1.5 rounded-lg transition-all active:scale-[0.92] ${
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
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.05] transition-all active:scale-[0.92]"
            title="Anterior"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {/* Botón Play / Pause Joya Maquinado */}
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
            className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-all active:scale-[0.92]"
            title="Detener (Stop)"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>

          {/* Siguiente */}
          <button
            type="button"
            onClick={playNext}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.05] transition-all active:scale-[0.92]"
            title="Siguiente"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {/* Repetir */}
          <button
            type="button"
            onClick={toggleRepeat}
            className={`p-1.5 rounded-lg transition-all active:scale-[0.92] ${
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
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/40 ring-1 ring-white/[0.06] ml-0.5">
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
              className="w-14 sm:w-16 h-1 bg-white/10 accent-emerald-400 rounded-full cursor-pointer hover:bg-white/20 transition-all"
              title={`Volumen: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
            />
          </div>

          {/* 1ª Barra fluorescente separadora */}
          <div
            className="w-[2.5px] h-5 bg-emerald-400 shadow-[0_0_10px_#34d399,0_0_3px_#ffffff] rounded-full mx-1 flex-shrink-0"
            title="Separador"
          />

          {/* CONTADOR DE TIEMPO: TRANSCURRIDO Y LO QUE QUEDA */}
          <div className="flex items-center gap-1 font-mono text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-lg bg-black/50 border border-white/[0.08] flex-shrink-0 shadow-inner">
            <span className="text-emerald-300" title="Tiempo transcurrido">
              {formatTime(currentTime)}
            </span>
            <span className="text-emerald-500/40">/</span>
            <span className="text-slate-400" title="Tiempo restante (-)">
              -{formatTime(remainingTime)}
            </span>
          </div>

          {/* BADGE DEL FORMATO DE AUDIO */}
          {currentTrack?.format && (
            <div className="flex-shrink-0">
              <FormatBadge format={currentTrack.format} size="xs" />
            </div>
          )}

          {/* 2ª Barra fluorescente separadora (después del formato de audio) */}
          <div
            className="w-[2.5px] h-5 bg-emerald-400 shadow-[0_0_10px_#34d399,0_0_3px_#ffffff] rounded-full mx-1 flex-shrink-0"
            title="Separador"
          />
        </div>

        {/* =================================================================== */}
        {/* ZONA CENTRAL: CADENA HORIZONTAL DE INFORMACIÓN (Tema * Grupo * Album * Cantante * Genero * BPM) */}
        {/* =================================================================== */}
        <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 px-1 scroll-smooth">
          {metadataItems.length > 0 ? (
            metadataItems.map((item, idx) => (
              <React.Fragment key={`meta-frag-${idx}`}>
                {idx > 0 && (
                  <span className="text-slate-600 font-black text-xs select-none flex-shrink-0">
                    •
                  </span>
                )}
                {item}
              </React.Fragment>
            ))
          ) : (
            <span className="text-slate-500 text-xs italic">
              Sin pista en reproducción. Haz doble clic en una canción para reproducir.
            </span>
          )}
        </div>

        {/* =================================================================== */}
        {/* ZONA DERECHA: 5 ESTRELLAS DORADAS RESALTADAS + BOTÓN VOLVER AL EDITOR */}
        {/* =================================================================== */}
        <div className="flex items-center gap-2.5 flex-shrink-0 justify-end">
          
          {/* Calificación de 5 Estrellas con marco dorado que resalta */}
          {currentTrack && (
            <div className="flex items-center gap-0.5 bg-black/60 px-2 py-1 rounded-lg border border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.15)] flex-shrink-0">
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

          {/* Botón Volver al Editor / Reproductor */}
          <button
            type="button"
            onClick={() => setActiveTab(activeTab === "player" ? "editor" : "player")}
            className={`px-3 py-1.5 rounded-xl border transition-all active:scale-[0.95] flex items-center gap-2 text-xs font-bold shadow-md ${
              activeTab === "player"
                ? "bg-white/[0.08] hover:bg-white/[0.14] border-white/20 text-white"
                : "bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300"
            }`}
            title={
              activeTab === "player"
                ? "Volver a la vista del Editor"
                : "Abrir vista del Reproductor"
            }
          >
            {activeTab === "player" ? (
              <>
                <ListMusic className="w-3.5 h-3.5 text-emerald-400" />
                <span>Volver al Editor</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Reproductor</span>
              </>
            )}
          </button>
        </div>

      </div>
    </footer>
  );
};
