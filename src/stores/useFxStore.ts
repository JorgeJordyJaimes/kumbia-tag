import { create } from "zustand";

export type FxLevel = "auto" | "full" | "reduced" | "min";
export type EffectiveFx = "full" | "reduced" | "min";

interface FxState {
  fxLevel: FxLevel;
  effectiveLevel: EffectiveFx;
  governorActive: boolean;
  setFxLevel: (level: FxLevel) => void;
  triggerGovernorDown: () => void;
}

const STORAGE_KEY = "kumbiatag_fx_level";

export function detectHeuristicLevel(): EffectiveFx {
  if (typeof window === "undefined" || typeof navigator === "undefined") return "full";

  // 1. Respetar prefers-reduced-motion
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return "min";
  }


  const cores = navigator.hardwareConcurrency || 8;
  const memory = (navigator as any).deviceMemory || 16;

  // 2. Comprobar si el modo de densidad configurado o persistido es laptop
  try {
    const savedDensity =
      localStorage.getItem("kumbia_app_density") ||
      localStorage.getItem("kumbia_player_density");
    if (savedDensity === "laptop") {
      return "reduced";
    }
  } catch {
    // ignore
  }

  // 3. Heurística de hardware:
  // - Cores <= 4 o memoria <= 8 GB (equipos modestos o laptops de entrada)
  // - Cores <= 8 en pantallas compactas (<= 900px vertical, ej. 1366x768 o 1080p al 125% = 864px)
  const isCompactScreen = typeof window !== "undefined" && window.innerHeight <= 900;
  if (cores <= 4 || memory <= 8 || (cores <= 8 && isCompactScreen)) {
    return "reduced";
  }

  return "full";
}

export function applyFxToDOM(level: EffectiveFx) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-fx", level);

  const toggle = (cls: string, active: boolean) => {
    if (active) root.classList.add(cls);
    else root.classList.remove(cls);
  };

  if (level === "min") {
    toggle("perf-no-shadow", true);
    toggle("perf-no-filter", true);
    toggle("perf-no-blur", true);
    toggle("perf-no-gradient", false);
    toggle("perf-no-anim", true);
    toggle("perf-no-hover", false);
  } else if (level === "reduced") {
    toggle("perf-no-shadow", false);
    toggle("perf-no-filter", true);
    toggle("perf-no-blur", true);
    toggle("perf-no-gradient", false);
    toggle("perf-no-anim", false);
    toggle("perf-no-hover", false);
  } else {
    // full
    toggle("perf-no-shadow", false);
    toggle("perf-no-filter", false);
    toggle("perf-no-blur", false);
    toggle("perf-no-gradient", false);
    toggle("perf-no-anim", false);
    toggle("perf-no-hover", false);
  }
}

const getInitialFxLevel = (): FxLevel => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "full" || saved === "reduced" || saved === "min" || saved === "auto") {
      return saved as FxLevel;
    }
    const savedDensity =
      localStorage.getItem("kumbia_app_density") ||
      localStorage.getItem("kumbia_player_density");
    if (savedDensity === "laptop") {
      return "reduced";
    }
    if (savedDensity === "monitor") {
      return "full";
    }
  } catch {
    // ignore
  }
  // Por defecto arrancamos en modo auto para que detecte automáticamente el hardware (laptop vs PC de escritorio)
  return "auto";
};

const initialLevel = getInitialFxLevel();
const initialEffective: EffectiveFx =
  initialLevel === "auto" ? detectHeuristicLevel() : initialLevel;
applyFxToDOM(initialEffective);

export const useFxStore = create<FxState>((set, get) => ({
  fxLevel: initialLevel,
  effectiveLevel: initialEffective,
  governorActive: false,
  setFxLevel: (level: FxLevel) => {
    try {
      localStorage.setItem(STORAGE_KEY, level);
    } catch {
      // ignore
    }

    const effective = level === "auto" ? detectHeuristicLevel() : level;
    applyFxToDOM(effective);
    set({ fxLevel: level, effectiveLevel: effective, governorActive: false });
  },
  triggerGovernorDown: () => {
    const { fxLevel, effectiveLevel } = get();
    if (fxLevel !== "auto") return; // Solo el modo auto se adapta por gobernador

    if (effectiveLevel === "full") {
      applyFxToDOM("reduced");
      set({ effectiveLevel: "reduced", governorActive: true });
    } else if (effectiveLevel === "reduced") {
      applyFxToDOM("min");
      set({ effectiveLevel: "min", governorActive: true });
    }
  },
}));
