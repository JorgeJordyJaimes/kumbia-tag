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

  // 2. Hardware concurrency <= 4 o memoria <= 8GB (laptop o equipo modesto)
  const cores = navigator.hardwareConcurrency || 8;
  const memory = (navigator as any).deviceMemory || 16;

  if (cores <= 4 || memory <= 8) {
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
    if (saved === "auto" || saved === "full" || saved === "reduced" || saved === "min") {
      return saved as FxLevel;
    }

    // Detección automática de componentes de hardware en primera instalación o inicio
    const autoDetected = detectHeuristicLevel();
    localStorage.setItem(STORAGE_KEY, "auto");
    localStorage.setItem(
      "kumbiatag_detected_hardware",
      JSON.stringify({
        cores: typeof navigator !== "undefined" ? navigator.hardwareConcurrency || "unknown" : "unknown",
        memoryGB: typeof navigator !== "undefined" ? (navigator as any).deviceMemory || "unknown" : "unknown",
        assignedProfile: autoDetected,
        detectedAt: new Date().toISOString(),
      })
    );
  } catch {
    // ignore
  }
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
