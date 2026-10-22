import { create } from "zustand";

interface TaskQueueState {
  isAnalyzing: boolean;
  analyzingPaths: Set<string>;
  currentProgress: {
    current: number;
    total: number;
    currentPath: string;
    percentage: number;
  } | null;

  startAnalysis: (paths: string[]) => void;
  updateProgress: (current: number, total: number, path: string) => void;
  finishAnalysis: () => void;
}

export const useTaskQueueStore = create<TaskQueueState>((set) => ({
  isAnalyzing: false,
  analyzingPaths: new Set<string>(),
  currentProgress: null,

  startAnalysis: (paths) =>
    set({
      isAnalyzing: true,
      analyzingPaths: new Set(paths),
      currentProgress: {
        current: 0,
        total: paths.length,
        currentPath: paths[0] || "",
        percentage: 0,
      },
    }),

  updateProgress: (current, total, path) =>
    set((state) => {
      const nextAnalyzing = new Set(state.analyzingPaths);
      nextAnalyzing.delete(path);
      const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
      return {
        analyzingPaths: nextAnalyzing,
        currentProgress: {
          current,
          total,
          currentPath: path,
          percentage,
        },
      };
    }),

  finishAnalysis: () =>
    set({
      isAnalyzing: false,
      analyzingPaths: new Set(),
      currentProgress: null,
    }),
}));
