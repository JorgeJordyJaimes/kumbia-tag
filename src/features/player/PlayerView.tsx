import React, { useEffect, useState, useRef } from "react";
import {
  ArrowLeft,
  X,
  Play,
  Pause,
  ListMusic,
  Search,
  Trash2,
  Eye,
  EyeOff,
  Disc,
  Plus,
  SlidersHorizontal,
  Edit3,
  AudioLines,
  Keyboard,
  Sliders,
  Laptop,
  Monitor,
  Activity,
  Sparkles,
} from "lucide-react";
import { KaraokeStage } from "./KaraokeStage";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { useNavigationStore } from "../../stores/useNavigationStore";
import { useEqualizerStore } from "../../stores/useEqualizerStore";
import { SpectrumVisualizer } from "../../components/SpectrumVisualizer";
import { FormatBadge } from "../../components/FormatBadge";
import { ConfirmModal } from "../../components/ConfirmModal";
import { AudioMetadata } from "../../types";
import { ipc } from "../../lib/ipc";
import { formatDuration } from "../../lib/format";
import { useSettingsStore, KaraokeGradientPalette, KaraokeLyricColor, KaraokeLyricStyle } from "../../stores/useSettingsStore";
import { KARAOKE_PALETTES } from "./KaraokeAuroraBackground";
import { KARAOKE_LYRIC_COLORS } from "./lyricColors";
import { useShallow } from "zustand/react/shallow";
import type { LyricLine } from "../../services/lyricsService";
import { openCalibration } from "../lyrics-calibration/openCalibration";
import type { CalibrationMode } from "../lyrics-calibration/types";

const EMPTY_LINES: LyricLine[] = [];

export type PlayerDensityMode = "laptop" | "monitor";

export const PlayerView: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    duration,
    queue,
    queueIndex,
    playTrack,
    togglePlay,
    clearQueue,
    addToQueue,
    removeFromQueue,
    seek,
    lyrics,
    activeLyricIndex,
    fetchLyricsOnline,
    isLoadingLyrics,
  } = usePlayerStore(
    useShallow((s) => ({
      currentTrack: s.currentTrack,
      isPlaying: s.isPlaying,
      duration: s.duration,
      queue: s.queue,
      queueIndex: s.queueIndex,
      playTrack: s.playTrack,
      togglePlay: s.togglePlay,
      clearQueue: s.clearQueue,
      addToQueue: s.addToQueue,
      removeFromQueue: s.removeFromQueue,
      seek: s.seek,
      lyrics: s.lyrics,
      activeLyricIndex: s.activeLyricIndex,
      fetchLyricsOnline: s.fetchLyricsOnline,
      isLoadingLyrics: s.isLoadingLyrics,
    }))
  );

  const { tracks } = useLibraryStore();
  const { setActiveTab } = useNavigationStore();
  const { setIsOpen: setIsEqOpen } = useEqualizerStore();

  // State
  const [coverBase64, setCoverBase64] = useState<string | null>(null);
  const [showQueueDrawer, setShowQueueDrawer] = useState<boolean>(false);
  const [showToolsDrawer, setShowToolsDrawer] = useState<boolean>(false);
  const [showMiniSummary, setShowMiniSummary] = useState<boolean>(true);
  const [queueSearch, setQueueSearch] = useState<string>("");

  // Densidad de pantalla y fondo de escenario (centralizado en useSettingsStore)
  const {
    densityMode,
    karaokeGradientEnabled,
    setKaraokeGradientEnabled,
    karaokeGradientAnimated,
    setKaraokeGradientAnimated,
    karaokeGradientPalette,
    setKaraokeGradientPalette,
    karaokeLyricColor,
    setKaraokeLyricColor,
    karaokeLyricStyle,
    setKaraokeLyricStyle,
  } = useSettingsStore();
  const isLaptop = densityMode === "laptop";

  // Queue manipulation states
  const [showAddPanel, setShowAddPanel] = useState<boolean>(false);
  const [librarySearch, setLibrarySearch] = useState<string>("");
  const [addedPath, setAddedPath] = useState<string | null>(null);
  const [trackToDelete, setTrackToDelete] = useState<{
    track: AudioMetadata;
    index: number;
  } | null>(null);
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState<boolean>(false);

  // Referencias para el mini resumen scrollable de 3 temas
  const miniQueueListRef = useRef<HTMLDivElement>(null);
  const activeTrackItemRef = useRef<HTMLDivElement>(null);

  // Auto-scroll suave para mantener la pista activa visible en el recuadro de 3 temas
  useEffect(() => {
    if (activeTrackItemRef.current && miniQueueListRef.current) {
      activeTrackItemRef.current.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [queueIndex]);

  // Load cover art on demand
  useEffect(() => {
    let cancelled = false;
    if (currentTrack) {
      if (currentTrack.cover_base64) {
        setCoverBase64(currentTrack.cover_base64);
      } else if (currentTrack.has_cover) {
        (async () => {
          try {
            const b64 = await ipc.tags.readTrackCover(currentTrack.path);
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

  // Sincronizar metadatos y letras si cambiaron en la biblioteca mientras la vista no estaba activa
  useEffect(() => {
    if (currentTrack) {
      const normalize = (p?: string) => (p ? p.replace(/\\/g, "/").toLowerCase() : "");
      const libTrack = tracks.find((t) => normalize(t.path) === normalize(currentTrack.path));
      if (libTrack) {
        const lyricsDiff =
          typeof libTrack.lyrics === "string" &&
          libTrack.lyrics.trim().length > 0 &&
          libTrack.lyrics !== currentTrack.lyrics;
        const coverDiff =
          Boolean(libTrack.cover_base64) && libTrack.cover_base64 !== currentTrack.cover_base64;
        const metaDiff =
          (Boolean(libTrack.title) && libTrack.title !== currentTrack.title) ||
          (Boolean(libTrack.artist) && libTrack.artist !== currentTrack.artist) ||
          (Boolean(libTrack.album) && libTrack.album !== currentTrack.album);
        if (lyricsDiff || coverDiff || metaDiff) {
          usePlayerStore.getState().syncTrackMetadata(libTrack);
        }
      }
    }
  }, [currentTrack?.path, tracks]);

  // Context next track for peek preview
  const nextTrack =
    queueIndex >= 0 && queueIndex < queue.length - 1 ? queue[queueIndex + 1] : null;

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

  // Abre el estudio de calibración a pantalla completa en el modo pedido.
  // El reproductor principal se pausa dentro de `openCalibration`.
  const openCalibrationStudio = (mode: CalibrationMode) => {
    setShowToolsDrawer(false);
    void openCalibration({
      tracks: useLibraryStore.getState().tracks,
      visiblePaths: useLibraryStore.getState().orderedVisiblePaths,
      currentPath: usePlayerStore.getState().currentTrack?.path,
      track: usePlayerStore.getState().currentTrack ?? undefined,
      initialLyrics: usePlayerStore.getState().lyrics?.raw,
      mode,
    });
  };

  /**
   * Abre el estudio en el modo que decida `openCalibration` según la letra.
   * Es el acceso universal: con letra vacía abre el modo Texto para escribirla.
   */
  const openCalibrationAuto = () => {
    setShowToolsDrawer(false);
    void openCalibration({
      tracks: useLibraryStore.getState().tracks,
      visiblePaths: useLibraryStore.getState().orderedVisiblePaths,
      currentPath: usePlayerStore.getState().currentTrack?.path,
      track: usePlayerStore.getState().currentTrack ?? undefined,
      initialLyrics: usePlayerStore.getState().lyrics?.raw,
    });
  };

  return (
    <div className="relative flex-1 w-full h-full flex overflow-hidden bg-[#050505] text-slate-100 select-none">
      {/* ========================================================================= */}
      {/* 1. LEFT HALF: LARGE STATIC COVER IMAGE (Sin recorte, sin zoom, 100% nítida y sin oscurecimiento de esquinas) */}
      {/* ========================================================================= */}
      <div className={`relative w-full md:w-1/2 h-full flex-shrink-0 overflow-hidden bg-slate-100 dark:bg-[#040404] flex items-center justify-center border-r border-slate-200 dark:border-white/[0.08] ${
        isLaptop ? "p-3 sm:p-4 md:p-5" : "p-4 sm:p-6 md:p-8"
      }`}>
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
          <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-100 via-slate-200 to-slate-100 dark:from-[#1c080e] dark:via-[#0d0714] dark:to-[#040810] relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(244,63,94,0.18),transparent_60%)] pointer-events-none" />
            <div className="w-36 h-36 rounded-full border border-slate-300 dark:border-white/10 flex items-center justify-center shadow-xl bg-white dark:bg-[#07090d] relative z-10">
              <Disc className="w-16 h-16 text-rose-500/70" />
            </div>
            <p className="mt-4 text-xs font-mono tracking-widest text-slate-400 uppercase relative z-10">
              {currentTrack?.album || "KUMBIA TAG PRO"}
            </p>
          </div>
        )}

        {/* Overlay Superior Izquierdo: Botón Volver y Marca */}
        <div className={`absolute ${isLaptop ? "top-3 left-3 sm:top-4 sm:left-4" : "top-6 left-6"} z-20 flex items-center gap-3 sm:gap-4`}>
          <button
            type="button"
            onClick={() => setActiveTab("explorer")}
            className={`flex items-center gap-2 ${
              isLaptop ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
            } rounded-full bg-white/90 hover:bg-white border border-slate-300 text-slate-800 dark:bg-black/50 dark:hover:bg-black/70 dark:border-white/20 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-300 transition-all active:scale-95 font-bold tracking-wider uppercase shadow-md group`}
            title="Volver a la vista del Explorador"
          >
            <ArrowLeft className={`${isLaptop ? "w-3.5 h-3.5" : "w-4 h-4"} text-slate-800 dark:text-white group-hover:-translate-x-0.5 transition-transform`} />
            <span>Volver</span>
          </button>

          <span className={`${isLaptop ? "text-[10px]" : "text-[11px]"} font-mono font-bold tracking-widest uppercase text-slate-700 dark:text-white/70 drop-shadow-sm`}>
            KumbiaTag
          </span>
        </div>

        {/* Overlay Superior Derecho: Número de pista estilizado (#02 estilo referencia grande) */}
        <div className={`absolute ${isLaptop ? "top-3 right-4 md:top-4 md:right-5" : "top-5 right-6 md:top-6 md:right-8"} z-20 pointer-events-none select-none`}>
          <span className={`font-mono font-black ${
            isLaptop ? "text-4xl sm:text-5xl md:text-6xl" : "text-5xl sm:text-6xl md:text-7xl lg:text-8xl"
          } text-rose-500/85 drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] tracking-tighter`}>
            #{currentTrackNumber}
          </span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. RIGHT HALF: EDITORIAL TRACK HEADLINE, MINI SUMMARY & LYRICS (A TODO LO ANCHO) */}
      {/* ========================================================================= */}
      <div className={`relative flex-1 h-full flex flex-col ${
        isLaptop ? "p-2 sm:p-3 md:p-3.5" : "p-4 sm:p-6 md:p-8"
      } overflow-hidden bg-slate-100 dark:bg-[#040404]`}>
        {/* Subtle Ambient Radial Backlight (Optimizado sin desenfoques pesados de GPU) */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.06),transparent_70%)] pointer-events-none" />

        {/* Tarjeta a todo lo ancho simétrica en altura con la portada */}
        <div className={`w-full h-full flex flex-col ${
          isLaptop
            ? "rounded-xl md:rounded-2xl p-2.5 sm:p-3 md:p-3.5 gap-2"
            : "rounded-2xl md:rounded-3xl p-4 sm:p-5 md:p-6 gap-3 sm:gap-4"
        } overflow-hidden relative shadow-2xl transition-all duration-300 bg-white/95 dark:bg-[#0b0f17]/95 backdrop-blur-2xl border border-slate-200/90 dark:border-white/[0.08] shadow-[0_20px_50px_rgba(0,0,0,0.08)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85)] ring-1 ring-slate-900/5 dark:ring-white/10 group/card`}>
          
          {/* ========================================================================= */}
          {/* 1. CABECERA SUPERIOR INTEGRADA (Selector Densidad, Herramientas, Cola) */}
          {/* ========================================================================= */}
          <div className="w-full flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2">
              <span className={`${isLaptop ? "text-[10px]" : "text-[11px]"} font-mono font-bold tracking-widest uppercase text-slate-400 dark:text-slate-500`}>
                Ficha Fonográfica
              </span>
              {currentTrack?.bpm && (
                <span className={`${isLaptop ? "text-[9.5px] px-1.5 py-0.5" : "text-[10px] px-2 py-0.5"} font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded font-bold`}>
                  {currentTrack.bpm.toFixed(0)} BPM
                </span>
              )}

              {/* Botón Cola de Reproducción (movido desde la cabecera derecha) */}
              <button
                type="button"
                onClick={() => setShowQueueDrawer(true)}
                className={`p-1.5 sm:px-2.5 sm:py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 dark:bg-black/60 dark:hover:bg-black/80 dark:border-white/15 dark:text-slate-200 ${isLaptop ? "text-[11px]" : "text-xs"} font-semibold backdrop-blur-md transition shadow-sm active:scale-95 flex items-center gap-1.5`}
                title="Abrir cola de reproducción"
              >
                <ListMusic className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden sm:inline">Cola ({queue.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Botón Herramientas */}
              <button
                type="button"
                onClick={() => setShowToolsDrawer(true)}
                className={`p-1.5 sm:px-2.5 sm:py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 dark:bg-black/60 dark:hover:bg-black/80 dark:border-white/15 dark:text-slate-200 ${isLaptop ? "text-[11px]" : "text-xs"} font-semibold backdrop-blur-md transition shadow-sm active:scale-95 flex items-center gap-1.5`}
                title="Abrir panel de herramientas y ajustes (calibrar, editar timestamps, ecualizador, LRCLIB)"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden sm:inline">Herramientas</span>
              </button>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 2. FICHA EDITORIAL + COLA DE 3 TEMAS (COMPACTA, RESUMEN FIJO DE 3 TEMAS) */}
          {/* ========================================================================= */}
          <div className={`w-full flex-shrink-0 flex flex-col ${
            isLaptop ? "gap-1.5 sm:gap-2" : "gap-2.5 sm:gap-3"
          } animate-fade-in`}>
            {/* Ficha Editorial */}
            <div className="w-full flex-shrink-0">
              {/* Nombre del Grupo en grande y en itálica con color verde neón esmeralda */}
              {currentTrack && (
                <div className={isLaptop ? "mb-0.5 sm:mb-1" : "mb-1 sm:mb-1.5"}>
                  <h2
                    className={`font-serif italic font-bold ${
                      isLaptop
                        ? "text-2xl sm:text-3xl md:text-4xl leading-tight"
                        : "text-3xl sm:text-4xl md:text-5xl lg:text-6xl leading-[1.08]"
                    } text-emerald-500 dark:text-emerald-400 tracking-tight drop-shadow-[0_4px_24px_rgba(52,211,153,0.35)] select-text`}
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
                      colorClass: "text-sky-500 dark:text-sky-400",
                    });
                  }

                  // 2. Álbum (Violeta Orquídea / Malva)
                  if (currentTrack.album && currentTrack.album.trim()) {
                    items.push({
                      key: "album",
                      label: "Álbum",
                      value: currentTrack.album,
                      colorClass: "text-purple-500 dark:text-purple-300",
                    });
                  }

                  // 3. Año (Rojo Coral Neón)
                  if (currentTrack.year) {
                    items.push({
                      key: "year",
                      label: "Año",
                      value: String(currentTrack.year),
                      colorClass: "text-rose-500 dark:text-rose-400 font-bold",
                    });
                  }

                  // 4. Sello Discográfico (Dorado Ámbar)
                  if (currentTrack.publisher && currentTrack.publisher.trim()) {
                    items.push({
                      key: "publisher",
                      label: "Sello",
                      value: currentTrack.publisher,
                      colorClass: "text-amber-500 dark:text-amber-400",
                    });
                  }

                  // 5. Género (Naranja Mandarina)
                  if (currentTrack.genre && currentTrack.genre.trim()) {
                    items.push({
                      key: "genre",
                      label: "Género",
                      value: currentTrack.genre,
                      colorClass: "text-orange-500 dark:text-orange-400",
                    });
                  }

                  // Fallback si no tiene metadatos adicionales
                  if (items.length === 0) {
                    items.push({
                      key: "year-fallback",
                      label: "Año",
                      value: "SINGLE",
                      colorClass: "text-rose-500 dark:text-rose-400 font-bold",
                    });
                  }
                }

                if (items.length === 0) return null;

                return (
                  <div className={`flex flex-wrap items-center ${
                    isLaptop ? "gap-2 text-[11px] sm:text-xs" : "gap-2 text-xs md:text-sm"
                  } font-mono tracking-widest uppercase font-semibold text-slate-500 dark:text-slate-400`}>
                    {items.map((item, idx) => (
                      <React.Fragment key={item.key}>
                        {idx > 0 && <span className="text-slate-400 dark:text-slate-600 select-none">/</span>}
                        <span className={item.colorClass} title={item.label}>
                          {item.value}
                        </span>
                      </React.Fragment>
                    ))}
                  </div>
                );
              })()}

              {/* Giant Editorial Title with Next Track Sneak Peek */}
              <div className={`${isLaptop ? "mt-1" : "mt-1.5"} flex items-baseline justify-between gap-4`}>
                <h1 className={`${
                  isLaptop
                    ? "text-xl sm:text-2xl md:text-3xl"
                    : "text-2xl sm:text-3xl md:text-4xl lg:text-5xl"
                } font-black text-slate-900 dark:text-white tracking-tight leading-none uppercase drop-shadow-sm truncate`}>
                  <span className="text-slate-400 dark:text-slate-500 mr-2">{currentTrackNumber}—</span>
                  <span>{currentTrack?.title || currentTrack?.filename || "Sin Reproducción"}</span>
                </h1>

                {/* Peeking Next Track Title in Muted Stencil Style */}
                {nextTrack && (
                  <div
                    onClick={() => playTrack(nextTrack, queue)}
                    className="hidden xl:flex items-baseline gap-1 text-slate-400 dark:text-slate-600 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer select-none transition flex-shrink-0"
                    title={`Siguiente: ${nextTrack.title || nextTrack.filename}`}
                  >
                    <span className={`${isLaptop ? "text-sm" : "text-lg"} font-bold font-mono text-slate-400 dark:text-slate-700`}>
                      {nextTrackNumber}—
                    </span>
                    <span className={`${isLaptop ? "text-sm max-w-[110px]" : "text-xl max-w-[140px]"} font-black uppercase tracking-tight truncate`}>
                      {nextTrack.title || nextTrack.filename}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Listado de 3 Temas con Scroll (Exactamente 3 filas visibles) */}
            {showMiniSummary && (
              <div className={`w-full rounded-xl bg-slate-50/80 dark:bg-black/35 border border-slate-200/80 dark:border-white/[0.08] ${
                isLaptop ? "p-1.5" : "p-2 sm:p-2.5"
              } shadow-sm dark:shadow-[0_10px_25px_rgba(0,0,0,0.5)] flex-shrink-0 animate-fade-in`}>
                <div className={`flex items-center justify-between ${
                  isLaptop ? "mb-0.5 px-1.5 text-[9.5px]" : "mb-1 px-2 text-[10px]"
                } font-mono uppercase text-slate-500 dark:text-slate-400 font-bold tracking-wider`}>
                  <span>Resumen de Pista en Reproductor</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-normal">
                    Posición {queueIndex >= 0 ? queueIndex + 1 : 0} de {queue.length}
                  </span>
                </div>

                {/* Contenedor con altura fija para exactamente 3 filas visibles con scroll vertical */}
                <div
                  ref={miniQueueListRef}
                  className={`${
                    isLaptop ? "h-[90px] text-[11px]" : "h-[114px] text-xs"
                  } overflow-y-auto overflow-x-hidden scrollbar-thin divide-y divide-slate-200/60 dark:divide-white/[0.04] font-mono pr-0.5 snap-y snap-mandatory`}
                >
                  {queue.length > 0 ? (
                    queue.map((track, idx) => {
                      const isCurrent = idx === queueIndex;
                      const trackNum = track.track_number
                        ? String(track.track_number).padStart(2, "0")
                        : String(idx + 1).padStart(2, "0");

                      return (
                        <div
                          key={`${track.path}-${idx}`}
                          ref={isCurrent ? activeTrackItemRef : null}
                          onClick={() => {
                            if (isCurrent) {
                              togglePlay();
                            } else {
                              playTrack(track, queue);
                            }
                          }}
                          className={`${
                            isLaptop ? "h-[30px] px-2" : "h-[38px] px-2.5"
                          } snap-start rounded-lg flex items-center justify-between transition group cursor-pointer ${
                            isCurrent
                              ? "bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-400/40 text-slate-900 dark:text-white font-bold shadow-sm"
                              : "hover:bg-slate-200/50 dark:hover:bg-white/[0.04] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                          }`}
                          title={isCurrent ? (isPlaying ? "Pausar" : "Reanudar") : `Reproducir: ${track.title || track.filename}`}
                        >
                          <div className="flex items-center gap-2.5 truncate pr-3">
                            {isCurrent ? (
                              isPlaying ? (
                                <Pause className={`${isLaptop ? "w-3 h-3" : "w-3.5 h-3.5"} text-emerald-500 fill-emerald-500 flex-shrink-0 animate-pulse`} />
                              ) : (
                                <Play className={`${isLaptop ? "w-3 h-3" : "w-3.5 h-3.5"} text-emerald-500 fill-emerald-500 flex-shrink-0 ml-0.5`} />
                              )
                            ) : (
                              <Play className={`${isLaptop ? "w-3 h-3" : "w-3.5 h-3.5"} text-slate-400 dark:text-slate-500 group-hover:text-emerald-400 flex-shrink-0`} />
                            )}
                            <span className={`${isLaptop ? "w-6" : "w-7"} flex-shrink-0 ${isCurrent ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-400 dark:text-slate-500"}`}>
                              {trackNum}—
                            </span>
                            <span className="truncate">
                              {track.title || track.filename}
                            </span>
                            {track.format && (
                              <FormatBadge
                                format={track.format}
                                bitrateKbps={track.bitrate_kbps}
                                size="xs"
                              />
                            )}
                          </div>
                          <span className={`tabular-nums flex-shrink-0 ${
                            isLaptop ? "text-[10px]" : "text-[11px]"
                          } ${isCurrent ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-400 dark:text-slate-500"}`}>
                            {formatDuration(track.duration_secs)}
                          </span>
                        </div>
                      );
                    })
                  ) : currentTrack ? (
                    <div className={`${isLaptop ? "h-[30px] px-2 text-[11px]" : "h-[38px] px-2.5 text-xs"} rounded-lg bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-400/40 flex items-center justify-between text-slate-900 dark:text-white font-bold`}>
                      <div className="flex items-center gap-2.5 truncate pr-3">
                        <Play className={`${isLaptop ? "w-3 h-3" : "w-3.5 h-3.5"} text-emerald-500 fill-emerald-500 flex-shrink-0 ml-0.5`} />
                        <span className={`text-emerald-600 dark:text-emerald-400 font-bold ${isLaptop ? "w-6" : "w-7"}`}>{currentTrackNumber}—</span>
                        <span className="truncate">{currentTrack.title || currentTrack.filename}</span>
                      </div>
                      <span className="tabular-nums text-emerald-600 dark:text-emerald-400">{formatDuration(currentTrack.duration_secs || duration)}</span>
                    </div>
                  ) : (
                    <div className={`${isLaptop ? "h-[30px] text-[11px]" : "h-[38px] text-xs"} flex items-center justify-center text-slate-400`}>
                      Cola vacía
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ========================================================================= */}
          {/* 3. SECCIÓN INFERIOR: LIENZO EDITORIAL SEAMLESS (LETRA GRANDE, CENTRADA Y FONDO GRADIENTE) */}
          {/* ========================================================================= */}
          <div className="w-full flex-1 min-h-[200px] overflow-hidden relative flex flex-col pt-1 sm:pt-2 border-t border-slate-200/60 dark:border-white/[0.06] animate-fade-in">
            <KaraokeStage
              lines={lyrics?.lines ?? EMPTY_LINES}
              activeIndex={activeLyricIndex}
              synced={!!lyrics?.synced}
              duration={duration}
              bpm={currentTrack?.bpm ?? null}
              onSeek={seek}
              onFetchOnline={fetchLyricsOnline}
              isLoadingLyrics={isLoadingLyrics}
              isLaptop={isLaptop}
            />
          </div>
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
            className="absolute inset-0 bg-black/60 transition-opacity"
          />

          {/* Panel Lateral Desplegable */}
          <aside className="relative w-80 md:w-96 h-full bg-slate-50 dark:bg-[#090d12] border-l border-slate-200 dark:border-white/[0.12] shadow-xl dark:shadow-[-15px_0_40px_rgba(0,0,0,0.85)] flex flex-col z-10 animate-in slide-in-from-right duration-300">
            {/* Cabecera del Drawer con Botón "+" de Añadir */}
            <div className="p-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-white dark:bg-black/40 flex-shrink-0">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-xs uppercase tracking-wider font-mono">
                <ListMusic className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Cola en Curso ({queue.length})</span>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Botón "+" para Buscar y Añadir Música Escaneada */}
                <button
                  type="button"
                  onClick={() => setShowAddPanel(!showAddPanel)}
                  className={`p-1.5 rounded-lg border transition active:scale-95 ${
                    showAddPanel
                      ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border-emerald-500/40"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border-slate-200 dark:border-white/[0.08] bg-white dark:bg-black/40 hover:bg-slate-100 dark:hover:bg-white/[0.08]"
                  }`}
                  title={showAddPanel ? "Cerrar buscador de música" : "Añadir temas desde la biblioteca"}
                >
                  <Plus className="w-4 h-4" />
                </button>

                {queue.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsConfirmClearOpen(true)}
                    className="p-1.5 hover:text-rose-500 text-slate-400 dark:text-slate-500 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.05] transition active:scale-95"
                    title="Vaciar cola de reproducción"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowQueueDrawer(false)}
                  className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.08] transition active:scale-95"
                  title="Cerrar barra lateral"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Panel Desplegable para Buscar y Añadir Temas Escaneados a la Cola */}
            {showAddPanel && (
              <div className="p-3 border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0a0f15] flex flex-col gap-2 flex-shrink-0 animate-fade-in shadow-inner">
                <div className="flex items-center justify-between text-[11px] font-mono text-emerald-700 dark:text-emerald-300 font-bold">
                  <div className="flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Añadir Música Escaneada</span>
                  </div>
                  <span className="text-slate-500 font-normal">
                    {tracks.length} en biblioteca
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={librarySearch}
                    onChange={(e) => setLibrarySearch(e.target.value)}
                    placeholder="Buscar tema, artista o álbum..."
                    className="w-full bg-slate-50 dark:bg-black/80 border border-slate-200 dark:border-white/[0.1] rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 font-mono focus:outline-none focus:border-emerald-500"
                    autoFocus
                  />
                  {librarySearch && (
                    <button
                      type="button"
                      onClick={() => setLibrarySearch("")}
                      className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Lista de Resultados de la Biblioteca */}
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.04] bg-slate-50 dark:bg-black/50 rounded-lg border border-slate-200 dark:border-white/[0.06] text-xs">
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
                          className="p-2 flex items-center justify-between gap-2 hover:bg-slate-100 dark:hover:bg-white/[0.04] transition"
                        >
                          <div className="truncate min-w-0 pr-2">
                            <p className="font-semibold text-slate-900 dark:text-white truncate text-xs">
                              {track.title || track.filename}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono truncate">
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
                                  : "bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 dark:hover:bg-emerald-900/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30"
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
            <div className="p-3 border-b border-slate-200 dark:border-white/[0.06] bg-slate-100/70 dark:bg-black/20 flex-shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={queueSearch}
                  onChange={(e) => setQueueSearch(e.target.value)}
                  placeholder="Buscar en la cola..."
                  className="w-full bg-white dark:bg-black/80 border border-slate-200 dark:border-white/[0.1] rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 font-mono focus:outline-none focus:border-emerald-500"
                />
                {queueSearch && (
                  <button
                    type="button"
                    onClick={() => setQueueSearch("")}
                    className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-white"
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
            <div className="p-3 border-t border-slate-200 dark:border-white/[0.08] bg-white dark:bg-black/40 flex items-center justify-between text-[11px] font-mono text-slate-500 flex-shrink-0">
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

      {/* ========================================================================= */}
      {/* 4. SLIDE-OUT TOOLS DRAWER (Panel Lateral de Herramientas y Ajustes) */}
      {/* ========================================================================= */}
      {showToolsDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end animate-fade-in">
          <div
            onClick={() => setShowToolsDrawer(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
          />

          <aside className="relative w-80 sm:w-96 h-full bg-slate-50 dark:bg-[#090d12] border-l border-slate-200 dark:border-white/[0.12] shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-300">
            {/* Cabecera del Panel de Herramientas */}
            <div className="p-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-white dark:bg-black/40 flex-shrink-0">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-xs uppercase tracking-wider font-mono">
                <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Herramientas y Ajustes</span>
              </div>

              <button
                type="button"
                onClick={() => setShowToolsDrawer(false)}
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.08] transition active:scale-95"
                title="Cerrar panel de herramientas"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Contenido scrolleable del panel */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* Bloque 1: Modo de Visualización */}
              <div>
                <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-2">
                  Diseño de Pantalla
                </h4>
                <div className="space-y-2">
                  {/* Selector de Densidad: Laptop vs Monitor */}
                  <div className="p-3 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      {isLaptop ? (
                        <Laptop className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Monitor className="w-4 h-4 text-emerald-500" />
                      )}
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Densidad: {isLaptop ? "Modo Laptop" : "Modo Monitor"}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isLaptop
                            ? "Diseño compacto calibrado para pantallas de 13 a 15 pulgadas"
                            : "Diseño amplio para pantallas de 24 a 32+ pulgadas"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-mono text-[11px] font-bold">
                      {isLaptop ? "Laptop Activo" : "Monitor Activo"}
                    </div>
                  </div>

                  {/* Switch Resumen 3 pistas */}
                  <div className="p-3 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <ListMusic className="w-4 h-4 text-emerald-500" />
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Resumen de 3 Pistas en Cola
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Mostrar lista interactiva con scroll entre la ficha y la letra
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMiniSummary(!showMiniSummary)}
                      className={`w-10 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${
                        showMiniSummary ? "bg-emerald-500" : "bg-slate-300 dark:bg-white/20"
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                          showMiniSummary ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Bloque: Fondo Aurora Animado de la Letra */}
              <div>
                <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-2 flex items-center justify-between">
                  <span>Fondo Aurora del Escenario</span>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold font-mono">
                    {KARAOKE_PALETTES[karaokeGradientPalette]?.label || "Esmeralda"}
                  </span>
                </h4>
                <div className="space-y-2">
                  {/* Switch Animación Fluida */}
                  <div className="p-3 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-emerald-500" />
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Animación Fluida (Estilo Apple Music)
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {karaokeGradientAnimated
                            ? "Movimiento continuo de orbes de color tras la letra"
                            : "Animación pausada en posición estática fija"}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setKaraokeGradientAnimated(!karaokeGradientAnimated)}
                      className={`w-10 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${
                        karaokeGradientAnimated ? "bg-emerald-500" : "bg-slate-300 dark:bg-white/20"
                      }`}
                      title={karaokeGradientAnimated ? "Pausar animación" : "Activar animación"}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                          karaokeGradientAnimated ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Switch Activar/Desactivar Fondo */}
                  <div className="p-3 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Fondo Aurora Visible
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Mostrar gradiente coloreado detrás del teleprompter lírico
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setKaraokeGradientEnabled(!karaokeGradientEnabled)}
                      className={`w-10 h-6 rounded-full transition-colors relative flex items-center p-0.5 ${
                        karaokeGradientEnabled ? "bg-emerald-500" : "bg-slate-300 dark:bg-white/20"
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                          karaokeGradientEnabled ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Selector de 4 Paletas (Modo Oscuro y Claro) */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {(Object.keys(KARAOKE_PALETTES) as KaraokeGradientPalette[]).map((palKey) => {
                      const pal = KARAOKE_PALETTES[palKey];
                      const isSelected = karaokeGradientPalette === palKey;
                      return (
                        <button
                          key={palKey}
                          type="button"
                          onClick={() => setKaraokeGradientPalette(palKey)}
                          className={`p-2.5 rounded-xl border flex items-center gap-2 text-left transition ${
                            isSelected
                              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-slate-900 dark:text-white font-bold shadow-sm"
                              : "bg-white dark:bg-black/40 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          <span className="text-base">{pal.emoji}</span>
                          <div className="truncate">
                            <div className="text-xs font-bold truncate leading-tight">
                              {pal.label}
                            </div>
                            <div className="text-[10px] text-slate-400 dark:text-slate-500 capitalize">
                              {palKey}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bloque: Color de la Letra del Karaoke */}
              <div>
                <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-2">
                  Color de la Letra
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(KARAOKE_LYRIC_COLORS) as KaraokeLyricColor[]).map(
                    (colorKey) => {
                      const color = KARAOKE_LYRIC_COLORS[colorKey];
                      const isSelected = karaokeLyricColor === colorKey;
                      return (
                        <button
                          key={colorKey}
                          type="button"
                          onClick={() => setKaraokeLyricColor(colorKey)}
                          className={`p-2 rounded-xl border flex items-center gap-2 text-left transition ${
                            isSelected
                              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-slate-900 dark:text-white font-bold shadow-sm"
                              : "bg-white dark:bg-black/40 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          <span className="text-base">{color.emoji}</span>
                          <span className="truncate text-[11px]">{color.label}</span>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Bloque: Animación del Verso Activo */}
              <div>
                <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-2">
                  Animación de la Letra
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        id: "highlight",
                        emoji: "✨",
                        label: "Resaltado",
                        hint: "Línea completa",
                        description:
                          "Ilumina el verso entero mientras se canta",
                      },
                      {
                        id: "wipe",
                        emoji: "🖌️",
                        label: "Barrido",
                        hint: "Se pinta al cantar",
                        description:
                          "Pinta la letra de izquierda a derecha al ritmo de la canción",
                      },
                    ] as const
                  ).map((option) => {
                    const isSelected = karaokeLyricStyle === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() =>
                          setKaraokeLyricStyle(option.id as KaraokeLyricStyle)
                        }
                        title={option.description}
                        className={`p-2 rounded-xl border flex items-center gap-2 text-left transition ${
                          isSelected
                            ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-slate-900 dark:text-white font-bold shadow-sm"
                            : "bg-white dark:bg-black/40 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        <span className="text-base">{option.emoji}</span>
                        <div className="truncate">
                          <div className="text-xs font-bold truncate leading-tight">
                            {option.label}
                          </div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate leading-tight">
                            {option.hint}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bloque 2: Sincronización y Edición de Letras */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                    Letras y Karaoke
                  </h4>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    lyrics?.synced
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                      : lyrics?.lines && lyrics.lines.length > 0
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                      : "bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400"
                  }`}>
                    {lyrics?.synced
                      ? "Sincronizada (LRC)"
                      : lyrics?.lines && lyrics.lines.length > 0
                      ? "Texto Plano"
                      : "Sin Letras"}
                  </span>
                </div>

                <div className="space-y-2">
                  {/* Botón Calibrar letra: acceso universal, también sin letra */}
                  <button
                    type="button"
                    onClick={openCalibrationAuto}
                    disabled={!currentTrack}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-emerald-500/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition active:scale-98 disabled:opacity-40 text-left group"
                    title="Abrir el estudio para escribir, sincronizar o ajustar la letra; funciona también sin letra"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform">
                        <AudioLines className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Calibrar letra
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Escribe desde cero, sincroniza o ajusta
                        </div>
                      </div>
                    </div>
                  </button>

                  {/* Botón Modo Edición Milimétrica */}
                  <button
                    type="button"
                    onClick={() => openCalibrationStudio("fine")}
                    disabled={!currentTrack}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-sky-500/50 hover:bg-sky-50 dark:hover:bg-sky-950/20 transition active:scale-98 disabled:opacity-40 text-left group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-sky-500/15 flex items-center justify-center text-sky-600 dark:text-sky-400 group-hover:scale-105 transition-transform">
                        <Edit3 className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Editar Timestamps
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Ajustes milimétricos (-50ms/+50ms) y pre-escucha
                        </div>
                      </div>
                    </div>
                  </button>

                  {/* Botón Grabar al Vuelo con Espacio */}
                  <button
                    type="button"
                    onClick={() => openCalibrationStudio("sync")}
                    disabled={!currentTrack}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-emerald-500/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition active:scale-98 disabled:opacity-40 text-left group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform">
                        <Keyboard className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Grabar con Espacio
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Estampar marcas en vivo al ritmo del cantante
                        </div>
                      </div>
                    </div>
                  </button>

                  {/* Botón Buscar en LRCLIB */}
                  <button
                    type="button"
                    onClick={async () => {
                      await fetchLyricsOnline();
                    }}
                    disabled={isLoadingLyrics}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-purple-500/50 hover:bg-purple-50 dark:hover:bg-purple-950/20 transition active:scale-98 disabled:opacity-40 text-left group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-purple-500/15 flex items-center justify-center text-purple-600 dark:text-purple-400 group-hover:scale-105 transition-transform">
                        <Search className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {isLoadingLyrics ? "Buscando en LRCLIB..." : "Buscar Letra Online"}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Descargar letra sincronizada de base abierta
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Bloque 3: Acústica y Ecualizador */}
              <div>
                <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-2">
                  Acústica y Espectro FFT
                </h4>
                <div className="p-3.5 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Visualizador de Espectro
                    </span>
                    {currentTrack?.bpm && (
                      <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                        {currentTrack.bpm.toFixed(0)} BPM
                      </span>
                    )}
                  </div>

                  <div className="w-full h-8 flex items-center bg-slate-100 dark:bg-black/60 rounded-lg px-2 py-1">
                    <SpectrumVisualizer
                      className="w-full h-full opacity-90"
                      barCount={24}
                      barWidth={3}
                      gap={2}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsEqOpen(true);
                      setShowToolsDrawer(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold transition active:scale-95"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Abrir Ecualizador de 20 Bandas (AIMP)</span>
                  </button>
                </div>
              </div>

              {/* Bloque 4: Opciones de Vista */}
              <div>
                <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-2">
                  Preferencias
                </h4>
                <button
                  type="button"
                  onClick={() => setShowMiniSummary(!showMiniSummary)}
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 text-xs font-semibold transition active:scale-98"
                >
                  <div className="flex items-center gap-2">
                    {showMiniSummary ? (
                      <Eye className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-slate-400" />
                    )}
                    <span>Resumen de 3 pistas en Ficha</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">
                    {showMiniSummary ? "Visible" : "Oculto"}
                  </span>
                </button>
              </div>

              {/* Bloque 5: Diagnóstico y Rendimiento */}
              <div>
                <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold mb-2">
                  Diagnóstico y Rendimiento
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent("kumbiatag:toggle-perf"));
                    setShowToolsDrawer(false);
                  }}
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-emerald-500/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition active:scale-98 text-left group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Test de Rendimiento // Profiler
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Medir FPS en vivo, tareas largas y flags A/B (Ctrl+Shift+P)
                      </div>
                    </div>
                  </div>
                </button>
              </div>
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
