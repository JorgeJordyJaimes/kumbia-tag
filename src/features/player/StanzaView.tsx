import React from "react";
import type { Stanza } from "./stanzaUtils";
import { LyricRow } from "./LyricRow";
import { InstrumentalPassage } from "./InstrumentalPassage";
import { KaraokeNote } from "./KaraokeNote";
import type { LyricColorConfig } from "./lyricColors";
import type { KaraokeLyricStyle } from "../../stores/useSettingsStore";
import {
  isAnchorLine,
  isInstrumentalLine,
  isNoteLine,
} from "../../services/lyricsService";

interface StanzaViewProps {
  stanza: Stanza;
  totalStanzas: number;
  /** Índice de foco; puede ser fraccionario cuando el slot lo ocupa la nota. */
  focusIndex: number;
  /** Índice entero que decide la estrofa activa. */
  stanzaFocusIndex: number;
  /** Línea después de la cual se dibuja la nota, o -1 si no hay nota. */
  noteEndTimes: (number | null)[];
  /** Inicio del siguiente verso, para el barrido progresivo. */
  lineEndTimes: (number | null)[];
  bpm?: number | null;
  synced: boolean;
  isLaptop: boolean;
  userScrolling: boolean;
  lyricStyle: KaraokeLyricStyle;
  lyricColor: LyricColorConfig;
  onSeek: (time: number) => void;
  registerRef: (index: number, element: HTMLElement | null) => void;
}

/**
 * Bloque de estrofa: cabecera estructural, versos y pasaje instrumental.
 * No crea su propio contexto de scroll; las filas viven en el contenedor
 * `translate3d` de `KaraokeStage` para conservar el movimiento renglón a renglón.
 */
export const StanzaView: React.FC<StanzaViewProps> = ({
  stanza,
  totalStanzas,
  focusIndex,
  stanzaFocusIndex,
  noteEndTimes,
  lineEndTimes,
  bpm,
  synced,
  isLaptop,
  userScrolling,
  lyricStyle,
  lyricColor,
  onSeek,
  registerRef,
}) => {
  const isActiveStanza =
    stanzaFocusIndex >= stanza.startLineIndex &&
    stanzaFocusIndex <= stanza.endLineIndex;
  const stanzaDistance = Math.min(
    Math.abs(stanza.startLineIndex - focusIndex),
    Math.abs(stanza.endLineIndex - focusIndex)
  );
  // Una estrofa cuyos versos quedan todos fuera del foco no muestra cabecera:
  // evita títulos sueltos sin letra debajo.
  if (synced && !userScrolling && !isActiveStanza && stanzaDistance >= 4) {
    return null;
  }
  const headerTone = isActiveStanza
    ? "text-red-600 dark:text-red-400"
    : "text-red-700/75 dark:text-red-300/75";
  const instrumentalIndex = stanza.lines.findIndex(isInstrumentalLine);
  const instrumentalDuration =
    stanza.isInstrumental &&
    stanza.startTime >= 0 &&
    stanza.endTime != null
      ? stanza.endTime - stanza.startTime
      : null;

  return (
    <section
      aria-label={`Estrofa ${stanza.index + 1} de ${totalStanzas}`}
      className={stanza.index === 0 ? "" : isLaptop ? "mt-6" : "mt-8"}
    >
      <div className="mx-auto mb-2.5 flex w-full max-w-4xl items-baseline justify-start gap-3 font-mono text-sm font-bold uppercase tracking-[0.16em]">
        <span className={headerTone}>
          Estrofa {stanza.index + 1} / {totalStanzas}
        </span>
      </div>

      {stanza.isInstrumental ? (
        <>
          <InstrumentalPassage
            startTime={stanza.startTime}
            endTime={stanza.endTime}
            duration={instrumentalDuration}
            isActive={synced && isActiveStanza}
            isLaptop={isLaptop}
            lineRef={(element) =>
              registerRef(
                stanza.startLineIndex + Math.max(0, instrumentalIndex),
                element
              )
            }
          />
          {stanza.lines.map((line, localIndex) => {
            const lineIndex = stanza.startLineIndex + localIndex;
            if (isInstrumentalLine(line) || isAnchorLine(line)) return null;
            if (isNoteLine(line)) {
              return (
                <KaraokeNote
                  key={`note-${lineIndex}`}
                  since={line.time}
                  until={noteEndTimes[lineIndex] ?? null}
                  bpm={bpm}
                  isLaptop={isLaptop}
                  lineRef={(element) => registerRef(lineIndex, element)}
                />
              );
            }
            return (
              <p
                key={`extra-${lineIndex}`}
                className="mx-auto max-w-3xl text-center text-sm leading-snug text-slate-600 dark:text-slate-400"
              >
                {line.text}
              </p>
            );
          })}
        </>
      ) : (
        <div className={`flex flex-col ${isLaptop ? "gap-1" : "gap-1.5"}`}>
          {stanza.lines.map((line, localIndex) => {
            const lineIndex = stanza.startLineIndex + localIndex;
            if (isAnchorLine(line)) return null;

            if (isNoteLine(line)) {
              return (
                <KaraokeNote
                  key={`note-${lineIndex}`}
                  since={line.time}
                  until={noteEndTimes[lineIndex] ?? null}
                  bpm={bpm}
                  isLaptop={isLaptop}
                  lineRef={(element) => registerRef(lineIndex, element)}
                />
              );
            }

            const isActive = synced && lineIndex === focusIndex;
            const isPast = lineIndex < focusIndex;
            const distance = Math.round(Math.abs(lineIndex - focusIndex));

            return (
              <LyricRow
                key={lineIndex}
                text={line.text}
                time={line.time}
                endTime={lineEndTimes[lineIndex] ?? null}
                isActive={isActive}
                distance={distance}
                isPast={isPast}
                userScrolling={userScrolling}
                synced={synced}
                isLaptop={isLaptop}
                lyricStyle={lyricStyle}
                lyricColor={lyricColor}
                onSeek={onSeek}
                lineIndex={lineIndex}
                registerRef={registerRef}
              />
            );
          })}
        </div>
      )}
    </section>
  );
};
