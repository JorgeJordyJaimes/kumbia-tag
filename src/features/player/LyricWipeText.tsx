import React, { useEffect, useMemo, useRef } from "react";
import { usePlayerStore } from "../../stores/usePlayerStore";
import {
  getSegmentFill,
  getWipeProgress,
  splitWipeSegments,
} from "./karaokeUtils";

/**
 * Aire vertical del recorte. `clip-path` recorta al border box del span y las
 * descendentes de g, p, q quedan fuera; un inset negativo las deja completas.
 */
const WIPE_CLIP_BLEED = "-0.25em";

interface LyricWipeTextProps {
  text: string;
  /** Inicio del verso, en segundos de canción. */
  start: number;
  /** Inicio del siguiente verso; el barrido aplica un tope si queda lejos. */
  end?: number | null;
  /** Clases del texto ya pintado (color elegido por el usuario). */
  paintedClass: string;
  /** Clases del texto todavía pendiente. */
  pendingClass: string;
  /** Resplandor que acompaña solo al texto ya pintado. */
  glowStyle?: React.CSSProperties;
}

/**
 * Verso activo con barrido de izquierda a derecha.
 *
 * Dibuja dos capas del mismo texto: la pendiente en gris y la pintada encima,
 * recortada por palabra. El avance se escribe directamente al DOM en un bucle
 * `requestAnimationFrame` anclado al reloj de audio, así que el escenario no
 * se re-renderiza por fotograma. El recorte por palabra mantiene el orden de
 * lectura cuando la línea ocupa varias filas.
 */
export const LyricWipeText = React.memo(
  ({ text, start, end, paintedClass, pendingClass, glowStyle }: LyricWipeTextProps) => {
    const overlayRef = useRef<HTMLSpanElement | null>(null);

    const { segments, words, wordIndexBySegment } = useMemo(() => {
      const nextSegments = splitWipeSegments(text);
      const nextWords = nextSegments.filter((segment) => !segment.isSpace);
      let wordIndex = 0;
      const nextIndexBySegment = nextSegments.map((segment) =>
        segment.isSpace ? -1 : wordIndex++
      );
      return {
        segments: nextSegments,
        words: nextWords,
        wordIndexBySegment: nextIndexBySegment,
      };
    }, [text]);

    useEffect(() => {
      const overlay = overlayRef.current;
      if (!overlay) return;

      const paints = Array.from(
        overlay.querySelectorAll<HTMLElement>("[data-wipe-paint]")
      );
      const totalLength = text.length;

      const apply = (songTime: number) => {
        const progress = getWipeProgress(songTime, start, end);
        for (const element of paints) {
          const wordIndex = Number(element.dataset.wipePaint);
          const segment = words[wordIndex];
          if (!segment) continue;
          const fill = getSegmentFill(progress, segment, totalLength);
          element.style.clipPath = `inset(${WIPE_CLIP_BLEED} ${
            (1 - fill) * 100
          }% ${WIPE_CLIP_BLEED} 0)`;
        }
      };

      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        apply(Number.POSITIVE_INFINITY);
        return;
      }

      let anchorTime = usePlayerStore.getState().currentTime;
      let anchorPerf = performance.now();
      let lastStoreTime = anchorTime;
      let raf = 0;

      const tick = () => {
        const state = usePlayerStore.getState();
        if (state.currentTime !== lastStoreTime) {
          lastStoreTime = state.currentTime;
          anchorTime = state.currentTime;
          anchorPerf = performance.now();
        }
        const songTime = state.isPlaying
          ? anchorTime + (performance.now() - anchorPerf) / 1000
          : anchorTime;
        apply(songTime);
        raf = requestAnimationFrame(tick);
      };

      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }, [text, start, end, words]);

    const renderSegments = (paintLayer: boolean) =>
      segments.map((segment, index) => {
        if (segment.isSpace) {
          return (
            <React.Fragment key={`space-${index}`}>{" "}</React.Fragment>
          );
        }
        return (
          <span
            key={`word-${index}`}
            {...(paintLayer
              ? { "data-wipe-paint": wordIndexBySegment[index] }
              : {})}
            className="inline-block whitespace-pre"
            style={
              paintLayer
                ? {
                    clipPath: `inset(${WIPE_CLIP_BLEED} 100% ${WIPE_CLIP_BLEED} 0)`,
                  }
                : undefined
            }
          >
            {segment.text}
          </span>
        );
      });

    return (
      <span className="relative mx-auto block break-words">
        <span className={pendingClass}>{renderSegments(false)}</span>
        <span
          ref={overlayRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${paintedClass}`}
          style={glowStyle}
        >
          {renderSegments(true)}
        </span>
      </span>
    );
  }
);

LyricWipeText.displayName = "LyricWipeText";
