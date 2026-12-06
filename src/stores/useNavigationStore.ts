import { create } from "zustand";
import type { GroupByField } from "../types/explorer";

export type AppTab = "editor" | "explorer" | "player";

/** Destino pendiente que el Explorador aplica al montarse o al recibirlo. */
export interface ExplorerTarget {
  field: GroupByField;
  value: string;
}

interface NavigationState {
  activeTab: AppTab;
  explorerTarget: ExplorerTarget | null;
  setActiveTab: (tab: AppTab) => void;
  /** Abre el Explorador agrupado por `field` y selecciona `value`. */
  openExplorerGroupedBy: (field: GroupByField, value: string) => void;
  clearExplorerTarget: () => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  activeTab: "editor",
  explorerTarget: null,
  setActiveTab: (activeTab) => set({ activeTab }),
  openExplorerGroupedBy: (field, value) =>
    set({ activeTab: "explorer", explorerTarget: { field, value } }),
  clearExplorerTarget: () => set({ explorerTarget: null }),
}));
