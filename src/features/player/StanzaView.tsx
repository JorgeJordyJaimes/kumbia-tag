import React from "react";
import type { Stanza } from "./stanzaUtils";
import { formatArchiveTimestamp } from "./karaokeUtils";
import { LyricRow } from "./LyricRow";
import { InstrumentalPassage } from "./InstrumentalPassage";

interface StanzaViewProps {
  stanza: Stanza;
  totalStanzas: number;
  activeIndex: number;
  synced: boolean;
  isLaptop: boolean;
  userScrolling: boolean;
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
  activeIndex,
  synced,
  isLaptop,
  userScrolling,
  onSeek,
  registerRef,
}) => {
  const isActiveStanza =
    activeIndex >= stanza.startLineIndex && activeIndex <= stanza.endLineIndex;
  const focusIndex = activeIndex >= 0 ? activeIndex : 0;
  const timeLabel =
    synced && stanza.startTime >= 0
      ? formatArchiveTimestamp(stanza.startTime)
      : "";
  const instrumentalIndex = stanza.lines.findIndex(
    (line) => line.text.trim() === "♪"
  );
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
      <div className="mx-auto mb-2 flex w-full max-w-3xl items-baseline justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.14em]">
        <span
          className={
            isActiveStanza
              ? "text-slate-700 dark:text-slate-200"
              : "text-slate-500 dark:text-slate-400"
          }
        >
          Estrofa {stanza.index + 1} / {totalStanzas}
        </span>
        {timeLabel && (
          <span className="tabular-nums text-slate-500 dark:text-slate-400">
            {timeLabel}
          </span>
        )}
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
          {stanza.lines
            .filter((line) => line.text.trim() !== "♪")
            .map((line, index) => (
              <p
                key={`${stanza.startLineIndex}-extra-${index}`}
                className="mx-auto max-w-3xl text-center text-sm leading-snug text-slate-600 dark:text-slate-400"
              >
                {line.text}
              </p>
            ))}
        </>
      ) : (
        <div className={`flex flex-col ${isLaptop ? "gap-1" : "gap-1.5"}`}>
          {stanza.lines.map((line, localIndex) => {
            const lineIndex = stanza.startLineIndex + localIndex;
            return (
              <LyricRow
                key={lineIndex}
                text={line.text}
                time={line.time}
                isActive={synced && lineIndex === activeIndex}
                distance={Math.abs(lineIndex - focusIndex)}
                userScrolling={userScrolling}
                synced={synced}
                isLaptop={isLaptop}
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
