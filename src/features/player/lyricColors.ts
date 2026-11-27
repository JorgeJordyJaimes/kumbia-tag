import type { KaraokeLyricColor } from "../../stores/useSettingsStore";

export interface LyricColorConfig {
  id: KaraokeLyricColor;
  label: string;
  emoji: string;
  textClass: string;
  /** Color del resplandor del verso activo, en formato CSS. */
  glow: string;
}

export const KARAOKE_LYRIC_COLORS: Record<KaraokeLyricColor, LyricColorConfig> =
  {
    emerald: {
      id: "emerald",
      label: "Esmeralda",
      emoji: "🟢",
      textClass: "text-emerald-600 dark:text-emerald-400",
      glow: "rgba(16,185,129,0.55)",
    },
    ink: {
      id: "ink",
      label: "Tinta",
      emoji: "⚫",
      textClass: "text-slate-900 dark:text-slate-50",
      glow: "rgba(148,163,184,0.45)",
    },
    amber: {
      id: "amber",
      label: "Ámbar",
      emoji: "🟠",
      textClass: "text-amber-600 dark:text-amber-400",
      glow: "rgba(245,158,11,0.5)",
    },
    sky: {
      id: "sky",
      label: "Cielo",
      emoji: "🔵",
      textClass: "text-sky-600 dark:text-sky-400",
      glow: "rgba(56,189,248,0.5)",
    },
    rose: {
      id: "rose",
      label: "Rosa",
      emoji: "🔴",
      textClass: "text-rose-600 dark:text-rose-400",
      glow: "rgba(244,63,94,0.5)",
    },
    violet: {
      id: "violet",
      label: "Violeta",
      emoji: "🟣",
      textClass: "text-violet-600 dark:text-violet-400",
      glow: "rgba(139,92,246,0.5)",
    },
  };
