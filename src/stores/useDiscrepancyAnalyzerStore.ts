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
  /** Elementos ya aplicados con éxito en este ciclo: dejan de mostrarse hasta nuevo análisis. */
  resolvedClusterIds: Record<string, true>;
  resolvedEncodingIds: Record<string, true>;
  resolvedMikIds: Record<string, true>;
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
  resolveCluster: (clusterId: string) => void;
  resolveEncodingIssues: (issueIds: string[]) => void;
  resolveMikIssues: (issueIds: string[]) => void;
  restoreResolvedCluster: (clusterId: string) => void;
  restoreResolvedMikIssues: (issueIds: string[]) => void;
  /** Vuelve al estado inicial (útil en pruebas). */
  reset: () => void;
}

const INITIAL_STATE = {
  snapshot: null,
  ignoredClusterIds: {},
  ignoredEncodingIds: {},
  ignoredMikIds: {},
  resolvedClusterIds: {},
  resolvedEncodingIds: {},
  resolvedMikIds: {},
} satisfies Pick<
  DiscrepancyAnalyzerState,
  | "snapshot"
  | "ignoredClusterIds"
  | "ignoredEncodingIds"
  | "ignoredMikIds"
  | "resolvedClusterIds"
  | "resolvedEncodingIds"
  | "resolvedMikIds"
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
      resolvedClusterIds: {},
      resolvedEncodingIds: {},
      resolvedMikIds: {},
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
  resolveCluster: (clusterId) =>
    set((state) => ({
      resolvedClusterIds: { ...state.resolvedClusterIds, [clusterId]: true },
    })),
  resolveEncodingIssues: (issueIds) =>
    set((state) => {
      if (issueIds.length === 0) return state;
      const next = { ...state.resolvedEncodingIds };
      for (const id of issueIds) next[id] = true;
      return { resolvedEncodingIds: next };
    }),
  resolveMikIssues: (issueIds) =>
    set((state) => {
      if (issueIds.length === 0) return state;
      const next = { ...state.resolvedMikIds };
      for (const id of issueIds) next[id] = true;
      return { resolvedMikIds: next };
    }),
  restoreResolvedCluster: (clusterId) =>
    set((state) => {
      if (!state.resolvedClusterIds[clusterId]) return state;
      const next = { ...state.resolvedClusterIds };
      delete next[clusterId];
      return { resolvedClusterIds: next };
    }),
  restoreResolvedMikIssues: (issueIds) =>
    set((state) => {
      if (issueIds.length === 0) return state;
      const next = { ...state.resolvedMikIds };
      for (const id of issueIds) delete next[id];
      return { resolvedMikIds: next };
    }),
  reset: () => set({ ...INITIAL_STATE }),
}));
