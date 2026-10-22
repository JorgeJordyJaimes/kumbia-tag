export type AudioFormatFilter = string;

export type MediaFilter = "all" | "audio_only" | "with_images" | "no_cover";

export interface TableSortConfig {
  column: string;
  direction: "asc" | "desc";
}

export interface TaskProgress {
  taskId: string;
  title: string;
  current: number;
  total: number;
  percentage: number;
  currentFile?: string;
  status: "idle" | "running" | "completed" | "error";
}
