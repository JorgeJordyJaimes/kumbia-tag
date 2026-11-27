import React, { useCallback } from "react";
import type { StanzaGrouping } from "./stanzaUtils";
import { StanzaView } from "./StanzaView";
import type { LyricColorConfig } from "./lyricColors";

interface StanzaLyricsViewProps {
  grouping: StanzaGrouping;
  /** Índice de foco; puede ser fraccionario cuando ocupa el slot la nota. */
  focusIndex: number;
  /** Índice entero que decide qué estrofa se marca como activa. */
  stanzaFocusIndex: number;
  noteLineIndex: number;
  noteSince: number;
  noteBpm?: number | null;
  noteRef: React.MutableRefObject<HTMLElement | null>;
  synced: boolean;
  isLaptop: boolean;
  userScrolling: boolean;
  lyricColor: LyricColorConfig;
  onSeek: (time: number) => void;
  lineRefs: React.MutableRefObject<(HTMLElement | null)[]>;
}

/**
 * Lista de estrofas del modo normal. Mantiene el lenguaje visual de `main`
 * (texto centrado y realce por distancia) y añade la cabecera de estrofa.
 * El desplazamiento vertical sigue viviendo en `KaraokeStage`.
 */
export const StanzaLyricsView: React.FC<StanzaLyricsViewProps> = ({
  grouping,
  focusIndex,
  stanzaFocusIndex,
  noteLineIndex,
  noteSince,
  noteBpm,
  noteRef,
  synced,
  isLaptop,
  userScrolling,
  lyricColor,
  onSeek,
  lineRefs,
}) => {
  const handleSeek = useCallback(
    (time: number) => {
      if (synced && time >= 0) onSeek(time);
    },
    [onSeek, synced]
  );

  const registerRef = useCallback(
    (index: number, element: HTMLElement | null) => {
      lineRefs.current[index] = element;
    },
    [lineRefs]
  );

  const totalStanzas = grouping.stanzas.length;

  return (
    <div role="group" aria-label="Letra por estrofas" className="w-full pb-8">
      {grouping.stanzas.map((stanza) => (
        <StanzaView
          key={stanza.index}
          stanza={stanza}
          totalStanzas={totalStanzas}
          focusIndex={focusIndex}
          stanzaFocusIndex={stanzaFocusIndex}
          noteLineIndex={noteLineIndex}
          noteSince={noteSince}
          noteBpm={noteBpm}
          noteRef={noteRef}
          synced={synced}
          isLaptop={isLaptop}
          userScrolling={userScrolling}
          lyricColor={lyricColor}
          onSeek={handleSeek}
          registerRef={registerRef}
        />
      ))}
    </div>
  );
};
