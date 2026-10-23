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
    <div className="flex-1 flex overflow-hidden bg-[#050505] text-slate-100 select-none">
      {/* 1. Left Column: Machined Vinyl Record Enclosure & Track Info */}
      <div className="w-80 md:w-96 flex flex-col items-center justify-between p-6 border-r border-white/[0.08] bg-gradient-to-b from-[#0a0e13] via-[#080b0f] to-[#050505]">
        {/* Vinyl Record Visualization with Double-Bezel Reflection */}
        <div className="flex-1 flex flex-col items-center justify-center">
          <div
            className={`w-64 h-64 md:w-72 md:h-72 rounded-full bg-[#0a0a0a] border-4 border-[#181818] shadow-[0_25px_60px_rgba(0,0,0,0.95),inset_0_0_15px_rgba(255,255,255,0.05)] relative flex items-center justify-center p-3 transition-transform duration-700 ${
              isPlaying ? "animate-[spin_20s_linear_infinite]" : ""
            }`}
            style={{
              backgroundImage:
                "radial-gradient(circle, #202020 2px, transparent 3px), radial-gradient(circle, #161616 20%, #0a0a0a 75%)",
            }}
          >
            {/* Vinyl Concentric Grooves */}
            <div className="absolute inset-2 rounded-full border border-white/[0.04] pointer-events-none" />
            <div className="absolute inset-6 rounded-full border border-white/[0.04] pointer-events-none" />
            <div className="absolute inset-10 rounded-full border border-white/[0.04] pointer-events-none" />
            <div className="absolute inset-14 rounded-full border border-white/[0.04] pointer-events-none" />

            {/* Center Album Cover Label (Disc Sticker) */}
            <div className="w-32 h-32 md:w-36 md:h-36 rounded-full overflow-hidden border-2 border-emerald-500/40 shadow-inner relative flex items-center justify-center bg-black">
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
                <div className="w-full h-full bg-[#0d161c] flex flex-col items-center justify-center text-emerald-400 p-2 text-center">
                  <Disc className="w-8 h-8 mb-1 opacity-75 animate-spin-slow" />
                  <span className="text-[10px] font-bold tracking-widest font-mono">
                    DISCO 45 RPM
                  </span>
                </div>
              )}

              {/* Spindle Center Hole with Machined Chrome Rim */}
              <div className="absolute w-6 h-6 rounded-full bg-[#050505] border-2 border-white/30 shadow-inner" />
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

          {/* Equalizer Visualizer under vinyl */}
          <div className="w-full flex justify-center mt-3">
            <SpectrumVisualizer className="w-48 h-4 opacity-90" barCount={32} barWidth={2} gap={1.5} />
          </div>

          {/* Quick Play Trigger if queue is empty */}
          {!currentTrack && tracks.length > 0 && (
            <button
              type="button"
              onClick={handleStartPlayingFirst}
              className="mt-4 px-4 py-2 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-slate-950 font-bold rounded-lg text-xs shadow-[0_2px_12px_rgba(52,211,153,0.4)] transition active:scale-[0.985] flex items-center gap-2 mx-auto"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              Comenzar a Reproducir
            </button>
          )}
        </div>
      </div>

      {/* 2. Center Column: Real-Time Synced Lyrics (Karaoke / Spotify Style) */}
      <div className="flex-1 flex flex-col overflow-hidden bg-gradient-to-b from-[#080b0f] via-[#050505] to-[#07090c] relative">
        {/* Header Bar of Center Column */}
        <div className="p-3 border-b border-white/[0.08] flex items-center justify-between text-xs font-mono text-slate-400 bg-black/40 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-emerald-300 font-semibold">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>LETRAS SINCRONIZADAS (KARAOKE)</span>
          </div>

          {currentTrack && (
            <button
              type="button"
              onClick={fetchLyricsOnline}
              disabled={isLoadingLyrics}
              className="px-2.5 py-1 bg-[#0e141a] hover:bg-[#16212b] text-emerald-300 ring-1 ring-white/[0.08] rounded-lg text-xs flex items-center gap-1.5 transition active:scale-[0.985] disabled:opacity-50"
              title="Buscar o actualizar letra en LRCLIB"
            >
              <Search className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isLoadingLyrics ? "Buscando..." : "Buscar Letra en Línea"}</span>
            </button>
          )}
        </div>

        {/* Lyrics Scrollable Area */}
        <div
          ref={lyricsContainerRef}
          className="flex-1 overflow-y-auto px-6 py-12 flex flex-col items-center text-center space-y-6"
        >
          {isLoadingLyrics ? (
            <div className="my-auto flex flex-col items-center justify-center text-emerald-300 gap-3">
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
                  className={`cursor-pointer transition-all duration-300 max-w-2xl px-5 py-2 rounded-xl ${
                    isActive
                      ? "text-2xl md:text-3xl font-extrabold text-emerald-300 drop-shadow-[0_0_20px_rgba(52,211,153,0.5)] scale-105 bg-emerald-950/40 ring-1 ring-emerald-500/30"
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
                disabled={isLoadingLyrics}
                className="px-3 py-1.5 bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-[0_2px_10px_rgba(52,211,153,0.3)] transition active:scale-[0.985]"
              >
                <Search className="w-3.5 h-3.5" />
                Buscar Letra en Internet
              </button>
            </div>
          ) : (
            <div className="my-auto flex flex-col items-center justify-center text-slate-500 text-xs">
              <Disc className="w-10 h-10 mb-2 opacity-30" />
              <p>Reproduce una canción para ver las letras sincronizadas</p>
            </div>
          )}
        </div>
      </div>

      {/* 3. Right Column: Playback Queue & Mini Spectrum Visualizer */}
      <div className="w-72 md:w-80 border-l border-white/[0.08] flex flex-col bg-gradient-to-b from-[#0a0e13] via-[#080b0f] to-[#050505]">
        {/* Header of Queue */}
        <div className="p-3 border-b border-white/[0.08] flex items-center justify-between text-xs font-mono text-slate-400 bg-black/40">
          <div className="flex items-center gap-1.5 text-slate-200 font-semibold">
            <ListMusic className="w-4 h-4 text-emerald-400" />
            <span>COLA EN CURSO ({queue.length})</span>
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
        <div className="flex-1 overflow-y-auto divide-y divide-white/[0.04]">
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
                      ? "bg-gradient-to-r from-emerald-950/70 to-transparent text-emerald-200 border-l-4 border-emerald-400 font-medium"
                      : "hover:bg-white/[0.03] text-slate-300"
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
                    <span className="px-1 py-0.5 rounded bg-black/60 ring-1 ring-white/[0.06]">
                      {track.format}
                    </span>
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
