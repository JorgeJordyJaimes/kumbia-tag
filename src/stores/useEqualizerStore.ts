import { create } from "zustand";
import {
  EQ_BANDS,
  EQ_PRESETS,
  updateEqualizerGains,
} from "../services/equalizerService";

interface EqualizerState {
  isOpen: boolean;
  isEnabled: boolean;
  gains: number[];
  preamp: number;
  activePreset: string;

  setIsOpen: (isOpen: boolean) => void;
  setIsEnabled: (isEnabled: boolean) => void;
  setBandGain: (index: number, gain: number) => void;
  setAllGains: (gains: number[], presetName?: string) => void;
  setPreamp: (preamp: number) => void;
  resetGains: () => void;
  applyPreset: (presetName: string) => void;
}

const STORAGE_ENABLED = "kumbia_eq_enabled";
const STORAGE_GAINS = "kumbia_eq_gains";
const STORAGE_PREAMP = "kumbia_eq_preamp";

function getInitialGains(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_GAINS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === EQ_BANDS.length) {
        return parsed.map((v) => (typeof v === "number" && !isNaN(v) ? Math.max(-15, Math.min(15, v)) : 0));
      }
    }
  } catch {}
  return new Array(EQ_BANDS.length).fill(0);
}

function getInitialEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_ENABLED) === "true";
  } catch {}
  return false;
}

function getInitialPreamp(): number {
  try {
    const raw = parseFloat(localStorage.getItem(STORAGE_PREAMP) || "0");
    return isNaN(raw) ? 0 : Math.max(-15, Math.min(15, raw));
  } catch {}
  return 0;
}

const initialGains = getInitialGains();
const initialEnabled = getInitialEnabled();
const initialPreamp = getInitialPreamp();

export const useEqualizerStore = create<EqualizerState>((set, get) => ({
  isOpen: false,
  isEnabled: initialEnabled,
  gains: initialGains,
  preamp: initialPreamp,
  activePreset: "Plano",

  setIsOpen: (isOpen: boolean) => set({ isOpen }),

  setIsEnabled: (isEnabled: boolean) => {
    try {
      localStorage.setItem(STORAGE_ENABLED, String(isEnabled));
    } catch {}
    set({ isEnabled });
    const { gains, preamp } = get();
    updateEqualizerGains(gains, isEnabled, preamp);
  },

  setBandGain: (index: number, gain: number) => {
    const clamped = Math.max(-15, Math.min(15, Math.round(gain * 10) / 10));
    set((state) => {
      const nextGains = [...state.gains];
      nextGains[index] = clamped;
      try {
        localStorage.setItem(STORAGE_GAINS, JSON.stringify(nextGains));
      } catch {}
      updateEqualizerGains(nextGains, state.isEnabled, state.preamp);
      return { gains: nextGains, activePreset: "Personalizado" };
    });
  },

  setAllGains: (gains: number[], presetName: string = "Personalizado") => {
    const safeGains = gains.map((g) => Math.max(-15, Math.min(15, Math.round(g * 10) / 10)));
    try {
      localStorage.setItem(STORAGE_GAINS, JSON.stringify(safeGains));
    } catch {}
    set((state) => {
      updateEqualizerGains(safeGains, state.isEnabled, state.preamp);
      return { gains: safeGains, activePreset: presetName };
    });
  },

  setPreamp: (preamp: number) => {
    const clamped = Math.max(-15, Math.min(15, Math.round(preamp * 10) / 10));
    try {
      localStorage.setItem(STORAGE_PREAMP, String(clamped));
    } catch {}
    set((state) => {
      updateEqualizerGains(state.gains, state.isEnabled, clamped);
      return { preamp: clamped };
    });
  },

  resetGains: () => {
    const flat = new Array(EQ_BANDS.length).fill(0);
    try {
      localStorage.setItem(STORAGE_GAINS, JSON.stringify(flat));
      localStorage.setItem(STORAGE_PREAMP, "0");
    } catch {}
    set((state) => {
      updateEqualizerGains(flat, state.isEnabled, 0);
      return { gains: flat, preamp: 0, activePreset: "Plano" };
    });
  },

  applyPreset: (presetName: string) => {
    const presetGains = EQ_PRESETS[presetName];
    if (!presetGains) return;
    get().setAllGains(presetGains, presetName);
  },
}));
