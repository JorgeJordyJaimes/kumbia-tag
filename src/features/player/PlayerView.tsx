import React, { useEffect, useRef, useState } from "react";
import {
  Disc,
  Music2,
  Sparkles,
  Search,
  ListMusic,
  Trash2,
  Play,
} from "lucide-react";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { SpectrumVisualizer } from "../../components/SpectrumVisualizer";

export const PlayerView: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    lyrics,
    isLoadingLyrics,
    activeLyricIndex,
    queue,
    queueIndex,
    playTrack,
    seek,
    fetchLyricsOnline,
    clearQueue,
  } = usePlayerStore();

  const { tracks } = useLibraryStore();
  const [coverBase64, setCoverBase64] = useState<string | null>(null);
  const activeLyricRef = useRef<HTMLDivElement | null>(null);
  const lyricsContainerRef = useRef<HTMLDivElement | null>(null);

  // Fetch cover art on demand for current track
  useEffect(() => {
    let cancelled = false;
    if (currentTrack) {
      if (currentTrack.cover_base64) {
        setCoverBase64(currentTrack.cover_base64);
      } else if (currentTrack.has_cover) {
        (async () => {
          try {
            const { invoke } = await import("@tauri-apps/api/core");
            const b64 = await invoke<string | null>("read_track_cover", {
              path: currentTrack.path,
            });
            if (!cancelled && b64) {
              setCoverBase64(b64);
            }
          } catch {}
        })();
      } else {
        setCoverBase64(null);
      }
    } else {
      setCoverBase64(null);
    }

    return () => {
      cancelled = true;
    };
  }, [currentTrack?.path, currentTrack?.cover_base64, currentTrack?.has_cover]);

  // Smooth auto-scroll for active lyric verse
  useEffect(() => {
    if (activeLyricRef.current && lyricsContainerRef.current) {
      activeLyricRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeLyricIndex]);

  // If no track is playing but there are tracks in library, load first
  const handleStartPlayingFirst = () => {
    if (tracks.length > 0) {
      playTrack(tracks[0], tracks);
    }
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-[#0c1317] text-slate-100 select-none">
      {/* 1. Left Column: Vinyl Record / Album Art & Track Header */}
      <div className="w-80 md:w-96 flex flex-col items-center justify-between p-6 border-r border-studio-border/40 bg-gradient-to-b from-[#101b21] to-[#0a1115]">
        {/* Vinyl Record Visualization */}
        <div className="flex-1 flex flex-col items-center justify-center">
          <div
            className={`w-64 h-64 md:w-72 md:h-72 rounded-full bg-[#111111] border-4 border-[#222222] shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative flex items-center justify-center p-3 transition-transform duration-700 ${
              isPlaying ? "animate-[spin_20s_linear_infinite]" : ""
            }`}
            style={{
              backgroundImage:
                "radial-gradient(circle, #252525 2px, transparent 3px), radial-gradient(circle, #1a1a1a 20%, #0d0d0d 70%)",
            }}
          >
            {/* Vinyl Concentric Grooves */}
            <div className="absolute inset-2 rounded-full border border-white/5 pointer-events-none" />
            <div className="absolute inset-6 rounded-full border border-white/5 pointer-events-none" />
            <div className="absolute inset-10 rounded-full border border-white/5 pointer-events-none" />
            <div className="absolute inset-14 rounded-full border border-white/5 pointer-events-none" />

            {/* Center Album Cover Label (Disc Sticker) */}
            <div className="w-32 h-32 md:w-36 md:h-36 rounded-full overflow-hidden border-2 border-amber-500/40 shadow-inner relative flex items-center justify-center bg-slate-800">
              {coverBase64 ? (
                <img
                  src={
                    coverBase64.startsWith("data:")
                      ? coverBase64
                      : `data:image/jpeg;base64,${coverBase64}`
                  }
                  alt="Carátula de Disco"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[#1b2f38] flex flex-col items-center justify-center text-teal-300 p-2 text-center">
                  <Disc className="w-8 h-8 mb-1 opacity-70" />
                  <span className="text-[10px] font-bold tracking-widest font-mono">
                    DISCO 45 RPM
                  </span>
                </div>
              )}

              {/* Spindle Center Hole */}
              <div className="absolute w-6 h-6 rounded-full bg-[#0a1115] border-2 border-white/20 shadow-inner" />
            </div>
          </div>
        </div>

        {/* Track Title & Metadata Card */}
        <div className="w-full text-center mt-4">
          <h1 className="text-xl font-bold text-white tracking-tight truncate drop-shadow">
            {currentTrack?.title || currentTrack?.filename || "Sin reproducción"}
          </h1>
          <p className="text-sm text-emerald-400 font-semibold mt-0.5 truncate">
            {currentTrack?.artist || "Selecciona una canción"}
          </p>
          <p className="text-xs text-slate-400 font-mono mt-1 truncate">
            {currentTrack?.album || ""} {currentTrack?.year ? `• ${currentTrack.year}` : ""}
          </p>
          {currentTrack?.publisher && (
            <p className="text-[11px] text-teal-300/80 font-mono mt-0.5">
              Sello: {currentTrack.publisher}
            </p>
          )}

          {/* Quick Play Trigger if queue is empty */}
          {!currentTrack && tracks.length > 0 && (
            <button
              type="button"
              onClick={handleStartPlayingFirst}
              className="mt-4 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs shadow-lg transition active:scale-95 flex items-center gap-2 mx-auto"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              Comenzar a Reproducir
            </button>
          )}
        </div>
      </div>

      {/* 2. Center Column: Real-Time Synced Lyrics (Karaoke / Spotify Style) */}
      <div className="flex-1 flex flex-col overflow-hidden bg-gradient-to-b from-[#091115] to-[#0d161c] relative">
        {/* Header Bar of Center Column */}
        <div className="p-3 border-b border-studio-border/30 flex items-center justify-between text-xs font-mono text-slate-400 bg-studio-card/20">
          <div className="flex items-center gap-2 text-teal-300 font-semibold">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            LETRAS SINCRONIZADAS (KARAOKE)
          </div>

          {currentTrack && (
            <button
              type="button"
              onClick={fetchLyricsOnline}
              disabled={isLoadingLyrics}
              className="px-2.5 py-1 bg-studio-card hover:bg-[#183642] text-teal-200 border border-teal-500/30 rounded text-xs flex items-center gap-1.5 transition disabled:opacity-50"
              title="Buscar o actualizar letra en LRCLIB"
            >
              <Search className="w-3.5 h-3.5 text-emerald-400" />
              {isLoadingLyrics ? "Buscando..." : "Buscar Letra en Línea"}
            </button>
          )}
        </div>

        {/* Lyrics Scrollable Area */}
        <div
          ref={lyricsContainerRef}
          className="flex-1 overflow-y-auto px-6 py-12 flex flex-col items-center text-center space-y-6"
        >
          {isLoadingLyrics ? (
            <div className="my-auto flex flex-col items-center justify-center text-teal-300 gap-3">
              <div className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-mono">Buscando letra en base de datos abierta LRCLIB...</p>
            </div>
          ) : lyrics && lyrics.lines.length > 0 ? (
            lyrics.lines.map((line, idx) => {
              const isActive = idx === activeLyricIndex;
              const isPast = activeLyricIndex !== -1 && idx < activeLyricIndex;

              return (
                <div
                  key={`${line.time}-${idx}`}
                  ref={isActive ? activeLyricRef : null}
                  onClick={() => {
                    if (line.time >= 0) seek(line.time);
                  }}
                  className={`cursor-pointer transition-all duration-300 max-w-2xl px-4 py-1.5 rounded-lg ${
                    isActive
                      ? "text-2xl md:text-3xl font-extrabold text-emerald-300 drop-shadow-[0_0_15px_rgba(52,211,153,0.5)] scale-105 bg-emerald-950/30"
                      : isPast
                      ? "text-lg md:text-xl font-medium text-slate-400 hover:text-slate-200"
                      : "text-lg md:text-xl font-medium text-slate-500 hover:text-slate-300 opacity-60"
                  }`}
                  title={line.time >= 0 ? `Saltar a ${Math.floor(line.time)}s` : undefined}
                >
                  {line.text}
                </div>
              );
            })
          ) : currentTrack ? (
            <div className="my-auto flex flex-col items-center justify-center max-w-md text-center">
              <Music2 className="w-12 h-12 text-slate-700 mb-3" />
              <h3 className="text-base font-semibold text-slate-300 mb-1">
                Letra no disponible en este archivo
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                El archivo no contiene letra incrustada ni archivo .lrc hermano en su carpeta.
              </p>
              <button
                type="button"
                onClick={fetchLyricsOnline}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs shadow-md flex items-center gap-2 transition active:scale-95"
              >
                <Search className="w-4 h-4" />
                Buscar Letra Gratuita en Internet
              </button>
            </div>
          ) : (
            <div className="my-auto text-slate-500 text-xs italic">
              Reproduce una canción para ver su letra en tiempo real.
            </div>
          )}
        </div>

        {/* Real-Time Audio Visualizer at the bottom of the center panel (like in user photo) */}
        <div className="h-14 border-t border-studio-border/30 bg-[#081014] px-6 flex items-center justify-center">
          <SpectrumVisualizer
            className="w-full h-8 max-w-2xl opacity-95"
            barCount={64}
            barWidth={3}
            gap={2}
            barColor="#34d399"
          />
        </div>
      </div>

      {/* 3. Right Column: "Lista en curso" (Queue / Playlist) */}
      <div className="w-72 md:w-80 flex flex-col border-l border-studio-border/40 bg-[#0a1216]">
        {/* Header of Queue */}
        <div className="p-3 border-b border-studio-border/30 flex items-center justify-between text-xs font-mono bg-studio-card/20">
          <div className="flex items-center gap-1.5 text-slate-200 font-bold">
            <ListMusic className="w-4 h-4 text-emerald-400" />
            <span>Lista en curso</span>
            <span className="text-emerald-400 text-[11px] font-normal">({queue.length})</span>
          </div>

          {queue.length > 0 && (
            <button
              type="button"
              onClick={clearQueue}
              className="p-1 hover:text-rose-400 text-slate-500 transition-colors"
              title="Vaciar cola de reproducción"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Queue Items */}
        <div className="flex-1 overflow-y-auto divide-y divide-studio-border/10">
          {queue.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 italic">
              La lista en curso está vacía. Haz doble clic en una canción o añade álbumes desde el Explorador.
            </div>
          ) : (
            queue.map((track, idx) => {
              const isCurrent = idx === queueIndex;

              return (
                <div
                  key={`${track.path}-${idx}`}
                  onDoubleClick={() => playTrack(track, queue)}
                  className={`p-2.5 flex items-center justify-between gap-2.5 cursor-pointer text-xs transition-colors ${
                    isCurrent
                      ? "bg-emerald-950/60 text-emerald-200 border-l-4 border-emerald-400"
                      : "hover:bg-studio-card/40 text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span className="font-mono text-[10px] text-slate-500 w-4 text-center">
                      {isCurrent && isPlaying ? (
                        <span className="text-emerald-400 font-bold animate-pulse">▶</span>
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <div className="truncate">
                      <p className="font-semibold text-white truncate text-xs">
                        {track.title || track.filename}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {track.artist || "Desconocido"}
                      </p>
                    </div>
                  </div>

                  <span className="font-mono text-[10px] text-slate-500 flex-shrink-0">
                    {track.format}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
