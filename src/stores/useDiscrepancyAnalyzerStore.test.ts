import { beforeEach, describe, expect, it } from "vitest";
import type { AudioMetadata } from "../types";
import { TARGET_FIELDS } from "../features/discrepancy-analyzer/discrepancyService";
import { useDiscrepancyAnalyzerStore } from "./useDiscrepancyAnalyzerStore";

function makeTrack(overrides: Partial<AudioMetadata>): AudioMetadata {
  return {
    path: "C:/musica/a.mp3",
    filename: "a.mp3",
    format: "MP3",
    has_cover: false,
    ...overrides,
  };
}

function buildTracks(): AudioMetadata[] {
  return [
    makeTrack({
      path: "C:/a.mp3",
      filename: "a.mp3",
      title: "CanciÃ³n",
      genre: "Estilo A",
      comment: "11A - Energy 5 - Nota personal",
    }),
    makeTrack({
      path: "C:/b.mp3",
      filename: "b.mp3",
      title: "Canción",
      genre: "Estilo A",
    }),
    makeTrack({
      path: "C:/c.mp3",
      filename: "c.mp3",
      title: "Otra",
      genre: "Estilo G",
    }),
  ];
}

function resetStore() {
  useDiscrepancyAnalyzerStore.getState().reset();
}

describe("useDiscrepancyAnalyzerStore", () => {
  beforeEach(resetStore);

  it("congela un snapshot con todas las columnas, codificación y Mixed In Key", () => {
    const tracks = buildTracks();
    const snapshot = useDiscrepancyAnalyzerStore.getState().analyze(tracks);
    const state = useDiscrepancyAnalyzerStore.getState();

    expect(state.snapshot).toBe(snapshot);
    expect(snapshot.sourceTracks).toBe(tracks);
    expect(snapshot.analyzedAt).toBeGreaterThan(0);
    expect(Object.keys(snapshot.clustersByField).sort()).toEqual(
      TARGET_FIELDS.map((f) => f.key).sort()
    );
    expect(snapshot.clustersByField.genre).toHaveLength(1);
    expect(snapshot.encodingIssues.length).toBeGreaterThan(0);
    expect(snapshot.mikIssues).toHaveLength(1);
  });

  it("mantiene los resultados y los ignorados hasta un análisis nuevo", () => {
    const tracksA = buildTracks();
    const originalJson = JSON.stringify(tracksA);
    const snapshotA = useDiscrepancyAnalyzerStore.getState().analyze(tracksA);
    const clusterId = snapshotA.clustersByField.genre[0].id;
    const encodingId = snapshotA.encodingIssues[0].id;
    const mikId = snapshotA.mikIssues[0].id;

    const store = useDiscrepancyAnalyzerStore.getState();
    store.ignoreCluster(clusterId);
    store.ignoreEncodingIssue(encodingId);
    store.ignoreMikIssue(mikId);

    expect(useDiscrepancyAnalyzerStore.getState().ignoredClusterIds[clusterId]).toBe(true);
    expect(useDiscrepancyAnalyzerStore.getState().ignoredEncodingIds[encodingId]).toBe(true);
    expect(useDiscrepancyAnalyzerStore.getState().ignoredMikIds[mikId]).toBe(true);
    // Ignorar no modifica los metadatos originales
    expect(JSON.stringify(tracksA)).toBe(originalJson);

    // Cambian los metadatos en la biblioteca: el snapshot no se actualiza solo
    const tracksB = tracksA.map((track) =>
      track.path.endsWith("c.mp3")
        ? { ...track, genre: "Estilo A" }
        : track.path.endsWith("a.mp3")
          ? { ...track, title: "Canción", comment: "Nota personal" }
          : track
    );
    useDiscrepancyAnalyzerStore.getState().ensureInitialAnalysis(tracksB);

    expect(useDiscrepancyAnalyzerStore.getState().snapshot).toBe(snapshotA);
    expect(snapshotA.sourceTracks).toBe(tracksA);
    expect(useDiscrepancyAnalyzerStore.getState().ignoredClusterIds[clusterId]).toBe(true);

    // Un análisis nuevo reevalúa todos los grupos y limpia los ignorados
    const snapshotB = useDiscrepancyAnalyzerStore.getState().analyze(tracksB);
    const stateB = useDiscrepancyAnalyzerStore.getState();

    expect(stateB.snapshot).toBe(snapshotB);
    expect(snapshotB).not.toBe(snapshotA);
    expect(snapshotB.sourceTracks).toBe(tracksB);
    expect(snapshotB.clustersByField.genre).toEqual([]);
    expect(snapshotB.encodingIssues).toEqual([]);
    expect(snapshotB.mikIssues).toEqual([]);
    expect(stateB.ignoredClusterIds).toEqual({});
    expect(stateB.ignoredEncodingIds).toEqual({});
    expect(stateB.ignoredMikIds).toEqual({});
  });

  it("oculta los elementos resueltos en el ciclo, permite restaurarlos y los limpia en un análisis nuevo", () => {
    const tracks = buildTracks();
    const snapshot = useDiscrepancyAnalyzerStore.getState().analyze(tracks);
    const clusterId = snapshot.clustersByField.genre[0].id;
    const encodingId = snapshot.encodingIssues[0].id;
    const mikId = snapshot.mikIssues[0].id;
    const store = useDiscrepancyAnalyzerStore.getState();

    store.resolveCluster(clusterId);
    store.resolveEncodingIssues([encodingId]);
    store.resolveMikIssues([mikId]);
    expect(useDiscrepancyAnalyzerStore.getState().resolvedClusterIds[clusterId]).toBe(true);
    expect(useDiscrepancyAnalyzerStore.getState().resolvedEncodingIds[encodingId]).toBe(true);
    expect(useDiscrepancyAnalyzerStore.getState().resolvedMikIds[mikId]).toBe(true);
    // El snapshot no se altera: solo cambia la visibilidad del ciclo.
    expect(useDiscrepancyAnalyzerStore.getState().snapshot).toBe(snapshot);

    store.restoreResolvedCluster(clusterId);
    store.restoreResolvedMikIssues([mikId]);
    expect(useDiscrepancyAnalyzerStore.getState().resolvedClusterIds[clusterId]).toBeUndefined();
    expect(useDiscrepancyAnalyzerStore.getState().resolvedMikIds[mikId]).toBeUndefined();

    store.resolveCluster(clusterId);
    store.resolveMikIssues([mikId]);
    const nextSnapshot = useDiscrepancyAnalyzerStore.getState().analyze(tracks);
    expect(nextSnapshot).not.toBe(snapshot);
    expect(useDiscrepancyAnalyzerStore.getState().resolvedClusterIds).toEqual({});
    expect(useDiscrepancyAnalyzerStore.getState().resolvedEncodingIds).toEqual({});
    expect(useDiscrepancyAnalyzerStore.getState().resolvedMikIds).toEqual({});
  });

  it("solo ejecuta el análisis inicial cuando no hay snapshot y hay pistas", () => {
    const tracksA = buildTracks();
    const tracksB = buildTracks().slice(0, 1);
    const store = useDiscrepancyAnalyzerStore.getState();

    store.ensureInitialAnalysis([]);
    expect(useDiscrepancyAnalyzerStore.getState().snapshot).toBeNull();

    useDiscrepancyAnalyzerStore.getState().ensureInitialAnalysis(tracksA);
    const first = useDiscrepancyAnalyzerStore.getState().snapshot;
    expect(first).not.toBeNull();

    useDiscrepancyAnalyzerStore.getState().ensureInitialAnalysis(tracksB);
    expect(useDiscrepancyAnalyzerStore.getState().snapshot).toBe(first);
  });
});
