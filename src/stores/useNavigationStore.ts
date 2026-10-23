import { create } from "zustand";

export type AppTab = "editor" | "explorer" | "player";

interface NavigationState {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  activeTab: "editor",
  setActiveTab: (activeTab) => set({ activeTab }),
}));
