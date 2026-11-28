import { create } from "zustand";
import { applyFxToDOM } from "./useFxStore";

export type ScreenDensityMode = "laptop" | "monitor";
export type KaraokeGradientPalette =
  | "emerald"
  | "violet"
  | "sunset"
  | "ocean"
  | "citrus"
  | "candy";

export type KaraokeLyricColor =
  | "emerald"
  | "ink"
  | "amber"
  | "sky"
  | "rose"
  | "violet";

/** Resaltado de línea completa o barrido progresivo de izquierda a derecha. */
export type KaraokeLyricStyle = "highlight" | "wipe";

interface SettingsState {
  densityMode: ScreenDensityMode;
  setDensityMode: (mode: ScreenDensityMode) => void;
  applyDensityToDOM: (mode: ScreenDensityMode) => void;

  // Karaoke Aurora Gradient Background
  karaokeGradientEnabled: boolean;
  karaokeGradientAnimated: boolean;
  karaokeGradientPalette: KaraokeGradientPalette;
  setKaraokeGradientEnabled: (enabled: boolean) => void;
  setKaraokeGradientAnimated: (animated: boolean) => void;
  setKaraokeGradientPalette: (palette: KaraokeGradientPalette) => void;

  // Color del verso activo en el karaoke
  karaokeLyricColor: KaraokeLyricColor;
  setKaraokeLyricColor: (color: KaraokeLyricColor) => void;

  // Animación del verso activo: resaltado completo o barrido
  karaokeLyricStyle: KaraokeLyricStyle;
  setKaraokeLyricStyle: (style: KaraokeLyricStyle) => void;
}

export const DENSITY_STORAGE_KEY = "kumbia_app_density";
export const GRADIENT_ENABLED_KEY = "kumbia_karaoke_gradient_enabled";
export const GRADIENT_ANIMATED_KEY = "kumbia_karaoke_gradient_animated";
export const GRADIENT_PALETTE_KEY = "kumbia_karaoke_gradient_palette";
export const LYRIC_COLOR_KEY = "kumbia_karaoke_lyric_color";
export const LYRIC_STYLE_KEY = "kumbia_karaoke_lyric_style";

export function getStoredDensity(): ScreenDensityMode {
  if (typeof window === "undefined") return "monitor";
  try {
    const saved =
      localStorage.getItem(DENSITY_STORAGE_KEY) ||
      localStorage.getItem("kumbia_player_density");
    if (saved === "laptop" || saved === "monitor") {
      return saved as ScreenDensityMode;
    }
    return window.innerHeight < 860 ? "laptop" : "monitor";
  } catch {
    return "monitor";
  }
}

export function getStoredGradientEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const val = localStorage.getItem(GRADIENT_ENABLED_KEY);
    return val === null ? true : val === "true";
  } catch {
    return true;
  }
}

export function getStoredGradientAnimated(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const val = localStorage.getItem(GRADIENT_ANIMATED_KEY);
    return val === null ? true : val === "true";
  } catch {
    return true;
  }
}

export function getStoredGradientPalette(): KaraokeGradientPalette {
  if (typeof window === "undefined") return "emerald";
  try {
    const val = localStorage.getItem(GRADIENT_PALETTE_KEY);
    if (
      val === "emerald" ||
      val === "violet" ||
      val === "sunset" ||
      val === "ocean" ||
      val === "citrus" ||
      val === "candy"
    ) {
      return val as KaraokeGradientPalette;
    }
  } catch {
    // ignore
  }
  return "emerald";
}

export function getStoredLyricColor(): KaraokeLyricColor {
  if (typeof window === "undefined") return "emerald";
  try {
    const val = localStorage.getItem(LYRIC_COLOR_KEY);
    if (
      val === "emerald" ||
      val === "ink" ||
      val === "amber" ||
      val === "sky" ||
      val === "rose" ||
      val === "violet"
    ) {
      return val as KaraokeLyricColor;
    }
  } catch {
    // ignore
  }
  return "emerald";
}

export function getStoredLyricStyle(): KaraokeLyricStyle {
  if (typeof window === "undefined") return "highlight";
  try {
    const val = localStorage.getItem(LYRIC_STYLE_KEY);
    if (val === "highlight" || val === "wipe") {
      return val as KaraokeLyricStyle;
    }
  } catch {
    // ignore
  }
  return "highlight";
}

export function applyDensityToDOM(mode: ScreenDensityMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-density", mode);

  if (mode === "laptop") {
    root.classList.add("density-laptop");
    root.classList.remove("density-monitor");
    // Al seleccionar laptop, aplicar perfil reducido para máxima fluidez y menor carga GPU
    applyFxToDOM("reduced");
  } else {
    root.classList.add("density-monitor");
    root.classList.remove("density-laptop");
    // Al seleccionar monitor, habilitar perfil completo con alta fidelidad
    applyFxToDOM("full");
  }
}

// Inicialización temprana al cargar el módulo
const initialDensity = getStoredDensity();
applyDensityToDOM(initialDensity);

export const useSettingsStore = create<SettingsState>((set) => ({
  densityMode: initialDensity,
  setDensityMode: (mode: ScreenDensityMode) => {
    try {
      localStorage.setItem(DENSITY_STORAGE_KEY, mode);
      localStorage.setItem("kumbia_player_density", mode);
      localStorage.setItem("kumbia_explorer_density", mode);
      if (mode === "laptop") {
        localStorage.setItem("kumbiatag_fx_level", "reduced");
      } else {
        localStorage.setItem("kumbiatag_fx_level", "full");
      }
    } catch {
      // ignore
    }
    applyDensityToDOM(mode);
    set({ densityMode: mode });
  },
  applyDensityToDOM,

  // Aurora Gradient Background
  karaokeGradientEnabled: getStoredGradientEnabled(),
  karaokeGradientAnimated: getStoredGradientAnimated(),
  karaokeGradientPalette: getStoredGradientPalette(),

  setKaraokeGradientEnabled: (enabled: boolean) => {
    try {
      localStorage.setItem(GRADIENT_ENABLED_KEY, String(enabled));
    } catch {}
    set({ karaokeGradientEnabled: enabled });
  },

  setKaraokeGradientAnimated: (animated: boolean) => {
    try {
      localStorage.setItem(GRADIENT_ANIMATED_KEY, String(animated));
    } catch {}
    set({ karaokeGradientAnimated: animated });
  },

  setKaraokeGradientPalette: (palette: KaraokeGradientPalette) => {
    try {
      localStorage.setItem(GRADIENT_PALETTE_KEY, palette);
    } catch {}
    set({ karaokeGradientPalette: palette });
  },

  karaokeLyricColor: getStoredLyricColor(),

  setKaraokeLyricColor: (color: KaraokeLyricColor) => {
    try {
      localStorage.setItem(LYRIC_COLOR_KEY, color);
    } catch {}
    set({ karaokeLyricColor: color });
  },

  karaokeLyricStyle: getStoredLyricStyle(),

  setKaraokeLyricStyle: (style: KaraokeLyricStyle) => {
    try {
      localStorage.setItem(LYRIC_STYLE_KEY, style);
    } catch {}
    set({ karaokeLyricStyle: style });
  },
}));
