export type AudioFormatFilter = "TODOS" | "MP3" | "FLAC" | "M4A";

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
