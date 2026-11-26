import React, { useEffect, useRef } from "react";
import {
  useSettingsStore,
  KaraokeGradientPalette,
} from "../../stores/useSettingsStore";
import { useThemeStore } from "../../stores/useThemeStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import {
  computeAuroraEnergy,
  getAuroraGlow,
  getAuroraPulse,
} from "./auroraEnergy";

export interface PaletteConfig {
  id: KaraokeGradientPalette;
  label: string;
  emoji: string;
  dark: {
    bg: string;
    orb1: string;
    orb2: string;
    orb3: string;
    void: string;
    glow: string;
  };
  light: {
    bg: string;
    orb1: string;
    orb2: string;
    orb3: string;
    void: string;
    glow: string;
  };
}

export const KARAOKE_PALETTES: Record<KaraokeGradientPalette, PaletteConfig> = {
  emerald: {
    id: "emerald",
    label: "Esmeralda Kumbia",
    emoji: "🟢",
    dark: {
      bg: "bg-[#03100b]",
      orb1: "bg-emerald-400/60",
      orb2: "bg-teal-500/55",
      orb3: "bg-cyan-500/45",
      void: "bg-[#03100b]/80",
      glow: "from-emerald-400/30 via-teal-500/15 to-transparent",
    },
    light: {
      bg: "bg-[#effcf4]",
      orb1: "bg-emerald-300/60",
      orb2: "bg-teal-200/55",
      orb3: "bg-sky-300/45",
      void: "bg-white/60",
      glow: "from-emerald-300/25 via-teal-200/15 to-transparent",
    },
  },
  violet: {
    id: "violet",
    label: "Aurora Violeta",
    emoji: "🟣",
    dark: {
      bg: "bg-[#0a0414]",
      orb1: "bg-fuchsia-500/60",
      orb2: "bg-violet-500/55",
      orb3: "bg-blue-500/45",
      void: "bg-[#0a0414]/80",
      glow: "from-fuchsia-500/30 via-purple-500/15 to-transparent",
    },
    light: {
      bg: "bg-[#fbf4ff]",
      orb1: "bg-pink-300/60",
      orb2: "bg-purple-300/55",
      orb3: "bg-orange-200/45",
      void: "bg-white/60",
      glow: "from-fuchsia-300/25 via-purple-200/15 to-transparent",
    },
  },
  sunset: {
    id: "sunset",
    label: "Atardecer Solar",
    emoji: "🟠",
    dark: {
      bg: "bg-[#120604]",
      orb1: "bg-orange-500/60",
      orb2: "bg-amber-400/55",
      orb3: "bg-rose-500/50",
      void: "bg-[#120604]/80",
      glow: "from-orange-400/30 via-amber-400/15 to-transparent",
    },
    light: {
      bg: "bg-[#fff8ee]",
      orb1: "bg-orange-300/60",
      orb2: "bg-rose-200/55",
      orb3: "bg-amber-200/45",
      void: "bg-white/60",
      glow: "from-orange-300/25 via-amber-200/15 to-transparent",
    },
  },
  ocean: {
    id: "ocean",
    label: "Océano Neón",
    emoji: "🔵",
    dark: {
      bg: "bg-[#020c16]",
      orb1: "bg-cyan-400/60",
      orb2: "bg-blue-500/55",
      orb3: "bg-teal-400/45",
      void: "bg-[#020c16]/80",
      glow: "from-cyan-400/30 via-blue-500/15 to-transparent",
    },
    light: {
      bg: "bg-[#eefaff]",
      orb1: "bg-sky-300/60",
      orb2: "bg-cyan-200/55",
      orb3: "bg-indigo-200/45",
      void: "bg-white/60",
      glow: "from-sky-300/25 via-cyan-200/15 to-transparent",
    },
  },
  citrus: {
    id: "citrus",
    label: "Cítrico Neón",
    emoji: "🍋",
    dark: {
      bg: "bg-[#0b0f03]",
      orb1: "bg-lime-400/60",
      orb2: "bg-violet-500/55",
      orb3: "bg-yellow-300/45",
      void: "bg-[#0b0f03]/80",
      glow: "from-lime-400/30 via-violet-500/15 to-transparent",
    },
    light: {
      bg: "bg-[#fbfdec]",
      orb1: "bg-lime-300/60",
      orb2: "bg-violet-300/50",
      orb3: "bg-yellow-200/50",
      void: "bg-white/60",
      glow: "from-lime-300/25 via-violet-200/15 to-transparent",
    },
  },
  candy: {
    id: "candy",
    label: "Caramelo Neón",
    emoji: "🍬",
    dark: {
      bg: "bg-[#0b0410]",
      orb1: "bg-pink-500/60",
      orb2: "bg-cyan-400/55",
      orb3: "bg-violet-500/50",
      void: "bg-[#0b0410]/80",
      glow: "from-pink-500/30 via-cyan-400/15 to-transparent",
    },
    light: {
      bg: "bg-[#fdf4fb]",
      orb1: "bg-pink-300/60",
      orb2: "bg-cyan-200/55",
      orb3: "bg-violet-200/50",
      void: "bg-white/60",
      glow: "from-pink-300/25 via-cyan-200/15 to-transparent",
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
  const containerRef = useRef<HTMLDivElement | null>(null);

  // El fondo respira con el espectro del audio. Se escribe directamente sobre
  // variables CSS para no re-renderizar el árbol en cada fotograma.
  useEffect(() => {
    if (!karaokeGradientEnabled) return;
    const element = containerRef.current;
    if (!element) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!karaokeGradientAnimated || reduceMotion) {
      element.style.setProperty("--aurora-pulse", "1");
      element.style.setProperty("--aurora-energy", "1");
      return;
    }

    let raf = 0;
    let pulse = 1;
    let glow = 1;

    const tick = () => {
      const state = usePlayerStore.getState();
      const data = state.isPlaying ? state.getFrequencyData() : null;
      const energy = computeAuroraEnergy(data);
      const targetPulse = data ? getAuroraPulse(energy) : 1;
      const targetGlow = data ? getAuroraGlow(energy) : 0.92;

      pulse += (targetPulse - pulse) * 0.15;
      glow += (targetGlow - glow) * 0.15;

      element.style.setProperty("--aurora-pulse", pulse.toFixed(3));
      element.style.setProperty("--aurora-energy", glow.toFixed(3));
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [karaokeGradientEnabled, karaokeGradientAnimated]);

  if (!karaokeGradientEnabled) return null;

  const currentConfig =
    KARAOKE_PALETTES[karaokeGradientPalette] || KARAOKE_PALETTES.emerald;
  const isDark = theme === "dark";
  const colors = isDark ? currentConfig.dark : currentConfig.light;

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 overflow-hidden pointer-events-none select-none z-0 transition-colors duration-500 ${colors.bg} ${
        karaokeGradientAnimated ? "" : "aurora-paused"
      }`}
      aria-hidden="true"
    >
      {/* Capa reactiva al audio: los orbes laten con los graves */}
      <div
        className="absolute inset-0"
        style={{
          transform: "scale(var(--aurora-pulse, 1))",
          transformOrigin: "50% 55%",
          opacity: "var(--aurora-energy, 1)",
          willChange: "transform, opacity",
        }}
      >
        {/* Orbe 1: graves, abajo-izquierda */}
        <div
          className={`aurora-orb aurora-orb-1 ${colors.orb1} ${
            isLaptop
              ? "w-[24rem] h-[24rem] -bottom-24 -left-20 blur-[70px]"
              : "w-[34rem] h-[34rem] -bottom-32 -left-28 blur-[90px]"
          }`}
        />

        {/* Orbe 2: agudos, arriba-derecha */}
        <div
          className={`aurora-orb aurora-orb-2 ${colors.orb2} ${
            isLaptop
              ? "w-[20rem] h-[20rem] -top-20 -right-16 blur-[65px]"
              : "w-[28rem] h-[28rem] -top-28 -right-24 blur-[85px]"
          }`}
        />

        {/* Orbe 3: medios, centro-derecha */}
        <div
          className={`aurora-orb aurora-orb-3 ${colors.orb3} ${
            isLaptop
              ? "w-[18rem] h-[18rem] top-1/4 right-1/4 blur-[60px]"
              : "w-[24rem] h-[24rem] top-1/4 right-1/4 blur-[75px]"
          }`}
        />
      </div>

      {/* Hueco central: da profundidad de mesh gradient y protege la letra */}
      <div
        className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ${colors.void} ${
          isLaptop
            ? "w-[26rem] h-[22rem] blur-[70px]"
            : "w-[38rem] h-[30rem] blur-[90px]"
        }`}
      />

      {/* Haz lumínico inferior */}
      <div
        className={`absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t ${colors.glow} pointer-events-none`}
      />

      {/* Scrim central: asegura el contraste del texto sin apagar los bordes */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? "radial-gradient(ellipse 72% 58% at 50% 48%, rgba(0,0,0,0.46) 0%, rgba(0,0,0,0.22) 56%, transparent 82%)"
            : "radial-gradient(ellipse 72% 58% at 50% 48%, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.22) 56%, transparent 82%)",
        }}
      />

      {/* Viñeta de bordes para integrar el fondo con el panel */}
      <div
        className={`absolute inset-0 pointer-events-none ${
          isDark
            ? "bg-[radial-gradient(ellipse_at_center,transparent_66%,rgba(0,0,0,0.38)_100%)]"
            : "bg-[radial-gradient(ellipse_at_center,transparent_70%,rgba(255,255,255,0.32)_100%)]"
        }`}
      />
    </div>
  );
};
