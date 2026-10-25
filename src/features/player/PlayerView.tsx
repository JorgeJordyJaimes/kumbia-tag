import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Menu,
  X,
  Play,
  Pause,
  ListMusic,
  Music2,
  Sparkles,
  Search,
  Trash2,
  Eye,
  EyeOff,
  Disc,
  Plus,
} from "lucide-react";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { useNavigationStore } from "../../stores/useNavigationStore";
import { SpectrumVisualizer } from "../../components/SpectrumVisualizer";
import { FormatBadge } from "../../components/FormatBadge";
import { ConfirmModal } from "../../components/ConfirmModal";
import { AudioMetadata } from "../../types";

function formatDuration(seconds?: number): string {
  if (!seconds || isNaN(seconds) || seconds <= 0) return "--:--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export const PlayerView: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    duration,
    lyrics,
    isLoadingLyrics,
    activeLyricIndex,
    queue,
    queueIndex,
    playTrack,
    togglePlay,
    seek,
    fetchLyricsOnline,
    clearQueue,
    addToQueue,
    removeFromQueue,
  } = usePlayerStore();

  const { tracks } = useLibraryStore();
  const { setActiveTab } = useNavigationStore();

  // State
  const [coverBase64, setCoverBase64] = useState<string | null>(null);
  const [showQueueDrawer, setShowQueueDrawer] = useState<boolean>(false);
  const [showMiniSummary, setShowMiniSummary] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<"info" | "lyrics">("info");
  const [queueSearch, setQueueSearch] = useState<string>("");

  // Queue manipulation states
  const [showAddPanel, setShowAddPanel] = useState<boolean>(false);
  const [librarySearch, setLibrarySearch] = useState<string>("");
  const [addedPath, setAddedPath] = useState<string | null>(null);
  const [trackToDelete, setTrackToDelete] = useState<{
    track: AudioMetadata;
    index: number;
  } | null>(null);
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState<boolean>(false);

  const activeLyricRef = useRef<HTMLDivElement | null>(null);
  const lyricsContainerRef = useRef<HTMLDivElement | null>(null);

  // Load cover art on demand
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
          } catch {
            if (!cancelled) setCoverBase64(null);
          }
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

  // Smooth, precise auto-scroll for active lyric line
  useEffect(() => {
    const container = lyricsContainerRef.current;
    const activeEl = activeLyricRef.current;
    if (container && activeEl) {
      const containerRect = container.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      const relativeTop = activeRect.top - containerRect.top + container.scrollTop;
      const targetScroll = relativeTop - container.clientHeight / 2 + activeRect.height / 2;

      container.scrollTo({
        top: Math.max(0, targetScroll),
        behavior: "smooth",
      });
    }
  }, [activeLyricIndex, viewMode]);

  // Context previous and next track for preview
  const prevTrack = queueIndex > 0 ? queue[queueIndex - 1] : null;
  const nextTrack =
    queueIndex >= 0 && queueIndex < queue.length - 1 ? queue[queueIndex + 1] : null;

  const prevTrackNumber = prevTrack?.track_number
    ? String(prevTrack.track_number).padStart(2, "0")
    : queueIndex > 0 && prevTrack
    ? String(queueIndex).padStart(2, "0")
    : "00";

  // Filtered queue items for slide-out drawer
  const filteredQueue = queue.filter((t) => {
    if (!queueSearch.trim()) return true;
    const q = queueSearch.toLowerCase();
    return (
      (t.title && t.title.toLowerCase().includes(q)) ||
      (t.artist && t.artist.toLowerCase().includes(q)) ||
      (t.album && t.album.toLowerCase().includes(q)) ||
      (t.filename && t.filename.toLowerCase().includes(q))
    );
  });

  // Filtered library tracks for "+ Add to Queue" panel
  const filteredLibraryTracks = React.useMemo(() => {
    if (!librarySearch.trim()) return tracks.slice(0, 30);
    const q = librarySearch.toLowerCase();
    return tracks
      .filter(
        (t) =>
          (t.title && t.title.toLowerCase().includes(q)) ||
          (t.artist && t.artist.toLowerCase().includes(q)) ||
          (t.album && t.album.toLowerCase().includes(q)) ||
          t.filename.toLowerCase().includes(q)
      )
      .slice(0, 50);
  }, [tracks, librarySearch]);

  const handleStartPlayingFirst = () => {
    if (tracks.length > 0) {
      playTrack(tracks[0], tracks);
    }
  };

  const currentTrackNumber = currentTrack?.track_number
    ? String(currentTrack.track_number).padStart(2, "0")
    : queueIndex >= 0
    ? String(queueIndex + 1).padStart(2, "0")
    : "01";

  const nextTrackNumber = nextTrack?.track_number
    ? String(nextTrack.track_number).padStart(2, "0")
    : queueIndex >= 0 && nextTrack
    ? String(queueIndex + 2).padStart(2, "0")
    : "02";

  return (
    <div className="relative flex-1 w-full h-full flex overflow-hidden bg-[#050505] text-slate-100 select-none">
      {/* ========================================================================= */}
      {/* 1. LEFT HALF: LARGE STATIC COVER IMAGE (Sin recorte, sin zoom, 100% nítida y sin oscurecimiento de esquinas) */}
      {/* ========================================================================= */}
      <div className="relative w-full md:w-1/2 h-full flex-shrink-0 overflow-hidden bg-[#040404] flex items-center justify-center border-r border-white/[0.08] p-4 sm:p-6 md:p-8">
        {coverBase64 ? (
          <img
            src={
              coverBase64.startsWith("data:")
                ? coverBase64
                : `data:image/jpeg;base64,${coverBase64}`
            }
            alt={currentTrack?.title || "Carátula de Álbum"}
            className="max-w-full max-h-full object-contain select-none pointer-events-none rounded-lg shadow-[0_20px_50px_rgba(0,0,0,0.9)] ring-1 ring-white/10"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#1c080e] via-[#0d0714] to-[#040810] relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(244,63,94,0.18),transparent_60%)] pointer-events-none" />
            <div className="w-36 h-36 rounded-full border border-white/10 flex items-center justify-center shadow-2xl bg-black/40 backdrop-blur-sm relative z-10">
              <Disc className="w-16 h-16 text-rose-500/70" />
            </div>
            <p className="mt-4 text-xs font-mono tracking-widest text-slate-400 uppercase relative z-10">
              {currentTrack?.album || "KUMBIA TAG PRO"}
            </p>
          </div>
        )}

        {/* Overlay Superior Izquierdo: Botón Volver y Marca */}
        <div className="absolute top-6 left-6 z-20 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("explorer")}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/50 hover:bg-black/70 border border-white/20 text-white hover:text-emerald-300 transition-all active:scale-95 text-xs font-bold tracking-wider uppercase backdrop-blur-md shadow-lg group"
            title="Volver a la vista del Explorador"
          >
            <ArrowLeft className="w-4 h-4 text-white group-hover:-translate-x-0.5 transition-transform" />
            <span>Volver</span>
          </button>

          <span className="text-[11px] font-mono font-bold tracking-widest uppercase text-white/70 drop-shadow">
            KumbiaTag
          </span>
        </div>

        {/* Overlay Inferior Izquierdo: Botón Reproducir Todo / Formato */}
        <div className="absolute bottom-6 left-6 z-20 flex items-center gap-3">
          {queue.length > 0 ? (
            <button
              type="button"
              onClick={togglePlay}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-black/60 hover:bg-black/80 border border-white/25 text-white text-xs font-semibold uppercase tracking-wider backdrop-blur-md transition active:scale-95 shadow-xl hover:border-emerald-400"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-white" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                  <span>Reproducir</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStartPlayingFirst}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold uppercase tracking-wider shadow-xl transition active:scale-95"
            >
              <Play className="w-3.5 h-3.5 fill-slate-950 ml-0.5" />
              <span>Reproducir Primer Tema</span>
            </button>
          )}

          {currentTrack?.format && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#050505] border border-white/10 shadow-inner">
              <FormatBadge
                format={currentTrack.format}
                bitrateKbps={currentTrack.bitrate_kbps}
                size="xs"
              />
              {currentTrack.bitrate_kbps && (
                <span className="text-[10px] font-mono text-slate-300">
                  {currentTrack.bitrate_kbps} kbps
                </span>
              )}
            </div>
          )}
        </div>

        {/* Overlay Inferior Derecho: Número de pista estilizado (#42 estilo referencia) */}
        <div className="absolute bottom-5 right-6 z-20 pointer-events-none select-none">
          <span className="font-serif italic font-black text-4xl sm:text-5xl md:text-6xl text-rose-500/80 drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)] tracking-tighter">
            #{currentTrackNumber}
          </span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. RIGHT HALF: EDITORIAL TRACK HEADLINE, MINI SUMMARY & LYRICS */}
      {/* ========================================================================= */}
      <div className="flex-1 h-full flex flex-col overflow-hidden bg-[#07090d] relative">
        {/* Subtle Ambient Radial Backlight */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-red-900/10 blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-950/15 blur-[90px] pointer-events-none" />

        {/* Top Header Bar */}
        <header className="p-4 sm:p-5 flex items-center justify-between border-b border-white/[0.06] bg-black/20 backdrop-blur-md z-10 flex-shrink-0">
          {/* Mini Spectrum Visualizer Icon */}
          <div className="flex items-center gap-3">
            <div className="w-24 h-5 flex items-center">
              <SpectrumVisualizer
                className="w-full h-full opacity-80"
                barCount={16}
                barWidth={2}
                gap={2}
              />
            </div>
            {currentTrack?.bpm && (
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                {currentTrack.bpm.toFixed(0)} BPM
              </span>
            )}
          </div>

          {/* Action Controls: Switch Mode, Toggle Mini Summary, Open Full Queue */}
          <div className="flex items-center gap-2">
            {/* View Mode Toggle (Info vs Lyrics) */}
            <div className="flex items-center bg-black/60 border border-white/10 rounded-lg p-0.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => setViewMode("info")}
                className={`px-2.5 py-1 rounded-md transition ${
                  viewMode === "info"
                    ? "bg-white/10 text-white font-bold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Ver ficha editorial y resumen de pistas"
              >
                Ficha
              </button>
              <button
                type="button"
                onClick={() => setViewMode("lyrics")}
                className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${
                  viewMode === "lyrics"
                    ? "bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Ver letras sincronizadas (Karaoke)"
              >
                <Sparkles className="w-3 h-3 text-emerald-400" />
                <span>Letras</span>
              </button>
            </div>

            {/* Toggle Mini Summary Button */}
            <button
              type="button"
              onClick={() => setShowMiniSummary(!showMiniSummary)}
              className={`p-2 rounded-lg border transition ${
                showMiniSummary
                  ? "bg-white/10 border-white/20 text-white"
                  : "bg-black/40 border-white/10 text-slate-400 hover:text-white"
              }`}
              title={showMiniSummary ? "Ocultar resumen de 3 temas" : "Mostrar resumen de 3 temas"}
            >
              {showMiniSummary ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>

            {/* Hamburger / Full Queue Drawer Toggle Button */}
            <button
              type="button"
              onClick={() => setShowQueueDrawer(true)}
              className="p-2 rounded-lg bg-black/60 hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white transition flex items-center gap-1.5 shadow-md active:scale-95"
              title="Abrir lista de reproducción completa en cola"
            >
              <Menu className="w-4 h-4 text-emerald-400" />
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 md:p-10 flex flex-col justify-between z-10">
          {viewMode === "info" ? (
            <div className="flex-1 flex flex-col justify-center max-w-4xl">
              {/* Nombre del Grupo en grande y en itálica con color verde neón esmeralda */}
              {currentTrack && (
                <div className="mb-3 sm:mb-4">
                  <h2
                    className="font-serif italic font-bold text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl text-emerald-400 tracking-tight leading-[1.08] drop-shadow-[0_4px_24px_rgba(52,211,153,0.35)] select-text"
                    title={`Grupo: ${currentTrack.artist || currentTrack.album_artist || "Desconocido"}`}
                  >
                    {currentTrack.artist || currentTrack.album_artist || "Grupo Desconocido"}
                  </h2>
                </div>
              )}

              {/* Ficha Editorial: Cantante, Álbum, Año, Sello, Género (cada uno con color único diferenciado) */}
              {(() => {
                const items: { key: string; label: string; value: string; colorClass: string }[] = [];

                if (currentTrack) {
                  // 1. Cantante (Azul Cielo / Cyan Neón)
                  if (
                    currentTrack.album_artist &&
                    currentTrack.album_artist.trim().toLowerCase() !== currentTrack.artist?.trim().toLowerCase()
                  ) {
                    items.push({
                      key: "singer",
                      label: "Cantante",
                      value: currentTrack.album_artist,
                      colorClass: "text-sky-400",
                    });
                  }

                  // 2. Álbum (Violeta Orquídea / Malva)
                  if (currentTrack.album && currentTrack.album.trim()) {
                    items.push({
                      key: "album",
                      label: "Álbum",
                      value: currentTrack.album,
                      colorClass: "text-purple-300",
                    });
                  }

                  // 3. Año (Rojo Coral Neón)
                  if (currentTrack.year) {
                    items.push({
                      key: "year",
                      label: "Año",
                      value: String(currentTrack.year),
                      colorClass: "text-rose-400 font-bold",
                    });
                  }

                  // 4. Sello Discográfico (Dorado Ámbar)
                  if (currentTrack.publisher && currentTrack.publisher.trim()) {
                    items.push({
                      key: "publisher",
                      label: "Sello",
                      value: currentTrack.publisher,
                      colorClass: "text-amber-400",
                    });
                  }

                  // 5. Género (Naranja Mandarina)
                  if (currentTrack.genre && currentTrack.genre.trim()) {
                    items.push({
                      key: "genre",
                      label: "Género",
                      value: currentTrack.genre,
                      colorClass: "text-orange-400",
                    });
                  }

                  // Fallback si no tiene metadatos adicionales
                  if (items.length === 0) {
                    items.push({
                      key: "year-fallback",
                      label: "Año",
                      value: "SINGLE",
                      colorClass: "text-rose-400 font-bold",
                    });
                  }
                }

                if (items.length === 0) return null;

                return (
                  <div className="flex flex-wrap items-center gap-2 text-xs md:text-sm font-mono tracking-widest uppercase font-semibold text-slate-400">
                    {items.map((item, idx) => (
                      <React.Fragment key={item.key}>
                        {idx > 0 && <span className="text-slate-600 select-none">/</span>}
                        <span className={item.colorClass} title={item.label}>
                          {item.value}
                        </span>
                      </React.Fragment>
                    ))}
                  </div>
                );
              })()}

              {/* Giant Editorial Title with Next Track Sneak Peek */}
              <div className="mt-2 flex items-baseline justify-between gap-4">
                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white tracking-tight leading-none uppercase drop-shadow-md">
                  <span className="text-slate-500 mr-2">{currentTrackNumber}—</span>
                  <span>{currentTrack?.title || currentTrack?.filename || "Sin Reproducción"}</span>
                </h1>

                {/* Peeking Next Track Title in Muted Stencil Style (Reference Mockup) */}
                {nextTrack && (
                  <div
                    onClick={() => playTrack(nextTrack, queue)}
                    className="hidden xl:flex items-baseline gap-1 text-slate-600 hover:text-slate-400 cursor-pointer select-none transition flex-shrink-0"
                    title={`Siguiente: ${nextTrack.title || nextTrack.filename}`}
                  >
                    <span className="text-xl font-bold font-mono text-slate-700">
                      {nextTrackNumber}—
                    </span>
                    <span className="text-2xl font-black uppercase tracking-tight truncate max-w-[140px]">
                      {nextTrack.title || nextTrack.filename}
                    </span>
                  </div>
                )}
              </div>

              {/* ================================================================= */}
              {/* MINI RESUMEN TRANSPARENTE: ANTERIOR, ACTUAL, SIGUIENTE */}
              {/* (Solicitado por el usuario: transparente, ocultable y de 3 temas) */}
              {/* ================================================================= */}
              {showMiniSummary && (
                <div className="mt-8 rounded-lg bg-white/[0.02] border border-white/[0.08] backdrop-blur-xl p-3 sm:p-4 shadow-[0_15px_35px_rgba(0,0,0,0.6)] animate-fade-in transition-all">
                  <div className="flex items-center justify-between mb-2 px-2 text-[10px] font-mono uppercase text-slate-400 font-bold tracking-wider">
                    <span>Resumen de Pista en Reproductor</span>
                    <span className="text-emerald-400 font-normal">
                      Posición {queueIndex >= 0 ? queueIndex + 1 : 0} de {queue.length}
                    </span>
                  </div>

                  <div className="divide-y divide-white/[0.04] text-xs font-mono">
                    {/* 1. Tema Anterior */}
                    <div
                      onClick={() => prevTrack && playTrack(prevTrack, queue)}
                      className={`py-2 px-2.5 rounded-lg flex items-center justify-between transition group ${
                        prevTrack
                          ? "hover:bg-white/[0.04] cursor-pointer text-slate-400 hover:text-slate-200"
                          : "opacity-40 text-slate-600 cursor-default"
                      }`}
                      title={prevTrack ? "Reproducir tema anterior" : "No hay tema anterior"}
                    >
                      <div className="flex items-center gap-3 truncate pr-4">
                        <Play className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 flex-shrink-0" />
                        <span className="text-slate-500 w-7">{prevTrack ? `${prevTrackNumber}—` : "—"}</span>
                        <span className="truncate">
                          {prevTrack ? (prevTrack.title || prevTrack.filename) : "(Inicio de la lista)"}
                        </span>
                        {prevTrack?.format && (
                          <FormatBadge
                            format={prevTrack.format}
                            bitrateKbps={prevTrack.bitrate_kbps}
                            size="xs"
                          />
                        )}
                      </div>
                      <span className="text-slate-500 tabular-nums flex-shrink-0">
                        {prevTrack ? formatDuration(prevTrack.duration_secs) : "--:--"}
                      </span>
                    </div>

                    {/* 2. Tema Sonando Ahora (Highlight Activo con Borde y Transparencia) */}
                    <div
                      onClick={togglePlay}
                      className="py-2.5 px-2.5 my-0.5 rounded-lg bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between text-white font-semibold cursor-pointer shadow-sm group"
                      title={isPlaying ? "Pausar" : "Reanudar"}
                    >
                      <div className="flex items-center gap-3 truncate pr-4">
                        {isPlaying ? (
                          <Pause className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400 flex-shrink-0 animate-pulse" />
                        ) : (
                          <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400 flex-shrink-0 ml-0.5" />
                        )}
                        <span className="text-emerald-400 font-bold w-7">{currentTrackNumber}—</span>
                        <span className="truncate text-white group-hover:text-emerald-200">
                          {currentTrack ? (currentTrack.title || currentTrack.filename) : "Ninguna canción activa"}
                        </span>
                        {currentTrack?.format && (
                          <FormatBadge
                            format={currentTrack.format}
                            bitrateKbps={currentTrack.bitrate_kbps}
                            size="xs"
                          />
                        )}
                      </div>
                      <span className="text-emerald-400 font-bold tabular-nums flex-shrink-0">
                        {currentTrack ? formatDuration(currentTrack.duration_secs || duration) : "--:--"}
                      </span>
                    </div>

                    {/* 3. Tema Siguiente */}
                    <div
                      onClick={() => nextTrack && playTrack(nextTrack, queue)}
                      className={`py-2 px-2.5 rounded-lg flex items-center justify-between transition group ${
                        nextTrack
                          ? "hover:bg-white/[0.04] cursor-pointer text-slate-400 hover:text-slate-200"
                          : "opacity-40 text-slate-600 cursor-default"
                      }`}
                      title={nextTrack ? "Reproducir tema siguiente" : "No hay tema siguiente"}
                    >
                      <div className="flex items-center gap-3 truncate pr-4">
                        <Play className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 flex-shrink-0" />
                        <span className="text-slate-500 w-7">{nextTrack ? `${nextTrackNumber}—` : "—"}</span>
                        <span className="truncate">
                          {nextTrack ? (nextTrack.title || nextTrack.filename) : "(Fin de la lista)"}
                        </span>
                        {nextTrack?.format && (
                          <FormatBadge
                            format={nextTrack.format}
                            bitrateKbps={nextTrack.bitrate_kbps}
                            size="xs"
                          />
                        )}
                      </div>
                      <span className="text-slate-500 tabular-nums flex-shrink-0">
                        {nextTrack ? formatDuration(nextTrack.duration_secs) : "--:--"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Botón de acceso rápido a letras */}
              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewMode("lyrics")}
                  className="px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-emerald-300 text-xs font-mono font-bold flex items-center gap-2 transition active:scale-95 shadow-md"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Ver Letras con Animación Karaoke</span>
                </button>

                {currentTrack && (
                  <button
                    type="button"
                    onClick={fetchLyricsOnline}
                    disabled={isLoadingLyrics}
                    className="px-3 py-2 rounded-xl bg-black/40 hover:bg-black/60 border border-white/[0.08] text-slate-400 hover:text-white text-xs font-mono flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{isLoadingLyrics ? "Buscando..." : "Buscar Letra Online"}</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* ================================================================= */
            /* VISTA DE LETRAS SINCRONIZADAS (KARAOKE) CON ANIMACIÓN FLUIDA */
            /* ================================================================= */
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-4">
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-300 font-bold uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Letras Sincronizadas</span>
                  {lyrics?.synced ? (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/30 text-[9px]">
                      LRC Sincronizado
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/30 text-[9px]">
                      Interpolación Progresiva
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={fetchLyricsOnline}
                    disabled={isLoadingLyrics}
                    className="px-3 py-1 bg-black/40 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 rounded-lg text-xs font-mono flex items-center gap-1.5 transition"
                  >
                    <Search className="w-3 h-3 text-emerald-400" />
                    <span>{isLoadingLyrics ? "Buscando..." : "Actualizar Letra"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewMode("info")}
                    className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-mono transition"
                  >
                    Volver a Ficha
                  </button>
                </div>
              </div>

              {/* Scrollable Karaoke Area */}
              <div
                ref={lyricsContainerRef}
                className="flex-1 overflow-y-auto px-4 py-8 flex flex-col items-center text-center space-y-5 scroll-smooth"
              >
                {isLoadingLyrics ? (
                  <div className="my-auto flex flex-col items-center justify-center text-emerald-300 gap-3">
                    <div className="w-7 h-7 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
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
                        className={`cursor-pointer transition-all duration-300 max-w-2xl px-6 py-2.5 rounded-2xl ${
                          isActive
                            ? "text-2xl sm:text-3xl md:text-4xl font-extrabold text-emerald-300 drop-shadow-[0_0_25px_rgba(52,211,153,0.6)] scale-[1.03] bg-emerald-950/40 border border-emerald-500/40 shadow-xl"
                            : isPast
                            ? "text-base sm:text-lg font-medium text-slate-400 hover:text-slate-200"
                            : "text-base sm:text-lg font-medium text-slate-600 hover:text-slate-400 opacity-60"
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
                      className="px-4 py-2 bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg transition active:scale-95"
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
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. SLIDE-OUT QUEUE DRAWER (Barra lateral desplegable con botón) */}
      {/* (Solicitado por el usuario: que aparezca escondida con un botón) */}
      {/* ========================================================================= */}
      {showQueueDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end animate-fade-in">
          {/* Backdrop semi-transparente para cerrar al hacer clic afuera */}
          <div
            onClick={() => setShowQueueDrawer(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
          />

          {/* Panel Lateral Desplegable */}
          <aside className="relative w-80 md:w-96 h-full bg-[#090d12]/95 backdrop-blur-2xl border-l border-white/[0.12] shadow-[-15px_0_40px_rgba(0,0,0,0.85)] flex flex-col z-10 animate-in slide-in-from-right duration-300">
            {/* Cabecera del Drawer con Botón "+" de Añadir */}
            <div className="p-4 border-b border-white/[0.08] flex items-center justify-between bg-black/40 flex-shrink-0">
              <div className="flex items-center gap-2 text-white font-bold text-xs uppercase tracking-wider font-mono">
                <ListMusic className="w-4 h-4 text-emerald-400" />
                <span>Cola en Curso ({queue.length})</span>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Botón "+" para Buscar y Añadir Música Escaneada */}
                <button
                  type="button"
                  onClick={() => setShowAddPanel(!showAddPanel)}
                  className={`p-1.5 rounded-lg border transition active:scale-95 ${
                    showAddPanel
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                      : "text-slate-400 hover:text-white border-white/[0.08] bg-black/40 hover:bg-white/[0.08]"
                  }`}
                  title={showAddPanel ? "Cerrar buscador de música" : "Añadir temas desde la biblioteca"}
                >
                  <Plus className="w-4 h-4" />
                </button>

                {queue.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsConfirmClearOpen(true)}
                    className="p-1.5 hover:text-rose-400 text-slate-500 rounded-lg hover:bg-white/[0.05] transition active:scale-95"
                    title="Vaciar cola de reproducción"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowQueueDrawer(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.08] transition active:scale-95"
                  title="Cerrar barra lateral"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Panel Desplegable para Buscar y Añadir Temas Escaneados a la Cola */}
            {showAddPanel && (
              <div className="p-3 border-b border-white/[0.08] bg-[#0a0f15] flex flex-col gap-2 flex-shrink-0 animate-fade-in">
                <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300 font-bold">
                  <div className="flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Añadir Música Escaneada</span>
                  </div>
                  <span className="text-slate-500 font-normal">
                    {tracks.length} en biblioteca
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={librarySearch}
                    onChange={(e) => setLibrarySearch(e.target.value)}
                    placeholder="Buscar tema, artista o álbum..."
                    className="w-full bg-black/80 border border-white/[0.1] rounded-lg pl-8 pr-7 py-1.5 text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-emerald-400"
                    autoFocus
                  />
                  {librarySearch && (
                    <button
                      type="button"
                      onClick={() => setLibrarySearch("")}
                      className="absolute right-2.5 top-2 text-xs text-slate-500 hover:text-white"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Lista de Resultados de la Biblioteca */}
                <div className="max-h-48 overflow-y-auto divide-y divide-white/[0.04] bg-black/50 rounded-lg border border-white/[0.06] text-xs">
                  {filteredLibraryTracks.length === 0 ? (
                    <div className="p-4 text-center text-slate-500 text-[11px] italic">
                      {librarySearch ? "No se encontraron coincidencias" : "Escribe para buscar temas..."}
                    </div>
                  ) : (
                    filteredLibraryTracks.map((track) => {
                      const isAdded = addedPath === track.path;

                      return (
                        <div
                          key={track.path}
                          className="p-2 flex items-center justify-between gap-2 hover:bg-white/[0.04] transition"
                        >
                          <div className="truncate min-w-0 pr-2">
                            <p className="font-semibold text-white truncate text-xs">
                              {track.title || track.filename}
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono truncate">
                              {track.artist || "Desconocido"} {track.album ? `· ${track.album}` : ""}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {track.format && (
                              <FormatBadge
                                format={track.format}
                                bitrateKbps={track.bitrate_kbps}
                                size="xs"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                addToQueue(track);
                                setAddedPath(track.path);
                                setTimeout(() => setAddedPath(null), 1500);
                              }}
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition active:scale-95 flex items-center gap-1 ${
                                isAdded
                                  ? "bg-emerald-500 text-slate-950 shadow-[0_0_8px_rgba(52,211,153,0.5)]"
                                  : "bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/30"
                              }`}
                            >
                              {isAdded ? (
                                "✓ Añadido"
                              ) : (
                                <>
                                  <Plus className="w-3 h-3" />
                                  <span>Añadir</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Buscador dentro de la Cola */}
            <div className="p-3 border-b border-white/[0.06] bg-black/20 flex-shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
                <input
                  type="text"
                  value={queueSearch}
                  onChange={(e) => setQueueSearch(e.target.value)}
                  placeholder="Buscar en la cola..."
                  className="w-full bg-black/80 border border-white/[0.1] rounded-lg pl-8 pr-7 py-1.5 text-xs text-white placeholder-slate-500 font-mono focus:outline-none focus:border-emerald-400"
                />
                {queueSearch && (
                  <button
                    type="button"
                    onClick={() => setQueueSearch("")}
                    className="absolute right-2.5 top-2 text-xs text-slate-500 hover:text-white"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Lista Scrollable de Canciones en Cola */}
            <div className="flex-1 overflow-y-auto divide-y divide-white/[0.04] p-1 text-xs">
              {queue.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 italic">
                  La cola está vacía. Añade temas desde el Explorador o Editor.
                </div>
              ) : filteredQueue.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 italic">
                  No se encontraron canciones que coincidan con la búsqueda.
                </div>
              ) : (
                filteredQueue.map((track, idx) => {
                  const isCurrent = currentTrack?.path === track.path;

                  return (
                    <div
                      key={`${track.path}-${idx}`}
                      onDoubleClick={() => playTrack(track, queue)}
                      className={`p-2.5 rounded-lg flex items-center justify-between gap-2.5 cursor-pointer transition active:scale-[0.99] ${
                        isCurrent
                          ? "bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 font-semibold"
                          : "hover:bg-white/[0.04] text-slate-300"
                      }`}
                      title="Doble clic para reproducir"
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <span className="font-mono text-[10px] text-slate-500 w-5 text-center flex-shrink-0">
                          {isCurrent && isPlaying ? (
                            <span className="text-emerald-400 font-bold animate-pulse">▶</span>
                          ) : (
                            idx + 1
                          )}
                        </span>
                        <div className="truncate">
                          <p className="font-medium text-white truncate text-xs">
                            {track.title || track.filename}
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono truncate">
                            {track.artist || "Desconocido"}
                            {track.album ? ` · ${track.album}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {track.format && (
                          <FormatBadge
                            format={track.format}
                            bitrateKbps={track.bitrate_kbps}
                            size="xs"
                          />
                        )}
                        <span className="text-[10px] font-mono text-slate-500 tabular-nums">
                          {formatDuration(track.duration_secs)}
                        </span>

                        {/* Botón Eliminar de la Cola con Confirmación */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTrackToDelete({ track, index: idx });
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-500/20 hover:text-rose-400 text-slate-500 transition active:scale-90"
                          title="Quitar este tema de la cola"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pie del Drawer con Resumen de Pistas */}
            <div className="p-3 border-t border-white/[0.08] bg-black/40 flex items-center justify-between text-[11px] font-mono text-slate-400 flex-shrink-0">
              <span>{queue.length} temas en cola</span>
              {currentTrack && (
                <span className="text-emerald-400 truncate max-w-[150px]">
                  {currentTrack.title || currentTrack.filename}
                </span>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Modal de confirmación para eliminar tema individual de la cola */}
      <ConfirmModal
        isOpen={trackToDelete !== null}
        title="Quitar tema de la cola"
        message={`¿Estás seguro de que deseas quitar "${
          trackToDelete?.track.title || trackToDelete?.track.filename || "esta canción"
        }" de la lista de reproducción?`}
        confirmText="Quitar de la lista"
        cancelText="Cancelar"
        variant="warning"
        onConfirm={() => {
          if (trackToDelete) {
            removeFromQueue(trackToDelete.index);
            setTrackToDelete(null);
          }
        }}
        onClose={() => setTrackToDelete(null)}
      />

      {/* Modal de confirmación para vaciar toda la cola */}
      <ConfirmModal
        isOpen={isConfirmClearOpen}
        title="Vaciar cola de reproducción"
        message="¿Estás seguro de que deseas vaciar toda la lista de canciones en reproducción?"
        confirmText="Vaciar lista"
        cancelText="Cancelar"
        variant="danger"
        onConfirm={() => {
          clearQueue();
          setIsConfirmClearOpen(false);
        }}
        onClose={() => setIsConfirmClearOpen(false)}
      />
    </div>
  );
};
