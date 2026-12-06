import React, { useRef, useState, useEffect } from "react";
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
  Disc,
  Maximize2,
  SlidersHorizontal,
  Mic2,
  Users,
  Music2,
  KeyRound,
  Zap,
} from "lucide-react";
import { usePlayerStore } from "../stores/usePlayerStore";
import { useNavigationStore } from "../stores/useNavigationStore";
import { useEqualizerStore } from "../stores/useEqualizerStore";
import { useSettingsStore } from "../stores/useSettingsStore";
import { FormatBadge } from "./FormatBadge";
import { getCachedCoverSync, getTrackCoverBase64 } from "../services/coverCache";
import { splitMultiValue } from "../lib/multiValue";
import type { GroupByField } from "../types/explorer";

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
    setViewMode,
  } = usePlayerStore();

  const { setIsOpen: setIsEqOpen, isEnabled: isEqEnabled } = useEqualizerStore();
  const { setActiveTab, openExplorerGroupedBy } = useNavigationStore();
  const { densityMode } = useSettingsStore();
  const isLaptop = densityMode === "laptop";
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  // Cover image thumbnail state
  const [coverBase64, setCoverBase64] = useState<string | null>(null);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPosition, setHoverPosition] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    if (currentTrack) {
      if (currentTrack.cover_base64) {
        setCoverBase64(currentTrack.cover_base64);
        return;
      }
      const cached = getCachedCoverSync(currentTrack.path);
      if (cached) {
        setCoverBase64(cached);
        return;
      }
      if (currentTrack.has_cover) {
        (async () => {
          try {
            const b64 = await getTrackCoverBase64(currentTrack.path);
            if (!cancelled && b64) {
              setCoverBase64(b64);
            }
          } catch {
            if (!cancelled) setCoverBase64(null);
          }
        })();
        return () => {
          cancelled = true;
        };
      }
      setCoverBase64(null);
    } else {
      setCoverBase64(null);
    }
  }, [currentTrack?.path, currentTrack?.cover_base64, currentTrack?.has_cover]);

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    seek(ratio * duration);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    setHoverTime(ratio * duration);
    setHoverPosition(clickX);
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const remainingTime = Math.max(0, duration - currentTime);
  const isWarningRemainingTime = remainingTime < 30 && duration > 0;

  // Extracción desambiguada de metadatos (Grupo vs. Cantante)
  let title = "";
  let groupName: string | null = null;
  let groupField: "artist" | "album_artist" = "artist";
  let singerName: string | null = null;
  let albumName: string | null = null;
  let genreName: string | null = null;
  let bpmValue: string | null = null;
  let bpmDisplay: string | null = null;
  let keyDisplay: string | null = null;
  let energyValue: number | null = null;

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
      groupField = "album_artist";
    }

    if (currentTrack.album && currentTrack.album.trim()) {
      albumName = currentTrack.album.trim();
    }
    if (currentTrack.genre && currentTrack.genre.trim()) {
      genreName = currentTrack.genre.trim();
    }
    if (currentTrack.bpm) {
      bpmValue = currentTrack.bpm.toFixed(1);
      bpmDisplay = `${bpmValue} BPM`;
    }
    if (currentTrack.initial_key && currentTrack.initial_key.trim()) {
      keyDisplay = currentTrack.initial_key.trim();
    }
    if (
      typeof currentTrack.energy_level === "number" &&
      currentTrack.energy_level >= 1 &&
      currentTrack.energy_level <= 10
    ) {
      energyValue = currentTrack.energy_level;
    }
  }

  // El Explorador agrupa por valores individuales; si el campo trae varios
  // separados por `;`, el clic navega al primero.
  const firstValue = (value: string | null): string | null =>
    value ? splitMultiValue(value)[0] ?? value : null;
  const groupTarget = firstValue(groupName);
  const singerTarget = firstValue(singerName);
  const genreTarget = firstValue(genreName);

  const openMetadata = (field: GroupByField, value: string | null) => {
    if (!value) return;
    openExplorerGroupedBy(field, value);
  };

  const coverSrc = coverBase64
    ? coverBase64.startsWith("data:")
      ? coverBase64
      : `data:image/jpeg;base64,${coverBase64}`
    : null;

  return (
    <footer className="h-16 bg-white dark:bg-[#0B0F12] border-t border-slate-200 dark:border-white/[0.08] px-3 sm:px-4 flex flex-col justify-between select-none text-xs z-30 shadow-[0_-8px_25px_rgba(0,0,0,0.15)] dark:shadow-[0_-15px_35px_rgba(0,0,0,0.9)]">
      {/* Barra de progreso de audio estilizada (Línea fina que se ensancha al hover) */}
      <div
        ref={progressBarRef}
        onClick={handleSeekClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverTime(null)}
        className="w-full h-1.5 hover:h-2 bg-slate-200 dark:bg-[#050505] transition-all cursor-pointer relative group -mt-0.5 shadow-inner"
        title={`${formatTime(currentTime)} / ${formatTime(duration)}`}
      >
        {/* Barra de progreso con relleno esmeralda elegante */}
        <div
          style={{ width: `${progressPercent}%` }}
          className="h-full bg-emerald-500 relative transition-all"
        >
          {/* Scrubber Dot visible solo en hover */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white rounded-full shadow-md border border-slate-900 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* Tooltip de tiempo al pasar el mouse por encima */}
        {hoverTime !== null && (
          <div
            style={{ left: `${hoverPosition}px`, color: "#ffffff" }}
            className="absolute bottom-3 -translate-x-1/2 px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[10.5px] font-bold pointer-events-none shadow-md border border-slate-700/80 dark:border-white/25 whitespace-nowrap z-50 timeline-tooltip"
          >
            {formatTime(hoverTime)}
          </div>
        )}
      </div>

      {/* Renglón Principal de la Consola de Audio */}
      <div className="flex-1 flex items-center justify-between gap-2.5 py-1 overflow-hidden">
        
        {/* =================================================================== */}
        {/* ZONA IZQUIERDA: MINIATURA DE CARÁTULA + TRANSPORTE + VOLUMEN + TIEMPO */}
        {/* =================================================================== */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          
          {/* Miniatura de Carátula 42×42 con Clic para ir al Reproductor */}
          <div
            onClick={() => setActiveTab("player")}
            className="group relative w-10 h-10 rounded-md overflow-hidden bg-slate-100 dark:bg-black/60 border border-slate-200 dark:border-white/[0.1] shadow-sm cursor-pointer flex-shrink-0 flex items-center justify-center transition active:translate-y-[1px]"
            title="Clic para abrir el Reproductor inmersivo"
          >
            {coverSrc ? (
              <img
                src={coverSrc}
                alt="Carátula"
                className="w-full h-full object-cover transition-transform group-hover:scale-105"
              />
            ) : (
              <Disc className={`w-5 h-5 text-slate-400 group-hover:text-emerald-400 transition-colors ${isPlaying ? "animate-spin-slow" : ""}`} />
            )}
            {/* Overlay sutil de hover */}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Maximize2 className="w-3.5 h-3.5 text-white" />
            </div>
          </div>

          {/* Separador fino */}
          <div className="h-5 w-[1px] bg-slate-200 dark:bg-white/[0.08] mx-0.5" />

          {/* Botón Aleatorio */}
          <button
            type="button"
            onClick={toggleShuffle}
            className={`p-1.5 rounded-md transition active:translate-y-[1px] ${
              isShuffle
                ? "text-emerald-500 dark:text-emerald-400 bg-emerald-500/15"
                : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
            }`}
            title={isShuffle ? "Aleatorio activado" : "Activar aleatorio"}
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>

          {/* Anterior */}
          <button
            type="button"
            onClick={playPrevious}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-md transition active:translate-y-[1px]"
            title="Anterior"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {/* Botón Play / Pause Joya Maquinado */}
          <button
            type="button"
            onClick={togglePlay}
            className="w-8 h-8 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center transition shadow-sm active:scale-95"
            title={isPlaying ? "Pausar (Espacio)" : "Reproducir (Espacio)"}
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-slate-950 text-slate-950 ml-0.5" />
            )}
          </button>

          {/* Stop */}
          <button
            type="button"
            onClick={stopTrack}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-red-500 rounded-md transition active:translate-y-[1px]"
            title="Detener (Stop)"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>

          {/* Siguiente */}
          <button
            type="button"
            onClick={playNext}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-md transition active:translate-y-[1px]"
            title="Siguiente"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {/* Repetir */}
          <button
            type="button"
            onClick={toggleRepeat}
            className={`p-1.5 rounded-md transition active:translate-y-[1px] ${
              repeatMode !== "off"
                ? "text-emerald-500 dark:text-emerald-400 bg-emerald-500/15"
                : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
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
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-100 dark:bg-[#050505] border border-slate-200 dark:border-white/[0.06] shadow-inner">
            <button
              type="button"
              onClick={toggleMute}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-emerald-300 transition-colors p-0.5"
              title={isMuted ? "Activar sonido" : "Silenciar"}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5 text-red-500" />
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
              className="w-12 sm:w-16 h-1 bg-slate-300 dark:bg-white/10 accent-emerald-500 rounded-full cursor-pointer transition-all"
              title={`Volumen: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
            />
          </div>

          {/* Botón Ecualizador de 20 Bandas AIMP */}
          <button
            type="button"
            onClick={() => setIsEqOpen(true)}
            className={`px-1.5 py-1 rounded-md transition active:translate-y-[1px] flex items-center gap-1 border ${
              isEqEnabled
                ? "bg-amber-500/15 text-amber-500 dark:text-amber-400 border-amber-500/40 shadow-[0_0_8px_rgba(245,158,11,0.25)]"
                : "bg-transparent text-slate-400 hover:text-slate-700 dark:hover:text-white border-transparent"
            }`}
            title="Abrir Ecualizador de 20 bandas (AIMP)"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="text-[10px] font-mono font-bold tracking-tight">EQ</span>
          </button>

          {/* Separador fino */}
          <div className="h-5 w-[1px] bg-slate-200 dark:bg-white/[0.08] mx-0.5" />

          {/* CONTADOR DE TIEMPO CON LÓGICA DE ALERTA SERENA (< 30s sin parpadeo agresivo) */}
          <div className="flex items-center gap-1 font-mono text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#050505] border border-slate-200 dark:border-white/[0.08] flex-shrink-0 shadow-inner">
            <span className="text-emerald-600 dark:text-emerald-400" title="Tiempo transcurrido">
              {formatTime(currentTime)}
            </span>
            <span className="text-slate-400 dark:text-white/20">/</span>
            <span
              className={
                isWarningRemainingTime
                  ? "text-red-500 font-bold"
                  : "text-slate-500 dark:text-slate-400"
              }
              title={
                isWarningRemainingTime
                  ? "Atención: menos de 30 segundos restantes"
                  : "Tiempo restante (-)"
              }
            >
              -{formatTime(remainingTime)}
            </span>
          </div>

          {/* BADGE DEL FORMATO DE AUDIO */}
          {currentTrack?.format && (
            <div className="flex-shrink-0">
              <FormatBadge
                format={currentTrack.format}
                bitrateKbps={currentTrack.bitrate_kbps}
                size="xs"
              />
            </div>
          )}
        </div>

        {/* =================================================================== */}
        {/* ZONA CENTRAL: ARQUITECTURA DE DOS PISOS (h-16 / 64px) */}
        {/* Piso 1: Título • Grupo • Cantante */}
        {/* Piso 2: Álbum • [Badge Género] • BPM • Key */}
        {/* =================================================================== */}
        <div className="flex flex-col justify-center min-w-0 flex-1 px-3 sm:px-4 border-x border-slate-200 dark:border-white/[0.06] h-full overflow-hidden">
          {currentTrack ? (
            <div className={`flex flex-col justify-center ${isLaptop ? "gap-1" : "gap-1.5"} min-w-0 overflow-hidden`}>
              {/* Piso 1: Identidad Principal */}
              <div className={`flex items-center ${isLaptop ? "gap-2.5 sm:gap-3" : "gap-3 sm:gap-3.5"} min-w-0 overflow-hidden text-xs`}>
                <span
                  className="font-sans font-semibold text-slate-900 dark:text-slate-100 truncate flex-shrink-0 max-w-[280px] sm:max-w-[420px]"
                  title={`Tema: ${title}`}
                >
                  {title}
                </span>

                {groupName && (
                  <>
                    <span className="text-slate-400/60 dark:text-white/20 select-none flex-shrink-0 text-[10px]">•</span>
                    <button
                      type="button"
                      onClick={() => openMetadata(groupField, groupTarget)}
                      className="inline-flex min-w-0 max-w-[220px] sm:max-w-[340px] items-center gap-1 rounded px-1 -mx-1 font-sans font-medium text-emerald-600 dark:text-emerald-400 cursor-pointer transition-colors hover:bg-emerald-500/10 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400/60"
                      title={`Grupo: ${groupName}. Clic para ver su discografía en el Explorador`}
                    >
                      <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{groupName}</span>
                    </button>
                  </>
                )}

                {singerName && (
                  <>
                    <span className="text-slate-400/60 dark:text-white/20 select-none flex-shrink-0 text-[10px]">•</span>
                    <button
                      type="button"
                      onClick={() => openMetadata("album_artist", singerTarget)}
                      className="inline-flex min-w-0 max-w-[240px] sm:max-w-[360px] items-center gap-1 rounded px-1 -mx-1 font-sans text-[11px] text-sky-600 dark:text-sky-400 cursor-pointer transition-colors hover:bg-sky-500/10 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/60"
                      title={`Cantante: ${singerName}. Clic para ver su discografía en el Explorador`}
                    >
                      <Mic2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{singerName}</span>
                    </button>
                  </>
                )}
              </div>

              {/* Piso 2: Contexto Técnico y Catalogación */}
              <div className={`flex items-center ${isLaptop ? "gap-2.5 sm:gap-3" : "gap-3 sm:gap-3.5"} min-w-0 overflow-hidden text-[11px]`}>
                {albumName ? (
                  <button
                    type="button"
                    onClick={() => openMetadata("album", albumName)}
                    className="inline-flex min-w-0 max-w-[240px] sm:max-w-[340px] items-center gap-1 rounded px-1 -mx-1 font-sans text-[11px] italic text-slate-500 dark:text-slate-400 cursor-pointer transition-colors hover:bg-slate-500/10 hover:text-slate-700 dark:hover:text-slate-200 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-400/60"
                    title={`Álbum: ${albumName}. Clic para ver el álbum en el Explorador`}
                  >
                    <Disc className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{albumName}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 font-sans text-[11px] text-slate-400 dark:text-slate-500 italic">
                    <Disc className="h-3 w-3 shrink-0" aria-hidden="true" />
                    Sin Álbum
                  </span>
                )}

                {genreName && (
                  <>
                    <span className="text-slate-400/60 dark:text-white/20 select-none flex-shrink-0 text-[10px]">•</span>
                    <button
                      type="button"
                      onClick={() => openMetadata("genre", genreTarget)}
                      className="rounded-md px-2 py-0.5 bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/25 font-sans text-[10px] font-semibold tracking-wide flex-shrink-0 inline-flex items-center gap-1 shadow-xs cursor-pointer transition-colors hover:border-purple-500/50 hover:bg-purple-500/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-purple-400/60"
                      title={`Género: ${genreName}. Clic para agrupar por este género`}
                    >
                      <Music2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {genreName}
                    </button>
                  </>
                )}

                {bpmDisplay && (
                  <>
                    <span className="text-slate-400/60 dark:text-white/20 select-none flex-shrink-0 text-[10px]">•</span>
                    <button
                      type="button"
                      onClick={() => openMetadata("bpm", bpmValue)}
                      className="inline-flex items-center gap-1 font-mono text-[10.5px] font-bold tabular-nums text-amber-600 dark:text-amber-400 flex-shrink-0 cursor-pointer transition-colors hover:text-amber-500 dark:hover:text-amber-300 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60"
                      title={`Tempo: ${bpmDisplay}. Clic para agrupar por BPM en el Explorador`}
                    >
                      <Activity className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {bpmDisplay}
                    </button>
                  </>
                )}

                {keyDisplay && (
                  <>
                    <span className="text-slate-400/60 dark:text-white/20 select-none flex-shrink-0 text-[10px]">•</span>
                    <button
                      type="button"
                      onClick={() => openMetadata("key", keyDisplay)}
                      className="inline-flex items-center gap-1 font-mono text-[10.5px] font-bold tabular-nums text-sky-600 dark:text-sky-400 flex-shrink-0 cursor-pointer transition-colors hover:text-sky-500 dark:hover:text-sky-300 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/60"
                      title={`Tonalidad Camelot: ${keyDisplay}. Clic para agrupar por esta tonalidad`}
                    >
                      <KeyRound className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {keyDisplay}
                    </button>
                  </>
                )}

                {energyValue !== null && (
                  <>
                    <span className="text-slate-400/60 dark:text-white/20 select-none flex-shrink-0 text-[10px]">•</span>
                    <button
                      type="button"
                      onClick={() => openMetadata("energy", String(energyValue))}
                      className="inline-flex items-center gap-1 font-mono text-[10.5px] font-bold tabular-nums text-orange-600 dark:text-orange-400 flex-shrink-0 cursor-pointer transition-colors hover:text-orange-500 dark:hover:text-orange-300 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-400/60"
                      title={`Nivel de energía: ${energyValue}/10. Clic para agrupar por energía`}
                    >
                      <Zap className="h-3 w-3 shrink-0" aria-hidden="true" />
                      Energía {energyValue}
                    </button>
                  </>
                )}

                {!bpmDisplay && !keyDisplay && onOpenDspModal && (
                  <>
                    <span className="text-slate-400/60 dark:text-white/20 select-none flex-shrink-0 text-[10px]">•</span>
                    <button
                      type="button"
                      onClick={onOpenDspModal}
                      className="font-mono text-[10px] text-sky-600 dark:text-sky-400/80 hover:text-sky-500 dark:hover:text-sky-300 hover:underline flex items-center gap-1.5 flex-shrink-0 transition-colors"
                      title="Analizar BPM de esta pista"
                    >
                      <Activity className="w-3 h-3 text-sky-500" />
                      <span>Analizar BPM</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <span className="text-slate-400 dark:text-slate-500 text-xs italic">
              Sin pista en reproducción. Haz doble clic en una canción para reproducir.
            </span>
          )}
        </div>

        {/* =================================================================== */}
        {/* ZONA DERECHA: BOTÓN KARAOKE + 5 ESTRELLAS DORADAS */}
        {/* =================================================================== */}
        <div className="flex items-center gap-2 flex-shrink-0 justify-end">
          {/* Botón Acceso Rápido a Karaoke */}
          <button
            type="button"
            onClick={() => {
              setViewMode("karaoke");
              setActiveTab("player");
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-emerald-500/15 dark:bg-[#050505] dark:hover:bg-emerald-500/20 border border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40 text-slate-600 hover:text-emerald-600 dark:text-slate-300 dark:hover:text-emerald-400 text-xs font-semibold transition active:translate-y-[1px] shadow-sm"
            title="Abrir vista de Letras y Karaoke en tiempo real"
          >
            <Mic2 className="w-3.5 h-3.5 text-emerald-500" />
            <span className="hidden xl:inline text-[11px]">Karaoke</span>
          </button>

          {currentTrack && (
            <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-[#050505] px-2 py-1 rounded-md border border-slate-200 dark:border-amber-500/40 shadow-sm flex-shrink-0">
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
                        ? "fill-amber-400 text-amber-400"
                        : "fill-transparent text-slate-300 dark:text-amber-400/60 hover:text-amber-400"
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
