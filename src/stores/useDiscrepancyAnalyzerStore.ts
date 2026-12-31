import { create } from "zustand";
import type { AudioMetadata } from "../types";
import {
  TARGET_FIELDS,
  findDiscrepancies,
  findEncodingIssues,
  type DiscrepancyCluster,
  type EncodingIssue,
  type TargetField,
} from "../features/discrepancy-analyzer/discrepancyService";
import {
  findMikCommentIssues,
  type MikCommentIssue,
} from "../features/discrepancy-analyzer/mikCommentCleaner";

/**
 * Resultado congelado del último ciclo de análisis. Los cambios posteriores en
 * los metadatos de la biblioteca no lo modifican hasta que el usuario pulsa
 * «Analizar discrepancias».
 */
export interface DiscrepancyAnalysisSnapshot {
  analyzedAt: number;
  /** Referencia a la lista de pistas con la que se realizó el análisis. */
  sourceTracks: AudioMetadata[];
  clustersByField: Record<TargetField, DiscrepancyCluster[]>;
  encodingIssues: EncodingIssue[];
  mikIssues: MikCommentIssue[];
}

interface DiscrepancyAnalyzerState {
  snapshot: DiscrepancyAnalysisSnapshot | null;
  /** Grupos ignorados durante el ciclo de análisis actual (id estable del clúster). */
  ignoredClusterIds: Record<string, true>;
  ignoredEncodingIds: Record<string, true>;
  ignoredMikIds: Record<string, true>;
  /** Ejecuta un análisis nuevo, reemplaza el snapshot y limpia los ignorados. */
  analyze: (tracks: AudioMetadata[]) => DiscrepancyAnalysisSnapshot;
  /**
   * Ejecuta el análisis inicial solo si todavía no hay ninguno y hay pistas.
   * Si ya existe un snapshot no lo toca, aunque los metadatos hayan cambiado.
   */
  ensureInitialAnalysis: (tracks: AudioMetadata[]) => void;
  ignoreCluster: (clusterId: string) => void;
  ignoreEncodingIssue: (issueId: string) => void;
  ignoreMikIssue: (issueId: string) => void;
  /** Vuelve al estado inicial (útil en pruebas). */
  reset: () => void;
}

const INITIAL_STATE = {
  snapshot: null,
  ignoredClusterIds: {},
  ignoredEncodingIds: {},
  ignoredMikIds: {},
} satisfies Pick<
  DiscrepancyAnalyzerState,
  "snapshot" | "ignoredClusterIds" | "ignoredEncodingIds" | "ignoredMikIds"
>;

function buildSnapshot(tracks: AudioMetadata[], analyzedAt: number): DiscrepancyAnalysisSnapshot {
  const clustersByField = {} as Record<TargetField, DiscrepancyCluster[]>;
  for (const field of TARGET_FIELDS) {
    clustersByField[field.key] = findDiscrepancies(tracks, field.key);
  }
  return {
    analyzedAt,
    sourceTracks: tracks,
    clustersByField,
    encodingIssues: findEncodingIssues(tracks),
    mikIssues: findMikCommentIssues(tracks),
  };
}

export const useDiscrepancyAnalyzerStore = create<DiscrepancyAnalyzerState>((set, get) => ({
  ...INITIAL_STATE,
  analyze: (tracks) => {
    const snapshot = buildSnapshot(tracks, Date.now());
    set({
      snapshot,
      ignoredClusterIds: {},
      ignoredEncodingIds: {},
      ignoredMikIds: {},
    });
    return snapshot;
  },
  ensureInitialAnalysis: (tracks) => {
    if (get().snapshot !== null || tracks.length === 0) return;
    get().analyze(tracks);
  },
  ignoreCluster: (clusterId) =>
    set((state) => ({
      ignoredClusterIds: { ...state.ignoredClusterIds, [clusterId]: true },
    })),
  ignoreEncodingIssue: (issueId) =>
    set((state) => ({
      ignoredEncodingIds: { ...state.ignoredEncodingIds, [issueId]: true },
    })),
  ignoreMikIssue: (issueId) =>
    set((state) => ({
      ignoredMikIds: { ...state.ignoredMikIds, [issueId]: true },
    })),
  reset: () => set({ ...INITIAL_STATE }),
}));
