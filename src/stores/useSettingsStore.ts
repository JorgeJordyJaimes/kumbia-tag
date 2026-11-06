import { create } from "zustand";
import { applyFxToDOM } from "./useFxStore";

export type ScreenDensityMode = "laptop" | "monitor";

interface SettingsState {
  densityMode: ScreenDensityMode;
  setDensityMode: (mode: ScreenDensityMode) => void;
  applyDensityToDOM: (mode: ScreenDensityMode) => void;
}

export const DENSITY_STORAGE_KEY = "kumbia_app_density";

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
}));
