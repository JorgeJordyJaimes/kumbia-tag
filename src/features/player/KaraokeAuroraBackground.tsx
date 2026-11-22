import React from "react";
import {
  useSettingsStore,
  KaraokeGradientPalette,
} from "../../stores/useSettingsStore";
import { useThemeStore } from "../../stores/useThemeStore";

export interface PaletteConfig {
  id: KaraokeGradientPalette;
  label: string;
  emoji: string;
  dark: {
    bg: string;
    orb1: string;
    orb2: string;
    orb3: string;
    glow: string;
  };
  light: {
    bg: string;
    orb1: string;
    orb2: string;
    orb3: string;
    glow: string;
  };
}

export const KARAOKE_PALETTES: Record<KaraokeGradientPalette, PaletteConfig> = {
  emerald: {
    id: "emerald",
    label: "Esmeralda Kumbia",
    emoji: "🟢",
    dark: {
      bg: "bg-[#040a08]",
      orb1: "bg-emerald-500/40",
      orb2: "bg-teal-600/35",
      orb3: "bg-cyan-500/28",
      glow: "from-emerald-500/20 via-teal-500/10 to-transparent",
    },
    light: {
      bg: "bg-[#f2fbf6]",
      orb1: "bg-emerald-300/45",
      orb2: "bg-teal-200/40",
      orb3: "bg-sky-200/35",
      glow: "from-emerald-400/15 via-teal-300/10 to-transparent",
    },
  },
  violet: {
    id: "violet",
    label: "Aurora Violeta",
    emoji: "🟣",
    dark: {
      bg: "bg-[#090514]",
      orb1: "bg-fuchsia-500/40",
      orb2: "bg-violet-600/38",
      orb3: "bg-blue-600/30",
      glow: "from-fuchsia-500/22 via-purple-500/12 to-transparent",
    },
    light: {
      bg: "bg-[#faf5ff]",
      orb1: "bg-pink-300/45",
      orb2: "bg-purple-300/40",
      orb3: "bg-orange-200/35",
      glow: "from-fuchsia-400/15 via-purple-300/10 to-transparent",
    },
  },
  sunset: {
    id: "sunset",
    label: "Atardecer Solar",
    emoji: "🟠",
    dark: {
      bg: "bg-[#0e0604]",
      orb1: "bg-orange-500/40",
      orb2: "bg-amber-500/38",
      orb3: "bg-rose-600/30",
      glow: "from-orange-500/22 via-amber-500/12 to-transparent",
    },
    light: {
      bg: "bg-[#fffaf0]",
      orb1: "bg-orange-300/45",
      orb2: "bg-rose-200/40",
      orb3: "bg-amber-200/35",
      glow: "from-orange-400/15 via-amber-300/10 to-transparent",
    },
  },
  ocean: {
    id: "ocean",
    label: "Océano Neón",
    emoji: "🔵",
    dark: {
      bg: "bg-[#030914]",
      orb1: "bg-cyan-500/40",
      orb2: "bg-blue-600/38",
      orb3: "bg-teal-500/30",
      glow: "from-cyan-500/22 via-blue-500/12 to-transparent",
    },
    light: {
      bg: "bg-[#f0f9ff]",
      orb1: "bg-sky-300/45",
      orb2: "bg-cyan-200/40",
      orb3: "bg-indigo-200/35",
      glow: "from-sky-400/15 via-cyan-300/10 to-transparent",
    },
  },
};

interface KaraokeAuroraBackgroundProps {
  isLaptop?: boolean;
}

export const KaraokeAuroraBackground: React.FC<KaraokeAuroraBackgroundProps> = ({
  isLaptop = false,
}) => {
  const karaokeGradientEnabled = useSettingsStore(
    (s) => s.karaokeGradientEnabled
  );
  const karaokeGradientAnimated = useSettingsStore(
    (s) => s.karaokeGradientAnimated
  );
  const karaokeGradientPalette = useSettingsStore(
    (s) => s.karaokeGradientPalette
  );
  const theme = useThemeStore((s) => s.theme);

  if (!karaokeGradientEnabled) return null;

  const currentConfig =
    KARAOKE_PALETTES[karaokeGradientPalette] || KARAOKE_PALETTES.emerald;
  const isDark = theme === "dark";
  const colors = isDark ? currentConfig.dark : currentConfig.light;

  return (
    <div
      className={`absolute inset-0 overflow-hidden pointer-events-none select-none z-0 transition-colors duration-500 ${
        colors.bg
      } ${karaokeGradientAnimated ? "" : "aurora-paused"}`}
      aria-hidden="true"
    >
      {/* Orbe 1 Principal (Centro-Inferior: baña el escenario de luz ascendente) */}
      <div
        className={`aurora-orb aurora-orb-1 ${colors.orb1} ${
          isLaptop
            ? "w-72 h-72 -bottom-20 left-1/2 -translate-x-1/2 blur-[45px]"
            : "w-96 h-96 -bottom-24 left-1/2 -translate-x-1/2 blur-[65px]"
        }`}
      />

      {/* Orbe 2 Secundario (Superior-Izquierdo: atmósfera envolvente) */}
      <div
        className={`aurora-orb aurora-orb-2 ${colors.orb2} ${
          isLaptop
            ? "w-60 h-60 -top-16 -left-12 blur-[40px]"
            : "w-80 h-80 -top-20 -left-16 blur-[60px]"
        }`}
      />

      {/* Orbe 3 Terciario (Lateral-Derecho: equilibrio y profundidad) */}
      <div
        className={`aurora-orb aurora-orb-3 ${colors.orb3} ${
          isLaptop
            ? "w-56 h-56 top-1/3 -right-12 blur-[40px]"
            : "w-72 h-72 top-1/4 -right-16 blur-[55px]"
        }`}
      />

      {/* Haz Lumínico Vertical Suave desde la base (Stage Uplight) */}
      <div
        className={`absolute inset-x-0 bottom-0 h-40 sm:h-52 bg-gradient-to-t ${colors.glow} pointer-events-none`}
      />

      {/* Máscara de Viñeta Suave para bordes orgánicos integrados */}
      <div
        className={`absolute inset-0 pointer-events-none ${
          isDark
            ? "bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(4,9,11,0.5)_100%)]"
            : "bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(240,253,244,0.4)_100%)]"
        }`}
      />
    </div>
  );
};
