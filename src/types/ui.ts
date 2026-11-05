export type AudioFormatFilter = string[];

export type MediaFilter = "all" | "audio_only" | "with_images" | "no_cover" | "with_lyrics" | "no_lyrics";

export type CoverFilter = "all" | "has_cover" | "no_cover";

export type LyricsFilter = "all" | "has_lyrics" | "no_lyrics";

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
