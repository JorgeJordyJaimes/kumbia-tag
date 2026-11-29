import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  Music2,
  Search,
  ExternalLink,
  Play,
  Pause,
  Navigation,
  Edit3,
  Paintbrush,
  Highlighter,
} from "lucide-react";
import { LyricLine, isAnchorLine, isNoteLine } from "../../services/lyricsService";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useNavigationStore } from "../../stores/useNavigationStore";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { SpectrumVisualizer } from "../../components/SpectrumVisualizer";
import { KaraokeAuroraBackground, KARAOKE_PALETTES } from "./KaraokeAuroraBackground";
import { useSettingsStore, KaraokeGradientPalette } from "../../stores/useSettingsStore";
import { KARAOKE_LYRIC_COLORS } from "./lyricColors";
import { getLineEndInfos } from "./karaokeUtils";
import { groupStanzas } from "./stanzaUtils";
import { StanzaLyricsView } from "./StanzaLyricsView";
import { openCalibration } from "../lyrics-calibration/openCalibration";

interface KaraokeStageProps {
  lines: LyricLine[];
  activeIndex: number;
  synced: boolean;
  /** Duración total del tema, en segundos. */
  duration?: number;
  /** BPM del tema, para el latido de la nota instrumental. */
  bpm?: number | null;
  onSeek: (time: number) => void;
  onFetchOnline?: () => void;
  isLoadingLyrics?: boolean;
  isLaptop?: boolean;
}

const KaraokeStageComponent: React.FC<KaraokeStageProps> = ({
  lines,
  activeIndex,
  synced,
  duration,
  bpm = null,
  onSeek,
  onFetchOnline,
  isLoadingLyrics = false,
  isLaptop = false,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLElement | null)[]>([]);
  const [translateY, setTranslateY] = useState<number>(0);
  const [userScrolling, setUserScrolling] = useState<boolean>(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  const { setActiveTab } = useNavigationStore();

  const karaokeGradientAnimated = useSettingsStore((s) => s.karaokeGradientAnimated);
  const setKaraokeGradientAnimated = useSettingsStore((s) => s.setKaraokeGradientAnimated);
  const karaokeGradientPalette = useSettingsStore((s) => s.karaokeGradientPalette);
  const setKaraokeGradientPalette = useSettingsStore((s) => s.setKaraokeGradientPalette);
  const karaokeLyricColor = useSettingsStore((s) => s.karaokeLyricColor);
  const setKaraokeLyricColor = useSettingsStore((s) => s.setKaraokeLyricColor);
  const karaokeLyricStyle = useSettingsStore((s) => s.karaokeLyricStyle);
  const setKaraokeLyricStyle = useSettingsStore((s) => s.setKaraokeLyricStyle);

  const lyricColor =
    KARAOKE_LYRIC_COLORS[karaokeLyricColor] ?? KARAOKE_LYRIC_COLORS.emerald;
  const lyricColorList = Object.keys(
    KARAOKE_LYRIC_COLORS
  ) as (keyof typeof KARAOKE_LYRIC_COLORS)[];
  const handleCycleLyricColor = (e: React.MouseEvent) => {
    e.stopPropagation();
    const currIdx = lyricColorList.indexOf(karaokeLyricColor);
    const nextColor = lyricColorList[(currIdx + 1) % lyricColorList.length];
    setKaraokeLyricColor(nextColor);
  };

  const handleToggleLyricStyle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setKaraokeLyricStyle(
      karaokeLyricStyle === "wipe" ? "highlight" : "wipe"
    );
  };

  const palettesList = Object.keys(KARAOKE_PALETTES) as KaraokeGradientPalette[];
  const handleCyclePalette = (e: React.MouseEvent) => {
    e.stopPropagation();
    const currIdx = palettesList.indexOf(karaokeGradientPalette);
    const nextPal = palettesList[(currIdx + 1) % palettesList.length];
    setKaraokeGradientPalette(nextPal);
  };

  const stanzaGrouping = useMemo(
    () => groupStanzas(lines, synced),
    [lines, synced]
  );

  // Fin de cada nota manual: la siguiente línea con tiempo (se saltan anclas).
  // Si no hay siguiente, la nota se mantiene hasta el final de la canción.
  const noteEndTimes = useMemo(() => {
    const ends: (number | null)[] = new Array(lines.length).fill(null);
    for (let i = 0; i < lines.length; i++) {
      if (!isNoteLine(lines[i])) continue;
      for (let j = i + 1; j < lines.length; j++) {
        if (isAnchorLine(lines[j])) continue;
        if (lines[j].time > lines[i].time) {
          ends[i] = lines[j].time;
          break;
        }
      }
    }
    return ends;
  }, [lines]);

  // Fin de cada verso: ancla manual o inicio del siguiente menos 20 ms.
  // El último verso usa la duración de la pista como reserva.
  const lineEndInfos = useMemo(
    () => getLineEndInfos(lines, duration),
    [lines, duration]
  );
  const lineEndTimes = useMemo(
    () => lineEndInfos.map((info) => info.end),
    [lineEndInfos]
  );

  const focusIndex = activeIndex;
  const stanzaFocusIndex = activeIndex;

  // 1. Recalcular desplazamiento automático
  useEffect(() => {
    if (userScrolling) return;

    // Seguir activeIndex si es válido (>=0); si es -1 (intro o pausa antes del
    // primer verso), ir al inicio (0).
    const targetIndex = activeIndex >= 0 ? activeIndex : 0;

    const viewport = viewportRef.current;
    const targetEl = lineRefs.current[targetIndex] || lineRefs.current[0];

    if (!viewport || !targetEl) {
      setTranslateY(0);
      return;
    }

    const viewportHeight = viewport.clientHeight;
    const lineTop = targetEl.offsetTop;
    const lineHeight = targetEl.offsetHeight;

    // En modo teleprompter, centrar la línea activa exactamente al 48% vertical del viewport
    const targetOffset = lineTop - viewportHeight * 0.48 + lineHeight / 2;
    setTranslateY((prev) => (Math.abs(prev - (-targetOffset)) > 0.5 ? -targetOffset : prev));
  }, [activeIndex, synced, userScrolling, stanzaGrouping]);

  // 2. Control de rueda del ratón manual con reanudación automática tras 3.2s
  const handleWheel = (e: React.WheelEvent) => {
    setUserScrolling(true);
    setTranslateY((prev) => Math.min(0, prev - e.deltaY));

    if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = window.setTimeout(() => {
      setUserScrolling(false);
    }, 3200);
  };

  // Botón para centrar manualmente de inmediato si el usuario navegó con el ratón
  const centerCurrentVerse = () => {
    setUserScrolling(false);
    const targetIndex = activeIndex >= 0 ? activeIndex : 0;

    const viewport = viewportRef.current;
    const targetEl = lineRefs.current[targetIndex];
    if (viewport && targetEl) {
      const viewportHeight = viewport.clientHeight;
      const lineTop = targetEl.offsetTop;
      const lineHeight = targetEl.offsetHeight;
      const targetOffset = lineTop - (viewportHeight * 0.48) + (lineHeight / 2);
      setTranslateY((prev) => (Math.abs(prev - (-targetOffset)) > 0.5 ? -targetOffset : prev));
    }
  };

  // 3. Abrir el estudio de calibración a pantalla completa desde el escenario.
  // El modo lo decide `openCalibration` según la letra disponible.
  const handleCalibrateLyrics = () => {
    void openCalibration({
      tracks: useLibraryStore.getState().tracks,
      visiblePaths: useLibraryStore.getState().orderedVisiblePaths,
      currentPath: usePlayerStore.getState().currentTrack?.path,
      track: usePlayerStore.getState().currentTrack ?? undefined,
      initialLyrics: usePlayerStore.getState().lyrics?.raw,
    });
  };

  return (
    <div className="w-full h-full flex flex-col overflow-hidden relative select-none group/stage">
      {/* Botones flotantes discretos de ajuste de escenario (sólo visibles en hover) */}
      <div className="absolute top-2 right-2 z-30 opacity-0 group-hover/stage:opacity-100 transition-opacity flex items-center gap-1.5">
        {/* Botón rápido de paleta y alternar animación */}
        <div className="flex items-center rounded-lg bg-white/90 hover:bg-white dark:bg-black/60 dark:hover:bg-black/80 border border-slate-300/70 dark:border-white/15 shadow-sm backdrop-blur-md overflow-hidden text-[11px] font-semibold">
          {/* Ciclar Paleta */}
          <button
            type="button"
            onClick={handleCyclePalette}
            className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition"
            title={`Paleta actual: ${KARAOKE_PALETTES[karaokeGradientPalette]?.label || "Esmeralda"}. Clic para cambiar.`}
          >
            <span>{KARAOKE_PALETTES[karaokeGradientPalette]?.emoji || "✨"}</span>
            <span className="hidden sm:inline font-mono text-[10px] uppercase">
              {KARAOKE_PALETTES[karaokeGradientPalette]?.label?.split(" ")[0] || "Aurora"}
            </span>
          </button>

          {/* Separador */}
          <span className="h-3 w-[1px] bg-slate-300 dark:bg-white/15" />

          {/* Ciclar color de la letra */}
          <button
            type="button"
            onClick={handleCycleLyricColor}
            className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition"
            title={`Color de letra: ${lyricColor.label}. Clic para cambiar.`}
          >
            <span>{lyricColor.emoji}</span>
            <span className="hidden sm:inline font-mono text-[10px] uppercase">
              {lyricColor.label}
            </span>
          </button>

          {/* Separador */}
          <span className="h-3 w-[1px] bg-slate-300 dark:bg-white/15" />

          {/* Alternar estilo del verso: resaltado o barrido */}
          <button
            type="button"
            onClick={handleToggleLyricStyle}
            className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition"
            title={
              karaokeLyricStyle === "wipe"
                ? "Letra con barrido progresivo. Clic para volver al resaltado completo."
                : "Letra resaltada por línea. Clic para pintarla de izquierda a derecha."
            }
          >
            {karaokeLyricStyle === "wipe" ? (
              <Paintbrush className="w-3 h-3" />
            ) : (
              <Highlighter className="w-3 h-3" />
            )}
            <span className="hidden sm:inline font-mono text-[10px] uppercase">
              {karaokeLyricStyle === "wipe" ? "Barrido" : "Resalte"}
            </span>
          </button>

          {/* Separador */}
          <span className="h-3 w-[1px] bg-slate-300 dark:bg-white/15" />

          {/* Alternar Animación Pausa/Play */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setKaraokeGradientAnimated(!karaokeGradientAnimated);
            }}
            className="p-1 px-1.5 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
            title={karaokeGradientAnimated ? "Pausar animación de gradiente" : "Reanudar animación fluida"}
          >
            {karaokeGradientAnimated ? (
              <Pause className="w-3 h-3 text-emerald-500 fill-emerald-500" />
            ) : (
              <Play className="w-3 h-3 text-slate-400 fill-slate-400" />
            )}
          </button>
        </div>

        {/* Botón Calibrar */}
        {lines.length > 0 && (
          <button
            type="button"
            onClick={handleCalibrateLyrics}
            className="px-2 py-1 rounded-lg bg-white/95 hover:bg-white text-slate-700 dark:bg-black/80 dark:hover:bg-black dark:text-slate-300 dark:hover:text-white border border-slate-300/70 dark:border-white/15 shadow-sm active:scale-95 flex items-center gap-1 text-[11px] font-semibold"
            title="Abrir el estudio para escribir y calibrar la letra de esta canción"
          >
            <Edit3 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">Calibrar</span>
          </button>
        )}
      </div>

      {/* Botón flotante para re-centrar el scroll si el usuario navegó manualmente */}
      {userScrolling && (
        <button
          type="button"
          onClick={centerCurrentVerse}
          className="absolute bottom-6 right-6 z-30 px-3.5 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-2xl transition active:scale-95"
        >
          <Navigation className="w-3.5 h-3.5 fill-current" />
          <span>Seguir verso actual</span>
        </button>
      )}

      {/* ========================================================================= */}
      {/* VISOR DE LETRAS CON GPU TRANSLATE3D */}
      {/* ========================================================================= */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        className="flex-1 w-full overflow-hidden relative cursor-default"
        style={{
          maskImage:
            !isLaptop && synced
              ? "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)"
              : !isLaptop
              ? "linear-gradient(to bottom, transparent 0%, black 5%, black 95%, transparent 100%)"
              : undefined,
          WebkitMaskImage:
            !isLaptop && synced
              ? "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)"
              : !isLaptop
              ? "linear-gradient(to bottom, transparent 0%, black 5%, black 95%, transparent 100%)"
              : undefined,
        }}
      >
        {/* Fondo en Gradiente Aurora Animado Estilo Apple Music (EXCLUSIVO detrás de la letra) */}
        <KaraokeAuroraBackground isLaptop={isLaptop} />

        {/* Micro-Espectro Orgánico de Fondo: late suavemente con el audio sin invadir la lectura */}
        <div className="absolute inset-x-0 bottom-2 flex justify-center pointer-events-none opacity-20 dark:opacity-25 z-0 select-none">
          <SpectrumVisualizer
            className={isLaptop ? "w-44 h-6" : "w-60 h-7"}
            barColor="#10b981"
            barWidth={2}
            gap={2}
            barCount={isLaptop ? 26 : 34}
          />
        </div>

        {/* En modo Laptop: gradientes de desvanecimiento superior e inferior livianos de coste 0% GPU */}
        {isLaptop && (
          <>
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-6 bg-gradient-to-b from-white/90 to-transparent z-10 dark:from-[#0b0f17]/90" />
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-white/90 to-transparent z-10 dark:from-[#0b0f17]/90" />
          </>
        )}
        {lines && lines.length > 0 ? (
          <div
            className={`w-full ${isLaptop ? "px-3 sm:px-4 md:px-5" : "px-4 sm:px-6 md:px-8"} will-change-transform motion-reduce:transition-none ${
              synced
                ? isLaptop
                  ? "py-3 sm:py-4"
                  : "py-5 sm:py-6"
                : isLaptop
                ? "py-3 sm:py-4"
                : "py-4 sm:py-5"
            }`}
            style={{
              transform: `translate3d(0, ${translateY}px, 0)`,
              transition: userScrolling
                ? "none"
                : "transform 420ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <StanzaLyricsView
              grouping={stanzaGrouping}
              focusIndex={focusIndex}
              stanzaFocusIndex={stanzaFocusIndex}
              noteEndTimes={noteEndTimes}
              lineEndTimes={lineEndTimes}
              bpm={bpm}
              synced={synced}
              isLaptop={isLaptop}
              userScrolling={userScrolling}
              lyricStyle={karaokeLyricStyle}
              lyricColor={lyricColor}
              onSeek={onSeek}
              lineRefs={lineRefs}
            />
          </div>
        ) : (
          /* Estado Vacío: Sin Letra */
          <div className={`w-full h-full flex flex-col items-center justify-center ${isLaptop ? "p-4" : "p-8"} text-center text-slate-400`}>
            <div className={`${isLaptop ? "w-10 h-10 mb-2" : "w-16 h-16 mb-4"} rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center shadow-xl`}>
              <Music2 className={`${isLaptop ? "w-5 h-5" : "w-8 h-8"} text-emerald-400`} />
            </div>

            <h3 className={`${isLaptop ? "text-sm mb-0.5" : "text-lg mb-1"} font-bold text-slate-100`}>
              Letra no encontrada en este archivo
            </h3>
            <p className={`${isLaptop ? "text-[11px] mb-3 max-w-xs" : "text-xs mb-6 max-w-sm"} text-slate-400 leading-relaxed`}>
              El archivo no contiene letra incrustada ni archivo .lrc en su carpeta. Puedes buscarla automáticamente en internet o escribirla/importarla en el Editor.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {onFetchOnline && (
                <button
                  type="button"
                  onClick={onFetchOnline}
                  disabled={isLoadingLyrics}
                  className={`rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg transition active:scale-95 disabled:opacity-50 ${isLaptop ? "px-3 py-1.5" : "px-4 py-2.5"}`}
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{isLoadingLyrics ? "Buscando..." : "Buscar Letra en Internet"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab("editor")}
                className={`rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 font-semibold text-xs flex items-center gap-2 transition active:scale-95 ${isLaptop ? "px-3 py-1.5" : "px-4 py-2.5"}`}
              >
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                <span>Cargar .txt en el Editor</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const KaraokeStage = React.memo(KaraokeStageComponent);
KaraokeStage.displayName = "KaraokeStage";
