import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  X,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Undo2,
  Check,
  Search,
  Loader2,
  EyeOff,
  AlertOctagon,
  Wrench,
  RefreshCw,
  Maximize2,
  Zap,
} from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useDiscrepancyAnalyzerStore } from "../../stores/useDiscrepancyAnalyzerStore";
import { confirmAction } from "../../lib/confirm";
import { ExpandedTextModal } from "../inspector/ExpandedTextModal";
import {
  TargetField,
  TARGET_FIELDS,
  DiscrepancyCluster,
  UndoAction,
  EncodingIssue,
} from "./discrepancyService";
import { MikCommentIssue } from "./mikCommentCleaner";
import { BatchOperationReport, MetadataUpdate } from "../../types";
import { ipc, IPC_EVENTS } from "../../lib/ipc";
import { useTauriEvent } from "../../hooks/useTauriEvent";
import { SaveProgressBanner, type SaveProgressState } from "../../components/SaveProgressBanner";

interface DiscrepancyAnalyzerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ClusterSelectionState {
  choice: "variant" | "custom";
  variantValue: string;
  customValue: string;
  // Mapa de variantes marcadas individualmente para reemplazar: { [variantValue]: boolean }
  variantsToReplace: Record<string, boolean>;
}

const EMPTY_CLUSTERS: DiscrepancyCluster[] = [];
const EMPTY_ENCODING_ISSUES: EncodingIssue[] = [];
const EMPTY_MIK_ISSUES: MikCommentIssue[] = [];
const CARD_EXIT_MS = 300;
const CARD_SHAKE_MS = 650;

type CardKind = "cluster" | "encoding" | "mik";

function cardKey(kind: CardKind, id: string): string {
  return `${kind}:${id}`;
}

interface ErrorNotice {
  title: string;
  message: string;
  details?: string[];
}

/** Marca como fallidas las rutas del reporte; si el backend no dio detalle, todas. */
function failedPathSet(
  report: BatchOperationReport | undefined,
  allPaths: string[]
): Set<string> {
  const failed = new Set(report?.errors?.map((e) => e.path) || []);
  if (report && report.failed > 0 && failed.size === 0) {
    for (const path of allPaths) failed.add(path);
  }
  return failed;
}

function describeReportErrors(errors?: Array<{ path: string; error: string }>): string[] {
  return (errors || []).slice(0, 5).map((e) => {
    const filename = e.path.split(/[\\/]/).pop() || e.path;
    return `${filename}: ${e.error}`;
  });
}

function formatAnalysisTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export const DiscrepancyAnalyzerModal: React.FC<DiscrepancyAnalyzerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { tracks, updateTracksFromUpdates } = useLibraryStore();

  const snapshot = useDiscrepancyAnalyzerStore((s) => s.snapshot);
  const ignoredClusterIds = useDiscrepancyAnalyzerStore((s) => s.ignoredClusterIds);
  const ignoredEncodingIds = useDiscrepancyAnalyzerStore((s) => s.ignoredEncodingIds);
  const ignoredMikIds = useDiscrepancyAnalyzerStore((s) => s.ignoredMikIds);
  const resolvedClusterIds = useDiscrepancyAnalyzerStore((s) => s.resolvedClusterIds);
  const resolvedEncodingIds = useDiscrepancyAnalyzerStore((s) => s.resolvedEncodingIds);
  const resolvedMikIds = useDiscrepancyAnalyzerStore((s) => s.resolvedMikIds);
  const analyzeDiscrepancies = useDiscrepancyAnalyzerStore((s) => s.analyze);
  const ensureInitialAnalysis = useDiscrepancyAnalyzerStore((s) => s.ensureInitialAnalysis);
  const ignoreCluster = useDiscrepancyAnalyzerStore((s) => s.ignoreCluster);
  const ignoreEncodingIssue = useDiscrepancyAnalyzerStore((s) => s.ignoreEncodingIssue);
  const ignoreMikIssue = useDiscrepancyAnalyzerStore((s) => s.ignoreMikIssue);
  const resolveCluster = useDiscrepancyAnalyzerStore((s) => s.resolveCluster);
  const resolveEncodingIssues = useDiscrepancyAnalyzerStore((s) => s.resolveEncodingIssues);
  const resolveMikIssues = useDiscrepancyAnalyzerStore((s) => s.resolveMikIssues);
  const restoreResolvedCluster = useDiscrepancyAnalyzerStore((s) => s.restoreResolvedCluster);
  const restoreResolvedMikIssues = useDiscrepancyAnalyzerStore((s) => s.restoreResolvedMikIssues);

  const [selectedField, setSelectedField] = useState<TargetField>("album_artist");
  const [viewMode, setViewMode] = useState<"fields" | "encoding" | "mik_cleanup">("fields");
  const [encodingSearch, setEncodingSearch] = useState("");
  const [editingEncodingValues, setEditingEncodingValues] = useState<Record<string, string>>({});
  const [mikSearch, setMikSearch] = useState("");
  const [preserveEnergyOnClean, setPreserveEnergyOnClean] = useState<boolean>(true);
  const [saveProgress, setSaveProgress] = useState<SaveProgressState | null>(null);
  const [isScanningLyrics, setIsScanningLyrics] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useTauriEvent<{ current: number; total: number; path: string }>(
    IPC_EVENTS.saveMetadataProgress,
    (payload) => {
      if (!isOpen) return;
      setSaveProgress({
        current: payload.current,
        total: payload.total,
        path: payload.path,
      });
    }
  );
  const [expandedLyricTrack, setExpandedLyricTrack] = useState<{ path: string; title: string; lyrics: string } | null>(null);

  // Los resultados visibles provienen del último snapshot de análisis,
  // no de los metadatos en vivo de la biblioteca.
  const rawEncodingIssues = snapshot?.encodingIssues ?? EMPTY_ENCODING_ISSUES;
  const rawMikIssues = snapshot?.mikIssues ?? EMPTY_MIK_ISSUES;

  const pendingEncodingCount = useMemo(
    () =>
      rawEncodingIssues.filter(
        (issue) => !ignoredEncodingIds[issue.id] && !resolvedEncodingIds[issue.id]
      ).length,
    [rawEncodingIssues, ignoredEncodingIds, resolvedEncodingIds]
  );
  const pendingMikCount = useMemo(
    () =>
      rawMikIssues.filter(
        (issue) => !ignoredMikIds[issue.id] && !resolvedMikIds[issue.id]
      ).length,
    [rawMikIssues, ignoredMikIds, resolvedMikIds]
  );

  const filteredEncodingIssues = useMemo(() => {
    const q = encodingSearch.toLowerCase().trim();
    return rawEncodingIssues.filter((issue) => {
      if (ignoredEncodingIds[issue.id] || resolvedEncodingIds[issue.id]) return false;
      if (!q) return true;
      return (
        issue.trackTitle.toLowerCase().includes(q) ||
        issue.trackArtist.toLowerCase().includes(q) ||
        issue.corruptSnippet.toLowerCase().includes(q) ||
        issue.fieldLabel.toLowerCase().includes(q)
      );
    });
  }, [rawEncodingIssues, ignoredEncodingIds, resolvedEncodingIds, encodingSearch]);

  const unfetchedLyricsCount = useMemo(() => {
    return tracks.filter((t) => t.has_lyrics && !t.lyrics).length;
  }, [tracks]);

  const filteredMikIssues = useMemo(() => {
    const q = mikSearch.toLowerCase().trim();
    return rawMikIssues.filter((issue) => {
      if (ignoredMikIds[issue.id] || resolvedMikIds[issue.id]) return false;
      if (!q) return true;
      return (
        issue.trackTitle.toLowerCase().includes(q) ||
        issue.trackArtist.toLowerCase().includes(q) ||
        issue.originalComment.toLowerCase().includes(q)
      );
    });
  }, [rawMikIssues, ignoredMikIds, resolvedMikIds, mikSearch]);

  const buildMikCleanupUpdate = (issue: MikCommentIssue): MetadataUpdate => {
    const update: MetadataUpdate = {
      path: issue.trackPath,
      comment: issue.cleanedComment,
    };
    if (preserveEnergyOnClean && issue.extractedEnergy >= 1 && issue.extractedEnergy <= 10) {
      update.energy_level = issue.extractedEnergy;
    }
    if (issue.needsKeyTagSync && issue.extractedKey) {
      update.initial_key = issue.extractedKey;
    }
    return update;
  };

  const applyMikCleanupBatch = async (issuesToClean: MikCommentIssue[], singleId?: string) => {
    if (issuesToClean.length === 0) return;
    clearError();
    setIsApplying(true);
    if (singleId) setApplyingClusterId(singleId);

    try {
      const updates = issuesToClean.map(buildMikCleanupUpdate);
      setSaveProgress({ current: 0, total: updates.length });
      const report = await ipc.tags.saveTracksMetadata(updates);

      const failed = failedPathSet(report, updates.map((u) => u.path));
      const successfulIssues = issuesToClean.filter((iss) => !failed.has(iss.trackPath));
      const failedIssues = issuesToClean.filter((iss) => failed.has(iss.trackPath));
      const successfulUpdates = updates.filter((u) => !failed.has(u.path));

      if (successfulUpdates.length > 0) {
        updateTracksFromUpdates(successfulUpdates);
        const undoEntry: UndoAction = {
          id: `undo_mik_${Date.now()}`,
          field: "mik_cleanup",
          fieldLabel: "Limpieza Mixed In Key",
          timestamp: new Date(),
          previousValues: successfulIssues.map((iss) => ({
            path: iss.trackPath,
            previousValue: iss.originalComment,
            previousEnergy: iss.currentEnergy ?? 0,
            previousKey: iss.currentKey,
          })),
          newValue: "Comentarios limpios",
          affectedCount: successfulIssues.length,
          resolvedRefs: successfulIssues.map((iss) => ({ kind: "mik" as const, id: iss.id })),
        };
        setUndoStack((prev) => [undoEntry, ...prev]);
        showSuccess(
          `Se limpiaron ${successfulUpdates.length} comentario(s) de Mixed In Key conservando tus notas y asegurando su energía.`
        );
        animateExit(
          successfulIssues.map((iss) => cardKey("mik", iss.id)),
          () => resolveMikIssues(successfulIssues.map((iss) => iss.id))
        );
      }

      if (failedIssues.length > 0) {
        triggerShake(failedIssues.map((iss) => cardKey("mik", iss.id)));
        const allFailed = successfulIssues.length === 0;
        showError(
          allFailed ? "No se pudo limpiar Mixed In Key" : "Limpieza parcial de Mixed In Key",
          allFailed
            ? `No se pudieron actualizar ${failedIssues.length} de ${issuesToClean.length} pista(s).`
            : `Se actualizaron ${successfulIssues.length} pista(s), pero ${failedIssues.length} no se pudieron actualizar.`,
          describeReportErrors(report?.errors)
        );
      }
    } catch (err) {
      console.error("Error al limpiar comentarios Mixed In Key:", err);
      triggerShake(issuesToClean.map((iss) => cardKey("mik", iss.id)));
      showError("Error al limpiar comentarios", String(err));
    } finally {
      setIsApplying(false);
      setApplyingClusterId(null);
      setSaveProgress(null);
    }
  };

  // Manejador para aplicar corrección individual de codificación
  const handleApplyEncodingFix = async (issue: EncodingIssue) => {
    const finalValue = editingEncodingValues[issue.id] ?? issue.suggestedFix;
    const key = cardKey("encoding", issue.id);
    clearError();
    if (!finalValue) {
      triggerShake([key]);
      showError("Corrección vacía", "No hay un valor válido que guardar para esta corrección.");
      return;
    }

    setIsApplying(true);
    setApplyingClusterId(issue.id);
    try {
      const update: MetadataUpdate = {
        path: issue.trackPath,
        [issue.field]: finalValue,
      };

      const report = await ipc.tags.saveTracksMetadata([update]);
      const failed = failedPathSet(report, [issue.trackPath]);
      if (failed.has(issue.trackPath)) {
        triggerShake([key]);
        showError(
          "No se pudo aplicar la corrección",
          `No se pudo actualizar "${issue.trackTitle}" (${issue.fieldLabel}) en disco.`,
          describeReportErrors(report?.errors)
        );
        return;
      }

      updateTracksFromUpdates([update]);

      // Si es la pista en reproducción actual o en cola, sincronizarla también
      usePlayerStore.getState().syncTrackMetadata(update);

      showSuccess(
        `Corrección aplicada con éxito en "${issue.trackTitle}" (${issue.fieldLabel}).`,
        3500
      );
      animateExit([key], () => {
        setEditingEncodingValues((prev) => {
          if (!(issue.id in prev)) return prev;
          const next = { ...prev };
          delete next[issue.id];
          return next;
        });
        resolveEncodingIssues([issue.id]);
      });
    } catch (err) {
      console.error("Error guardando corrección de codificación:", err);
      triggerShake([key]);
      showError("Error al guardar la corrección", String(err));
    } finally {
      setIsApplying(false);
      setApplyingClusterId(null);
      setSaveProgress(null);
    }
  };

  // Manejador para auto-reparar todas las sugerencias limpias
  const handleApplyAllEncodingFixes = async () => {
    const repairable = filteredEncodingIssues.filter(
      (iss) => iss.suggestedFix !== iss.originalValue && !iss.suggestedFix.includes("\uFFFD")
    );

    clearError();
    if (repairable.length === 0) {
      showError(
        "Sin sugerencias seguras",
        "No hay sugerencias automáticas seguras pendientes en los elementos filtrados."
      );
      return;
    }

    if (
      !(await confirmAction(
        `¿Deseas aplicar la corrección automática a ${repairable.length} elemento(s) con caracteres corruptos?`
      ))
    ) {
      return;
    }

    setIsApplying(true);
    try {
      const updates: MetadataUpdate[] = repairable.map((iss) => ({
        path: iss.trackPath,
        [iss.field]: editingEncodingValues[iss.id] ?? iss.suggestedFix,
      }));
      setSaveProgress({ current: 0, total: updates.length });

      const report = await ipc.tags.saveTracksMetadata(updates);
      const failed = failedPathSet(report, updates.map((u) => u.path));
      const successfulIssues = repairable.filter((iss) => !failed.has(iss.trackPath));
      const failedIssues = repairable.filter((iss) => failed.has(iss.trackPath));
      const successfulUpdates = updates.filter((u) => !failed.has(u.path));

      if (successfulUpdates.length > 0) {
        updateTracksFromUpdates(successfulUpdates);
        showSuccess(
          `Se repararon ${successfulIssues.length} elemento(s) automáticamente con éxito.`,
          3500
        );
        animateExit(
          successfulIssues.map((iss) => cardKey("encoding", iss.id)),
          () => {
            resolveEncodingIssues(successfulIssues.map((iss) => iss.id));
            setEditingEncodingValues((prev) => {
              const next = { ...prev };
              for (const iss of successfulIssues) delete next[iss.id];
              return next;
            });
          }
        );
      }

      if (failedIssues.length > 0) {
        triggerShake(failedIssues.map((iss) => cardKey("encoding", iss.id)));
        const allFailed = successfulIssues.length === 0;
        showError(
          allFailed
            ? "No se pudieron aplicar las correcciones"
            : "Reparación parcial de codificación",
          allFailed
            ? `No se pudieron actualizar ${failedIssues.length} de ${updates.length} pista(s).`
            : `Se repararon ${successfulIssues.length} elemento(s), pero ${failedIssues.length} no se pudieron actualizar.`,
          describeReportErrors(report?.errors)
        );
      }
    } catch (err) {
      console.error("Error aplicando reparaciones masivas de codificación:", err);
      triggerShake(repairable.map((iss) => cardKey("encoding", iss.id)));
      showError("Error al aplicar las correcciones", String(err));
    } finally {
      setIsApplying(false);
      setSaveProgress(null);
    }
  };

  // Escanear letras no cargadas en memoria de forma progresiva
  const handleScanAllLyrics = async () => {
    const tracksToFetch = tracks.filter((t) => t.has_lyrics && !t.lyrics);
    if (tracksToFetch.length === 0) return;

    setIsScanningLyrics(true);
    try {
      const chunkSize = 50;
      const updates: MetadataUpdate[] = [];

      for (let i = 0; i < tracksToFetch.length; i += chunkSize) {
        const chunk = tracksToFetch.slice(i, i + chunkSize);
        const paths = chunk.map((t) => t.path);
        const metas = await ipc.tags.readTracksMetadata(paths);
        if (metas) {
          for (const meta of metas) {
            if (meta.lyrics) {
              updates.push({
                path: meta.path,
                lyrics: meta.lyrics,
              });
            }
          }
        }
      }

      if (updates.length > 0) {
        updateTracksFromUpdates(updates);
        showSuccess(`Se escanearon las letras de ${updates.length} pista(s) con éxito.`, 3000);
      }
    } catch (err) {
      console.error("Error escaneando letras:", err);
      showError("Error al leer letras", "Ocurrió un error al leer las letras desde el disco.");
    } finally {
      setIsScanningLyrics(false);
    }
  };

  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [applyingClusterId, setApplyingClusterId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<ErrorNotice | null>(null);
  const [exitingKeys, setExitingKeys] = useState<Record<string, true>>({});
  const [shakingKeys, setShakingKeys] = useState<Record<string, true>>({});

  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitJobsRef = useRef<Array<{ timer: ReturnType<typeof setTimeout>; finish: () => void }>>([]);
  const shakeTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const showSuccess = (message: string, duration = 5000) => {
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    setSuccessMessage(message);
    successTimerRef.current = setTimeout(() => {
      setSuccessMessage(null);
      successTimerRef.current = null;
    }, duration);
  };

  const showError = (title: string, message: string, details?: string[]) => {
    setErrorNotice({ title, message, details });
  };

  const clearError = () => setErrorNotice(null);

  const triggerShake = (keys: string[]) => {
    const unique = Array.from(new Set(keys));
    if (unique.length === 0) return;
    setShakingKeys((prev) => {
      const next = { ...prev };
      for (const key of unique) next[key] = true;
      return next;
    });
    for (const key of unique) {
      const existing = shakeTimersRef.current.get(key);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        shakeTimersRef.current.delete(key);
        setShakingKeys((prev) => {
          if (!prev[key]) return prev;
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }, CARD_SHAKE_MS);
      shakeTimersRef.current.set(key, timer);
    }
  };

  const runExitAnimation = (keys: string[], onFinished: () => void) => {
    if (keys.length === 0) {
      onFinished();
      return;
    }
    setExitingKeys((prev) => {
      const next = { ...prev };
      for (const key of keys) next[key] = true;
      return next;
    });
    const finish = () => {
      setExitingKeys((prev) => {
        const next = { ...prev };
        for (const key of keys) delete next[key];
        return next;
      });
      onFinished();
    };
    const timer = setTimeout(() => {
      exitJobsRef.current = exitJobsRef.current.filter((job) => job.timer !== timer);
      finish();
    }, CARD_EXIT_MS);
    exitJobsRef.current.push({ timer, finish });
  };

  /** Anima la salida y resuelve el elemento solo si el snapshot no cambió durante la animación. */
  const animateExit = (keys: string[], resolveFn: () => void) => {
    const snapshotStamp = snapshot?.analyzedAt;
    const unique = Array.from(new Set(keys));
    if (unique.length === 0) {
      resolveFn();
      return;
    }
    runExitAnimation(unique, () => {
      if (useDiscrepancyAnalyzerStore.getState().snapshot?.analyzedAt === snapshotStamp) {
        resolveFn();
      }
    });
  };

  useEffect(() => {
    if (!isOpen) {
      setErrorNotice(null);
      setSuccessMessage(null);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      shakeTimersRef.current.forEach((timer) => clearTimeout(timer));
      shakeTimersRef.current.clear();
      const pending = exitJobsRef.current;
      exitJobsRef.current = [];
      for (const job of pending) {
        clearTimeout(job.timer);
        job.finish();
      }
    };
  }, []);

  // Selecciones por cluster (clave = id estable del clúster)
  const [clusterSelections, setClusterSelections] = useState<Record<string, ClusterSelectionState>>({});

  // Pila de deshacer (Undo Stack)
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [isUndoing, setIsUndoing] = useState<boolean>(false);

  // El análisis se ejecuta al abrir el modal por primera vez (si no hay uno
  // previo) o al pulsar el botón «Analizar discrepancias». Cambiar de columna
  // o cerrar/reabrir nunca recalcula ni pierde los resultados.
  useEffect(() => {
    if (!isOpen) return;
    ensureInitialAnalysis(tracks);
  }, [isOpen, tracks, ensureInitialAnalysis]);

  const clusters: DiscrepancyCluster[] = snapshot
    ? snapshot.clustersByField[selectedField] ?? EMPTY_CLUSTERS
    : EMPTY_CLUSTERS;

  // Clusters visibles (excluyendo los ignorados y los ya aplicados en este ciclo)
  const visibleClusters = useMemo(() => {
    return clusters.filter(
      (c) => !ignoredClusterIds[c.id] && !resolvedClusterIds[c.id]
    );
  }, [clusters, ignoredClusterIds, resolvedClusterIds]);

  const ignoredInField = useMemo(
    () => clusters.filter((c) => ignoredClusterIds[c.id] && !resolvedClusterIds[c.id]).length,
    [clusters, ignoredClusterIds, resolvedClusterIds]
  );
  const resolvedInField = useMemo(
    () => clusters.filter((c) => resolvedClusterIds[c.id]).length,
    [clusters, resolvedClusterIds]
  );

  // Hay cambios en los metadatos desde que se congeló el último análisis
  const hasPendingChanges = snapshot !== null && snapshot.sourceTracks !== tracks;

  // Un nuevo snapshot inicia un ciclo limpio de selecciones para todos los campos
  useEffect(() => {
    if (!snapshot) {
      setClusterSelections({});
      return;
    }

    const nextSelections: Record<string, ClusterSelectionState> = {};
    for (const field of TARGET_FIELDS) {
      for (const cluster of snapshot.clustersByField[field.key] ?? []) {
        const canonical = cluster.suggestedCanonical;
        const initialToReplace: Record<string, boolean> = {};
        for (const v of cluster.variants) {
          if (v.value !== canonical) {
            initialToReplace[v.value] = true;
          }
        }
        nextSelections[cluster.id] = {
          choice: "variant",
          variantValue: canonical,
          customValue: canonical,
          variantsToReplace: initialToReplace,
        };
      }
    }
    setClusterSelections(nextSelections);
  }, [snapshot]);

  // Cerrar modal con tecla Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const activeFieldDef = TARGET_FIELDS.find((f) => f.key === selectedField)!;

  // Manejador para elegir una variante como versión canónica de destino
  const handleSelectCanonicalVariant = (clusterId: string, variantValue: string) => {
    setClusterSelections((prev) => {
      const current = prev[clusterId] || {
        choice: "variant",
        variantValue,
        customValue: variantValue,
        variantsToReplace: {},
      };

      const nextToReplace = { ...current.variantsToReplace };
      delete nextToReplace[variantValue];

      const cluster = clusters.find((c) => c.id === clusterId);
      if (cluster) {
        for (const v of cluster.variants) {
          if (v.value !== variantValue && nextToReplace[v.value] === undefined) {
            nextToReplace[v.value] = true;
          }
        }
      }

      return {
        ...prev,
        [clusterId]: {
          ...current,
          choice: "variant",
          variantValue,
          customValue: variantValue,
          variantsToReplace: nextToReplace,
        },
      };
    });
  };

  // Manejador para elegir versión canónica personalizada
  const handleSelectCustomCanonical = (clusterId: string) => {
    setClusterSelections((prev) => {
      const current = prev[clusterId];
      if (!current) return prev;
      const cluster = clusters.find((c) => c.id === clusterId);
      const nextToReplace = { ...current.variantsToReplace };
      if (cluster) {
        for (const v of cluster.variants) {
          if (nextToReplace[v.value] === undefined) {
            nextToReplace[v.value] = true;
          }
        }
      }
      return {
        ...prev,
        [clusterId]: {
          ...current,
          choice: "custom",
          variantsToReplace: nextToReplace,
        },
      };
    });
  };

  // Manejador de cambio de texto personalizado
  const handleCustomValueChange = (clusterId: string, val: string) => {
    setClusterSelections((prev) => ({
      ...prev,
      [clusterId]: {
        ...prev[clusterId],
        choice: "custom",
        customValue: val,
      },
    }));
  };

  // Alternar checkbox de una variante específica para reemplazar
  const handleToggleVariant = (clusterId: string, variantValue: string) => {
    setClusterSelections((prev) => {
      const current = prev[clusterId];
      if (!current) return prev;
      const currentVal = current.variantsToReplace[variantValue] ?? true;
      return {
        ...prev,
        [clusterId]: {
          ...current,
          variantsToReplace: {
            ...current.variantsToReplace,
            [variantValue]: !currentVal,
          },
        },
      };
    });
  };

  // Marcar o desmarcar todas las variantes reemplazables
  const handleToggleAllVariants = (clusterId: string, checkAll: boolean) => {
    setClusterSelections((prev) => {
      const current = prev[clusterId];
      if (!current) return prev;
      const cluster = clusters.find((c) => c.id === clusterId);
      if (!cluster) return prev;

      const chosen = current.choice === "custom" ? current.customValue.trim() : current.variantValue;
      const nextToReplace: Record<string, boolean> = {};

      for (const v of cluster.variants) {
        if (v.value !== chosen) {
          nextToReplace[v.value] = checkAll;
        }
      }

      return {
        ...prev,
        [clusterId]: {
          ...current,
          variantsToReplace: nextToReplace,
        },
      };
    });
  };

  // Ignorar grupo completo durante el ciclo de análisis actual (con animación de salida)
  const handleIgnoreCluster = (clusterId: string) => {
    animateExit([cardKey("cluster", clusterId)], () => ignoreCluster(clusterId));
  };

  const handleIgnoreEncodingAnimated = (issueId: string) => {
    animateExit([cardKey("encoding", issueId)], () => ignoreEncodingIssue(issueId));
  };

  const handleIgnoreMikAnimated = (issueId: string) => {
    animateExit([cardKey("mik", issueId)], () => ignoreMikIssue(issueId));
  };

  // Ejecutar un análisis nuevo con los metadatos actuales de la biblioteca
  const handleAnalyzeDiscrepancies = () => {
    if (isAnalyzing || isApplying) return;
    clearError();
    setIsAnalyzing(true);
    window.setTimeout(() => {
      try {
        const latestTracks = useLibraryStore.getState().tracks;
        const result = analyzeDiscrepancies(latestTracks);
        const groups = Object.values(result.clustersByField).reduce(
          (sum, list) => sum + list.length,
          0
        );
        showSuccess(
          `Análisis actualizado: ${groups} grupo(s) de discrepancias, ${result.encodingIssues.length} carácter(es) corrupto(s) y ${result.mikIssues.length} comentario(s) Mixed In Key.`,
          5000
        );
      } catch (err) {
        console.error("Error al analizar discrepancias:", err);
        showError("No se pudo analizar", "No se pudo completar el análisis de discrepancias.");
      } finally {
        setIsAnalyzing(false);
      }
    }, 30);
  };

  // Manejador para aplicar la corrección de forma selectiva
  const handleApplyCorrection = async (cluster: DiscrepancyCluster) => {
    const selection = clusterSelections[cluster.id];
    const key = cardKey("cluster", cluster.id);
    clearError();
    if (!selection) {
      triggerShake([key]);
      showError(
        "Selección incompleta",
        "No hay una selección válida para este grupo. Vuelve a elegir la versión canónica."
      );
      return;
    }

    const chosenValue =
      selection.choice === "custom"
        ? selection.customValue.trim()
        : selection.variantValue;

    if (!chosenValue) {
      triggerShake([key]);
      showError(
        "Valor no válido",
        "Por favor introduce o selecciona un valor válido para la corrección."
      );
      return;
    }

    // Filtrar pistas que necesitan actualización:
    // SOLO las variantes marcadas expresamente por el usuario
    const tracksToUpdate: Array<{ path: string; previousValue: string }> = [];

    for (const variant of cluster.variants) {
      if (variant.value === chosenValue) continue;

      const isChecked = selection.variantsToReplace?.[variant.value] ?? true;
      if (!isChecked) continue; // Desmarcado por el usuario (ej. banda homófona distinta), NO se modifica

      for (const path of variant.trackPaths) {
        tracksToUpdate.push({
          path,
          previousValue: variant.value,
        });
      }
    }

    if (tracksToUpdate.length === 0) {
      triggerShake([key]);
      showError(
        "Sin variantes seleccionadas",
        "No has seleccionado ninguna variante para reemplazar. Marca al menos una casilla."
      );
      return;
    }

    setIsApplying(true);
    setApplyingClusterId(cluster.id);

    try {
      const updates: MetadataUpdate[] = tracksToUpdate.map((t) => ({
        path: t.path,
        [cluster.field]: chosenValue,
      }));
      setSaveProgress({ current: 0, total: updates.length });

      const report = await ipc.tags.saveTracksMetadata(updates);
      const failed = failedPathSet(report, updates.map((u) => u.path));
      const successfulUpdates = updates.filter((u) => !failed.has(u.path));
      const successfulPrev = tracksToUpdate.filter((t) => !failed.has(t.path));
      const failedCount = updates.length - successfulUpdates.length;

      if (successfulUpdates.length > 0) {
        updateTracksFromUpdates(successfulUpdates);

        // Guardar en la pila de deshacer únicamente las pistas modificadas con éxito
        const action: UndoAction = {
          id: `undo-${Date.now()}`,
          field: cluster.field,
          fieldLabel: cluster.fieldLabel,
          timestamp: new Date(),
          previousValues: successfulPrev,
          newValue: chosenValue,
          affectedCount: successfulPrev.length,
          // Solo se oculta el grupo cuando se aplicó completo; si fue parcial
          // seguirá visible para reintentar y no debe reaparecer con Deshacer.
          resolvedRefs:
            failedCount === 0
              ? [{ kind: "cluster", id: cluster.id }]
              : undefined,
        };
        setUndoStack((prev) => [action, ...prev]);
      }

      if (failedCount === 0) {
        showSuccess(
          `Se unificaron ${successfulUpdates.length} pista(s) seleccionadas de "${cluster.fieldLabel}" a "${chosenValue}".`,
          5000
        );
        animateExit([key], () => resolveCluster(cluster.id));
      } else {
        triggerShake([key]);
        const allFailed = successfulUpdates.length === 0;
        showError(
          allFailed ? "No se pudo aplicar la unificación" : "Unificación parcial",
          allFailed
            ? `No se pudieron actualizar ${failedCount} de ${updates.length} pista(s) seleccionadas. El grupo permanece para reintentar.`
            : `Se actualizaron ${successfulUpdates.length} de ${updates.length} pista(s); ${failedCount} no se pudieron actualizar. El grupo permanece para reintentar.`,
          describeReportErrors(report?.errors)
        );
      }
    } catch (err) {
      console.error("Error al aplicar corrección de discrepancia:", err);
      triggerShake([key]);
      showError("Error al guardar la corrección", String(err));
    } finally {
      setIsApplying(false);
      setApplyingClusterId(null);
      setSaveProgress(null);
    }
  };

  // Manejador para Deshacer (Undo)
  const handleUndo = async () => {
    if (undoStack.length === 0) return;

    const [lastAction, ...restStack] = undoStack;
    setIsUndoing(true);
    clearError();

    try {
      const updates: MetadataUpdate[] = lastAction.previousValues.map((item) =>
        lastAction.field === "mik_cleanup"
          ? {
              path: item.path,
              comment: item.previousValue,
              energy_level: item.previousEnergy ?? 0,
              ...(item.previousKey !== undefined ? { initial_key: item.previousKey } : {}),
            }
          : {
              path: item.path,
              [lastAction.field]: item.previousValue,
            }
      );

      setSaveProgress({ current: 0, total: updates.length });
      const report = await ipc.tags.saveTracksMetadata(updates);
      const failed = failedPathSet(report, updates.map((u) => u.path));
      const successfulUpdates = updates.filter((u) => !failed.has(u.path));
      const failedCount = updates.length - successfulUpdates.length;

      if (successfulUpdates.length > 0) {
        updateTracksFromUpdates(successfulUpdates);
        setUndoStack(restStack);

        // Los grupos/avisos ocultados al aplicar vuelven a mostrarse al deshacer.
        const refs = lastAction.resolvedRefs || [];
        for (const ref of refs) {
          if (ref.kind === "cluster") restoreResolvedCluster(ref.id);
        }
        const mikIds = refs.filter((ref) => ref.kind === "mik").map((ref) => ref.id);
        if (mikIds.length > 0) restoreResolvedMikIssues(mikIds);

        showSuccess(
          `Corrección deshecha con éxito: se restauraron ${successfulUpdates.length} pista(s) de "${lastAction.fieldLabel}".`,
          5000
        );
      }

      if (failedCount > 0) {
        showError(
          successfulUpdates.length === 0 ? "No se pudo deshacer el cambio" : "Deshacer parcial",
          successfulUpdates.length === 0
            ? `No se pudieron revertir ${failedCount} pista(s).`
            : `Se revirtieron ${successfulUpdates.length} pista(s), pero ${failedCount} no se pudieron restaurar.`,
          describeReportErrors(report?.errors)
        );
      }
    } catch (err) {
      console.error("Error al deshacer corrección:", err);
      showError("Error al deshacer", String(err));
    } finally {
      setIsUndoing(false);
      setSaveProgress(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm p-4 animate-fade-in select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-[#070a0e] rounded-xl border border-slate-200 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden text-xs text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= HEADER ================= */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-[#0B0F12] border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-sm dark:shadow-[0_0_12px_rgba(52,211,153,0.3)]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                Analizador de Discrepancias y Corrector Ortográfico
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Detecta y unifica inconsistencias en la escritura: dobles espacios, tildes y erratas tipográficas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {snapshot && (
              <div className="mr-1 flex flex-col items-end leading-tight">
                <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Último análisis
                </span>
                <span className="font-mono text-[10.5px] text-slate-700 dark:text-slate-300">
                  {formatAnalysisTime(snapshot.analyzedAt)}
                </span>
                <span
                  className={`text-[9px] font-semibold ${
                    hasPendingChanges
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  {hasPendingChanges ? "● metadatos cambiados" : "● al día"}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleAnalyzeDiscrepancies}
              disabled={isAnalyzing || isApplying}
              aria-label="Analizar discrepancias"
              title="Ejecuta un análisis nuevo con los metadatos actuales y vuelve a evaluar todos los grupos, incluidos los ignorados"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold text-xs transition active:translate-y-[1px] border border-emerald-600/40 dark:border-emerald-400/30 bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-sm dark:shadow-[0_2px_10px_rgba(16,185,129,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzing ? "animate-spin" : ""}`} />
              <span>{isAnalyzing ? "Analizando..." : "Analizar discrepancias"}</span>
            </button>

            {/* Botón de Deshacer */}
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0 || isUndoing}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs transition border active:translate-y-[1px] ${
                undoStack.length > 0 && !isUndoing
                  ? "bg-amber-100 hover:bg-amber-200 border-amber-400 text-amber-900 shadow-sm dark:bg-amber-950/80 dark:hover:bg-amber-900 dark:border-amber-500/40 dark:text-amber-200 dark:shadow-[0_0_10px_rgba(245,158,11,0.2)]"
                  : "bg-slate-100 dark:bg-white/[0.03] border-slate-200 dark:border-white/[0.06] text-slate-400 dark:text-slate-500 cursor-not-allowed"
              }`}
              title={
                undoStack.length > 0
                  ? `Deshacer último cambio: ${undoStack[0].fieldLabel} (${undoStack[0].affectedCount} pistas)`
                  : "No hay acciones para deshacer"
              }
            >
              <Undo2 className={`w-3.5 h-3.5 ${isUndoing ? "animate-spin" : ""}`} />
              <span>
                {isUndoing
                  ? "Deshaciendo..."
                  : undoStack.length > 0
                  ? `Deshacer (${undoStack.length})`
                  : "Deshacer"}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.08] transition"
              title="Cerrar (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ================= BARRA DE SELECCIÓN DE COLUMNA ================= */}
        <div className="px-5 py-2.5 bg-slate-100/70 dark:bg-[#090d12] border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 py-0.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Search className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Columna:
            </span>
            {TARGET_FIELDS.map((field) => {
              const isSelected = viewMode === "fields" && selectedField === field.key;
              return (
                <button
                  key={field.key}
                  type="button"
                  onClick={() => {
                    setSelectedField(field.key);
                    setViewMode("fields");
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition active:translate-y-[1px] flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-emerald-500 text-slate-950 font-bold shadow-[0_2px_8px_rgba(16,185,129,0.3)]"
                      : "bg-white dark:bg-[#070a0e] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <span>{field.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setViewMode("encoding")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition active:translate-y-[1px] flex items-center gap-1.5 flex-shrink-0 ${
                viewMode === "encoding"
                  ? "bg-rose-600 text-rose-50 font-bold shadow-[0_2px_8px_rgba(244,63,94,0.3)]"
                  : "bg-white dark:bg-[#070a0e] text-rose-700 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-300 border border-rose-500/30 hover:bg-rose-500/10"
              }`}
              title="Detecta caracteres de reemplazo unicode () y secuencias mojibake en títulos, artistas y letras"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>Caracteres Corruptos ()</span>
              {pendingEncodingCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full font-mono text-[10px] font-bold border ${
                    viewMode === "encoding"
                      ? "bg-white/20 text-rose-50 border-white/30"
                      : "bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300 border-rose-500/30"
                  }`}
                >
                  {pendingEncodingCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setViewMode("mik_cleanup")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition active:translate-y-[1px] flex items-center gap-1.5 flex-shrink-0 ${
                viewMode === "mik_cleanup"
                  ? "bg-amber-500 text-slate-950 font-bold shadow-[0_2px_8px_rgba(245,158,11,0.3)]"
                  : "bg-white dark:bg-[#070a0e] text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 border border-amber-500/30 hover:bg-amber-500/10"
              }`}
              title="Limpia el prefijo de Mixed In Key (ej. 11A - Energy 5 - ) de los comentarios y asegura la energía en EnergyLevel"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Limpiar Mixed In Key</span>
              {pendingMikCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full font-mono text-[10px] font-bold border ${
                    viewMode === "mik_cleanup"
                      ? "bg-slate-950/20 text-slate-950 border-slate-950/30"
                      : "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 border-amber-500/30"
                  }`}
                >
                  {pendingMikCount}
                </span>
              )}
            </button>
          </div>

          <div className="text-[11px] font-mono flex flex-wrap items-center gap-2">
            {viewMode === "mik_cleanup" ? (
              filteredMikIssues.length === 0 ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  0 comentarios con marca MIK
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 font-semibold text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200">
                  {filteredMikIssues.length} pista(s) con marca MIK
                </span>
              )
            ) : viewMode === "encoding" ? (
              filteredEncodingIssues.length === 0 ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  0 caracteres corruptos detectados
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2 py-0.5 font-semibold text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-200">
                  {filteredEncodingIssues.length} error(es) en{" "}
                  {new Set(filteredEncodingIssues.map((i) => i.trackPath)).size} pista(s)
                </span>
              )
            ) : visibleClusters.length === 0 ? (
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                0 discrepancias pendientes
              </span>
            ) : (
              <>
                <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 font-bold tabular-nums text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200">
                  {visibleClusters.length} grupo{visibleClusters.length === 1 ? "" : "s"} con variantes
                </span>
                <span className="inline-flex items-center rounded-full border border-slate-300 bg-white px-2 py-0.5 font-semibold tabular-nums text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                  {visibleClusters.reduce((sum, c) => sum + c.totalAffectedTracks, 0)} pistas
                </span>
              </>
            )}
            {viewMode === "fields" && ignoredInField > 0 && (
              <span className="text-slate-500 dark:text-slate-400">
                ({ignoredInField} ignorado{ignoredInField > 1 ? "s" : ""})
              </span>
            )}
            {viewMode === "fields" && resolvedInField > 0 && (
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                ({resolvedInField} resuelto{resolvedInField > 1 ? "s" : ""})
              </span>
            )}
          </div>
        </div>

        {/* Barra de progreso en vivo (siempre visible durante operaciones en lote) */}
        <SaveProgressBanner
          progress={saveProgress}
          label={
            isUndoing
              ? "Revirtiendo cambios en disco"
              : viewMode === "mik_cleanup"
              ? "Limpiando comentarios Mixed In Key"
              : viewMode === "encoding"
              ? "Reparando codificación de metadatos"
              : "Unificando discrepancias en disco"
          }
          accent={viewMode === "mik_cleanup" ? "amber" : "emerald"}
        />

        {/* Notificación de éxito temporal */}
        {successMessage && (
          <div
            role="status"
            className="px-5 py-2 bg-emerald-50 border-b border-emerald-300 text-emerald-800 dark:bg-emerald-950/80 dark:border-emerald-500/40 dark:text-emerald-300 flex items-center gap-2 font-mono text-xs animate-banner-in"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Notificación de error de aplicación (persiste hasta cerrarla o aplicar otra cosa) */}
        {errorNotice && (
          <div
            role="alert"
            className="px-5 py-2.5 bg-rose-50 border-b border-rose-300 text-rose-800 dark:bg-rose-950/70 dark:border-rose-500/40 dark:text-rose-200 flex items-start gap-2.5 font-mono text-xs animate-banner-in"
          >
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{errorNotice.title}</p>
              <p className="mt-0.5">{errorNotice.message}</p>
              {errorNotice.details && errorNotice.details.length > 0 && (
                <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[11px]">
                  {errorNotice.details.map((detail, idx) => (
                    <li key={idx} className="break-words">{detail}</li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={() => setErrorNotice(null)}
              className="p-1 rounded text-rose-600 dark:text-rose-300 hover:bg-rose-500/15 transition flex-shrink-0"
              title="Cerrar aviso de error"
              aria-label="Cerrar aviso de error"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ================= CONTENIDO PRINCIPAL: LISTA DE CLUSTERS ================= */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-100/40 dark:bg-transparent">
          {hasPendingChanges && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Los metadatos cambiaron desde el último análisis. Los resultados mostrados son los del
                último análisis; pulsa <strong>Analizar discrepancias</strong> para actualizarlos.
              </span>
            </div>
          )}
          {snapshot === null ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              {tracks.length === 0 ? (
                <>
                  <div className="w-14 h-14 rounded-full bg-slate-100 border border-slate-300 dark:bg-white/[0.04] dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400">
                    <Search className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      No hay pistas cargadas
                    </h3>
                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 max-w-md">
                      Carga una carpeta de música y pulsa <strong>Analizar discrepancias</strong> para
                      obtener el primer análisis.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <Loader2 className="w-7 h-7 animate-spin text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      Preparando el análisis inicial...
                    </h3>
                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 max-w-md">
                      Se están evaluando las columnas y los metadatos de la biblioteca.
                    </p>
                  </div>
                </>
              )}
            </div>
          ) : viewMode === "mik_cleanup" ? (
            <div className="space-y-4">
              {/* Barra de Búsqueda y Acciones de Limpieza Mixed In Key */}
              <div className="bg-white dark:bg-[#0B0F12] p-3.5 rounded-xl border border-amber-500/25 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={mikSearch}
                      onChange={(e) => setMikSearch(e.target.value)}
                      placeholder="Buscar por canción, artista o comentario..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-black/40 border border-slate-300 dark:border-white/10 rounded-md text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {filteredMikIssues.length > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (
                          await confirmAction(
                            `¿Deseas limpiar los comentarios de Mixed In Key en ${filteredMikIssues.length} pista(s)?\n\nSe conservarán íntegras tus notas originales${preserveEnergyOnClean ? " y se asegurará la energía en el tag EnergyLevel" : ""}.`
                          )
                        ) {
                          void applyMikCleanupBatch(filteredMikIssues);
                        }
                      }}
                      disabled={isApplying}
                      className="px-3.5 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-[0_2px_10px_rgba(245,158,11,0.3)] transition active:translate-y-[1px] disabled:opacity-50"
                    >
                      {isApplying && !applyingClusterId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Zap className="w-3.5 h-3.5" />
                      )}
                      <span>Limpiar Todos ({filteredMikIssues.length} pistas)</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/[0.06] text-[11px]">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 font-medium">
                    <input
                      type="checkbox"
                      checked={preserveEnergyOnClean}
                      onChange={(e) => setPreserveEnergyOnClean(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-500 focus:ring-0 cursor-pointer"
                    />
                    <span>
                      Guardar Energía extraída en el metadato dedicado{" "}
                      <code className="px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-mono text-[10px]">
                        EnergyLevel
                      </code>{" "}
                      antes de limpiar el comentario
                    </span>
                  </label>
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    Preserva tus notas previas tras el guion (-)
                  </span>
                </div>
              </div>

              {filteredMikIssues.length === 0 ? (
                <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-sm dark:shadow-[0_0_20px_rgba(52,211,153,0.25)]">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      ¡Comentarios Limpios de Mixed In Key!
                    </h3>
                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 max-w-md">
                      No se detectaron pistas con prefijos o sufijos tipo{" "}
                      <code className="font-mono text-amber-700 dark:text-amber-300">11A - Energy 5</code> en el campo Comentario.
                    </p>
                  </div>
                </div>
              ) : (
                filteredMikIssues.map((issue, idx) => {
                  const isThisApplying = isApplying && applyingClusterId === issue.id;
                  const itemKey = cardKey("mik", issue.id);
                  const isExiting = Boolean(exitingKeys[itemKey]);
                  const isShaking = Boolean(shakingKeys[itemKey]);

                  return (
                    <div
                      key={issue.id}
                      data-discrepancy-item={itemKey}
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                        isExiting
                          ? "grid-rows-[0fr] opacity-0 pointer-events-none"
                          : "grid-rows-[1fr] opacity-100"
                      }`}
                    >
                      <div className="overflow-hidden">
                    <div
                      className={`bg-white dark:bg-[#0B0F12] rounded-xl border border-amber-500/20 dark:border-amber-500/30 shadow-sm p-4 space-y-3 ${
                        isShaking ? "animate-card-shake ring-2 ring-inset ring-rose-500/70" : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-white/[0.06]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40 flex items-center justify-center font-mono font-bold text-[10px] flex-shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">
                            {issue.trackTitle}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 text-xs truncate">— {issue.trackArtist}</span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 font-mono text-[10px] border border-slate-200 dark:border-white/10">
                            {issue.trackFormat}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold">
                            <Zap className="w-3 h-3 fill-current" />
                            <span>Energy {issue.extractedEnergy}</span>
                            {issue.needsEnergyTagSync && preserveEnergyOnClean && (
                              <span className="text-[9.5px] opacity-80 font-normal">→ a EnergyLevel</span>
                            )}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleIgnoreMikAnimated(issue.id)}
                            className="p-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition"
                            title="Ignorar esta pista"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono text-xs">
                        <div className="bg-slate-50 dark:bg-black/50 p-2.5 rounded-lg border border-slate-200 dark:border-white/5 space-y-1">
                          <div className="text-[10px] text-rose-700 dark:text-rose-400 uppercase tracking-wider font-semibold">
                            Comentario Actual (con marca MIK):
                          </div>
                          <div className="text-slate-700 dark:text-slate-300 break-words">
                            <span className="px-1 py-0.2 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 line-through decoration-rose-500/70 mr-1">
                              {issue.matchedSegment}
                            </span>
                            {issue.cleanedComment && <span>{issue.cleanedComment}</span>}
                          </div>
                        </div>

                        <div className="bg-emerald-500/[0.04] p-2.5 rounded-lg border border-emerald-500/25 space-y-1 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 uppercase tracking-wider font-semibold">
                              Resultado Limpio:
                            </div>
                            <div className="text-slate-900 dark:text-emerald-200 break-words mt-0.5">
                              {issue.cleanedComment ? (
                                issue.cleanedComment
                              ) : (
                                <span className="text-slate-400 italic">(Se vaciará el campo Comentario)</span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => applyMikCleanupBatch([issue], issue.id)}
                            disabled={isThisApplying || isApplying}
                            className="px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 flex-shrink-0 shadow transition active:translate-y-[1px] disabled:opacity-50"
                          >
                            {isThisApplying ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>Limpiar</span>
                          </button>
                        </div>
                      </div>
                    </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : viewMode === "encoding" ? (
            <div className="space-y-4">
              {/* Barra de Búsqueda y Acciones de Codificación */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#0B0F12] p-3 rounded-xl border border-slate-200 dark:border-white/[0.08] shadow-sm">
                <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={encodingSearch}
                      onChange={(e) => setEncodingSearch(e.target.value)}
                      placeholder="Buscar por canción, artista o fragmento con ..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-black/40 border border-slate-300 dark:border-white/10 rounded-md text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-rose-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {unfetchedLyricsCount > 0 && (
                    <button
                      type="button"
                      onClick={handleScanAllLyrics}
                      disabled={isScanningLyrics}
                      className="px-2.5 py-1.5 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-300 dark:bg-sky-500/10 dark:hover:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30 text-xs font-medium flex items-center gap-1.5 transition active:translate-y-[1px] disabled:opacity-50"
                      title="Lee las letras de todas las pistas que aún no se han cargado en memoria RAM"
                    >
                      {isScanningLyrics ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isScanningLyrics
                          ? "Escaneando letras..."
                          : `Escanear letras pendientes (${unfetchedLyricsCount})`}
                      </span>
                    </button>
                  )}

                  {filteredEncodingIssues.length > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyAllEncodingFixes}
                      disabled={isApplying}
                      className="px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-rose-50 text-xs font-bold flex items-center gap-1.5 shadow-[0_2px_10px_rgba(244,63,94,0.3)] transition active:translate-y-[1px] disabled:opacity-50"
                      title="Aplica automáticamente las sugerencias de tildes conocidas a todos los elementos filtrados"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>
                        Auto-reparar Sugerencias (
                        {
                          filteredEncodingIssues.filter(
                            (i) => !i.suggestedFix.includes("\uFFFD")
                          ).length
                        }
                        )
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Lista de Errores de Codificación */}
              {filteredEncodingIssues.length === 0 ? (
                <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-sm dark:shadow-[0_0_20px_rgba(52,211,153,0.25)]">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">¡Cero Caracteres Corruptos!</h3>
                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 max-w-md">
                      No se encontraron caracteres de reemplazo unicode () ni secuencias mojibake en los títulos, artistas ni letras analizadas.
                    </p>
                    {unfetchedLyricsCount > 0 && (
                      <button
                        type="button"
                        onClick={handleScanAllLyrics}
                        className="mt-3 text-xs text-sky-700 hover:text-sky-900 dark:text-sky-400 dark:hover:text-sky-300 underline font-mono flex items-center justify-center gap-1 mx-auto"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Profundizar: escanear letras de las {unfetchedLyricsCount} pistas restantes</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                filteredEncodingIssues.map((issue, idx) => {
                  const currentValue = editingEncodingValues[issue.id] ?? issue.suggestedFix;
                  const isThisApplying = isApplying && applyingClusterId === issue.id;
                  const itemKey = cardKey("encoding", issue.id);
                  const isExiting = Boolean(exitingKeys[itemKey]);
                  const isShaking = Boolean(shakingKeys[itemKey]);

                  return (
                    <div
                      key={issue.id}
                      data-discrepancy-item={itemKey}
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                        isExiting
                          ? "grid-rows-[0fr] opacity-0 pointer-events-none"
                          : "grid-rows-[1fr] opacity-100"
                      }`}
                    >
                      <div className="overflow-hidden">
                    <div
                      className={`bg-white dark:bg-[#0B0F12] rounded-xl border border-rose-200 dark:border-rose-500/30 shadow-sm dark:shadow-[0_4px_20px_rgba(0,0,0,0.5)] p-4 space-y-3 relative overflow-hidden ${
                        isShaking ? "animate-card-shake ring-2 ring-inset ring-rose-500/70" : ""
                      }`}
                    >
                      {/* Cabecera del Item */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-white/[0.06]">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/40 flex items-center justify-center font-mono font-bold text-[10px]">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                            {issue.trackTitle}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 text-xs">— {issue.trackArtist}</span>
                          <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 dark:bg-slate-800 dark:text-sky-300 font-mono text-[10px] border border-sky-300 dark:border-sky-500/30">
                            {issue.fieldLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-300 text-rose-800 dark:bg-rose-950/60 dark:border-rose-500/30 dark:text-rose-300 text-[10px] font-mono flex items-center gap-1">
                            <AlertOctagon className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                            <span>{issue.issueDescription}</span>
                          </span>

                          <button
                            type="button"
                            onClick={() => handleIgnoreEncodingAnimated(issue.id)}
                            className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 transition"
                            title="Ignorar esta advertencia"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Snippet con el Error Resaltado */}
                      <div className="bg-slate-50 dark:bg-black/50 p-2.5 rounded-lg border border-slate-200 dark:border-white/5 space-y-1.5 font-mono text-xs">
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                          Texto Original con Error:
                        </div>
                        <div className="text-slate-800 dark:text-slate-200 leading-relaxed break-words">
                          {issue.corruptSnippet.split("\uFFFD").map((part: string, pIdx: number, arr: string[]) => (
                            <React.Fragment key={pIdx}>
                              <span>{part}</span>
                              {pIdx < arr.length - 1 && (
                                <span className="inline-flex items-center justify-center px-1 py-0.2 mx-0.5 bg-rose-500/20 text-rose-700 dark:bg-rose-500/30 dark:text-rose-300 font-black rounded border border-rose-500/50 dark:border-rose-500/60 text-xs animate-pulse">
                                  
                                </span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>

                      {/* Campo de Corrección Propuesta y Acciones */}
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between items-center text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold font-mono">
                            <span>Corrección sugerida (editable):</span>
                            {currentValue !== issue.originalValue && (
                              <span className="text-slate-500 dark:text-slate-400">
                                {currentValue.includes("\uFFFD")
                                  ? "⚠️ Aún contiene caracteres por corregir"
                                  : "✓ Tildes / codificación reparada"}
                              </span>
                            )}
                          </div>
                          <input
                            type="text"
                            value={currentValue}
                            onChange={(e) =>
                              setEditingEncodingValues({
                                ...editingEncodingValues,
                                [issue.id]: e.target.value,
                              })
                            }
                            className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-black/60 border border-slate-300 dark:border-white/10 rounded-md text-slate-900 dark:text-emerald-300 font-mono focus:outline-none focus:border-emerald-500 transition"
                          />
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto pt-3 sm:pt-4">
                          {issue.field === "lyrics" && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedLyricTrack({
                                  path: issue.trackPath,
                                  title: issue.trackTitle,
                                  lyrics: issue.originalValue,
                                })
                              }
                              className="px-2.5 py-1.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-300 dark:bg-white/5 dark:hover:bg-white/10 dark:text-slate-300 dark:hover:text-white dark:border-white/10 text-xs flex items-center gap-1.5 transition active:translate-y-[1px]"
                              title="Abrir editor completo para revisar estrofa por estrofa"
                            >
                              <Maximize2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                              <span className="hidden md:inline">Ver Letra Completa</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleApplyEncodingFix(issue)}
                            disabled={isThisApplying || isApplying}
                            className="px-3.5 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-[0_2px_10px_rgba(16,185,129,0.35)] transition active:translate-y-[1px] disabled:opacity-50"
                          >
                            {isThisApplying ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>{isThisApplying ? "Guardando..." : "Guardar Corrección"}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : visibleClusters.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-sm dark:shadow-[0_0_20px_rgba(52,211,153,0.25)]">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {clusters.length > 0 ? "Sin discrepancias pendientes" : "¡Metadatos Impecables!"}
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 max-w-md">
                  {clusters.length > 0 ? (
                    <>
                      Los {clusters.length} grupo(s) detectados en{" "}
                      <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                        {activeFieldDef.label}
                      </strong>{" "}
                      {ignoredInField > 0 && resolvedInField > 0
                        ? "están ignorados o ya fueron aplicados en este ciclo."
                        : ignoredInField > 0
                        ? "están ignorados en este ciclo."
                        : "ya fueron aplicados en este ciclo."}{" "}
                      Pulsa <strong>Analizar discrepancias</strong> para volver a evaluarlos.
                    </>
                  ) : (
                    <>
                      No se detectaron discrepancias pendientes en la columna{" "}
                      <strong className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        {activeFieldDef.label}
                      </strong>
                      .
                    </>
                  )}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 font-mono">
                  Prueba seleccionando otra columna arriba (Cantante, Grupo, Álbum, Género, Sello...).
                </p>
              </div>
            </div>
          ) : (
            visibleClusters.map((cluster, idx) => {
              const selection = clusterSelections[cluster.id] || {
                choice: "variant",
                variantValue: cluster.suggestedCanonical,
                customValue: cluster.suggestedCanonical,
                variantsToReplace: {},
              };

              const chosenValue =
                selection.choice === "custom"
                  ? selection.customValue.trim()
                  : selection.variantValue;

              // Calcular variantes y pistas marcadas para reemplazo
              const markedVariants = cluster.variants.filter(
                (v) => v.value !== chosenValue && (selection.variantsToReplace?.[v.value] ?? true)
              );
              const tracksToReplaceCount = markedVariants.reduce((sum, v) => sum + v.count, 0);

              const isThisApplying = isApplying && applyingClusterId === cluster.id;
              const itemKey = cardKey("cluster", cluster.id);
              const isExiting = Boolean(exitingKeys[itemKey]);
              const isShaking = Boolean(shakingKeys[itemKey]);

              return (
                <div
                  key={cluster.id}
                  data-discrepancy-item={itemKey}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                    isExiting
                      ? "grid-rows-[0fr] opacity-0 pointer-events-none"
                      : "grid-rows-[1fr] opacity-100"
                  }`}
                >
                  <div className="overflow-hidden">
                <div
                  className={`rounded-2xl border border-slate-300/90 dark:border-white/[0.12] bg-white dark:bg-[#0B0F12] shadow-[0_2px_12px_rgba(15,23,42,0.07)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.5)] overflow-hidden text-slate-900 dark:text-slate-100 ${
                    isShaking ? "animate-card-shake ring-2 ring-inset ring-rose-500/70 border-rose-400 dark:border-rose-400/70" : ""
                  }`}
                >
                  {/* Cabecera del Cluster */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-300/80 dark:bg-white/[0.03] dark:border-white/[0.10]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40 flex items-center justify-center font-mono font-bold text-[10px]">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                        {cluster.fieldLabel}: {cluster.variants.length} variantes detectadas
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono text-[10px] font-semibold border border-slate-300 dark:border-white/10 tabular-nums">
                        {cluster.totalAffectedTracks} pistas
                      </span>
                    </div>

                    {/* Etiquetas de razones y botón de ignorar */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {cluster.reasons.map((reason, rIdx) => (
                          <span
                            key={rIdx}
                            className="px-2 py-0.5 rounded bg-amber-50 border border-amber-300 text-amber-900 dark:bg-amber-950/60 dark:border-amber-500/30 dark:text-amber-200 text-[10px] font-mono flex items-center gap-1"
                          >
                            <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                            <span>{reason}</span>
                          </span>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleIgnoreCluster(cluster.id)}
                        className="px-2 py-1 rounded bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-300 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] dark:text-slate-300 dark:hover:text-white dark:border-white/[0.10] text-[10px] font-mono flex items-center gap-1 transition"
                        title="Ocultar este grupo si son grupos/artistas legítimos diferentes"
                      >
                        <EyeOff className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                        <span>Ignorar grupo</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-4 space-y-4">
                  {/* ================= PASO 1: SELECCIONAR FORMA CANÓNICA DE DESTINO ================= */}
                  <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/40 flex items-center justify-center text-[10px]">
                          1
                        </span>
                        <span>Paso 1: Selecciona la versión canónica correcta (Destino):</span>
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                        Nombre final con el que se unificarán las canciones
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {cluster.variants.map((variant) => {
                        const isChosen =
                          selection.choice === "variant" &&
                          selection.variantValue === variant.value;
                        const isSuggested = variant.value === cluster.suggestedCanonical;

                        return (
                          <label
                            key={variant.value}
                            onClick={() => handleSelectCanonicalVariant(cluster.id, variant.value)}
                            className={`p-2.5 rounded-lg border cursor-pointer transition flex items-start gap-2.5 ${
                              isChosen
                                ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 dark:border-emerald-500/60 shadow-sm dark:shadow-[0_0_12px_rgba(52,211,153,0.2)] ring-1 ring-emerald-500/40"
                                : "bg-white dark:bg-[#070a0e] border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.03] text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`cluster-canonical-${cluster.id}`}
                              checked={isChosen}
                              onChange={() => {}}
                              className="mt-0.5 text-emerald-500 focus:ring-0 cursor-pointer"
                            />

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-slate-900 dark:text-white text-xs truncate">
                                  "{variant.value}"
                                </span>
                                <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold flex-shrink-0">
                                  {variant.count} {variant.count === 1 ? "pista" : "pistas"}
                                </span>
                              </div>

                              {isSuggested && (
                                <span className="inline-block mt-0.5 text-[10px] text-emerald-700 dark:text-emerald-300 font-mono">
                                  ★ Sugerencia más frecuente
                                </span>
                              )}

                              {variant.sampleTitles.length > 0 && (
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                  Ej: {variant.sampleTitles.join(", ")}
                                </p>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {/* Opción personalizada: Escribir nueva versión */}
                    <div
                      className={`p-2.5 rounded-lg border transition ${
                        selection.choice === "custom"
                          ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 dark:border-emerald-500/50 ring-1 ring-emerald-500/40"
                          : "bg-white dark:bg-[#070a0e] border-slate-200 dark:border-white/[0.08]"
                      }`}
                    >
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name={`cluster-canonical-${cluster.id}`}
                          checked={selection.choice === "custom"}
                          onChange={() => handleSelectCustomCanonical(cluster.id)}
                          className="text-emerald-500 focus:ring-0 cursor-pointer"
                        />
                        <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                          O escribe una nueva versión corregida manualmente:
                        </span>
                      </label>

                      {selection.choice === "custom" && (
                        <div className="mt-2 pl-6">
                          <input
                            type="text"
                            value={selection.customValue}
                            onChange={(e) => handleCustomValueChange(cluster.id, e.target.value)}
                            placeholder="Introduce el nombre correctamente escrito..."
                            className="w-full bg-white dark:bg-black/80 border border-slate-300 dark:border-emerald-500/40 rounded-md px-3 py-1.5 text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 shadow-sm"
                            autoFocus
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ================= PASO 2: SELECCIÓN GRANULAR DE QUÉ VARIANTES REEMPLAZAR ================= */}
                  <div className="rounded-xl border border-sky-200 dark:border-sky-400/15 bg-sky-50/60 dark:bg-sky-950/[0.12] p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 border border-sky-500/40 flex items-center justify-center text-[10px]">
                          2
                        </span>
                        <span>Paso 2: Selecciona individualmente cuáles variantes reemplazar:</span>
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleAllVariants(cluster.id, true)}
                          className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold hover:underline font-mono"
                        >
                          Marcar todas
                        </button>
                        <span className="text-slate-400 dark:text-slate-500">·</span>
                        <button
                          type="button"
                          onClick={() => handleToggleAllVariants(cluster.id, false)}
                          className="text-[10px] text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white font-mono"
                        >
                          Desmarcar todas
                        </button>
                      </div>
                    </div>

                    <p className="text-[10px] text-slate-700 dark:text-slate-400">
                      Desmarca las casillas de grupos o nombres legítimos que no deban tocarse (ej. si Los Mirtos o Los Mircos son grupos distintos a Los Mirlos):
                    </p>

                    <div className="space-y-1.5">
                      {cluster.variants.map((variant) => {
                        const isCanonicalVariant =
                          selection.choice === "variant" &&
                          selection.variantValue === variant.value;
                        const isCustomCanonical =
                          selection.choice === "custom" &&
                          selection.customValue.trim() === variant.value;

                        // Si es la variante canónica elegida, es la referencia intacta
                        if (isCanonicalVariant || isCustomCanonical) {
                          return (
                            <div
                              key={variant.value}
                              className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-300 dark:bg-emerald-950/35 dark:border-emerald-500/40 flex items-center justify-between gap-2 text-xs shadow-sm"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-emerald-600 dark:text-emerald-400 font-bold">★</span>
                                <span className="font-bold text-emerald-950 dark:text-emerald-50 truncate">
                                  "{variant.value}"
                                </span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-800 border border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/40">
                                  Versión Canónica (Destino)
                                </span>
                              </div>
                              <span className="text-[11px] font-mono text-emerald-800 dark:text-emerald-300 font-semibold flex-shrink-0">
                                {variant.count} pistas intactas
                              </span>
                            </div>
                          );
                        }

                        const isChecked = selection.variantsToReplace?.[variant.value] ?? true;

                        return (
                          <label
                            key={variant.value}
                            className={`p-2.5 rounded-lg border transition cursor-pointer flex items-center justify-between gap-3 text-xs ${
                              isChecked
                                ? "bg-orange-50 border-orange-300 hover:bg-orange-100/70 dark:bg-amber-950/25 dark:border-amber-500/40 dark:hover:bg-amber-950/35"
                                : "bg-slate-100/70 border-slate-200 text-slate-500 hover:bg-slate-100 dark:bg-black/40 dark:border-white/[0.05] dark:text-slate-400 dark:hover:bg-black/50 opacity-80 hover:opacity-95"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleVariant(cluster.id, variant.value)}
                                className="rounded border-slate-300 dark:border-white/20 accent-orange-600 dark:accent-emerald-500 focus:ring-0 cursor-pointer"
                              />

                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`font-semibold truncate ${
                                      isChecked
                                        ? "text-orange-900 dark:text-amber-200"
                                        : "line-through text-slate-500 dark:text-slate-500"
                                    }`}
                                  >
                                    "{variant.value}"
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-600 dark:text-slate-400">
                                    ({variant.count} {variant.count === 1 ? "pista" : "pistas"})
                                  </span>
                                </div>

                                {variant.sampleTitles.length > 0 && (
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                    Ej: {variant.sampleTitles.join(", ")}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 flex-shrink-0">
                              {isChecked ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-orange-500/10 text-orange-800 border border-orange-500/30 dark:bg-amber-500/10 dark:text-amber-200 dark:border-amber-500/30">
                                  ➔ Cambiará a "{chosenValue}"
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-200/70 text-slate-600 border border-slate-300 dark:bg-white/[0.04] dark:text-slate-400 dark:border-white/[0.08]">
                                  No modificar (mantener original)
                                </span>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* ================= RESUMEN Y BOTÓN DE APLICAR CORRECCIÓN ================= */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.02] px-3 py-2.5">
                    <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                      {tracksToReplaceCount > 0 ? (
                        <>
                          Se reemplazarán{" "}
                          <strong className="text-orange-700 dark:text-amber-300 font-bold">{tracksToReplaceCount}</strong> pista(s) de{" "}
                          <strong className="text-orange-700 dark:text-amber-300 font-bold">{markedVariants.length}</strong> variante(s) seleccionada(s) por{" "}
                          <strong className="text-slate-900 dark:text-white">"{chosenValue}"</strong>
                        </>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400 italic">
                          Ninguna variante seleccionada para reemplazar. Marca al menos una casilla arriba.
                        </span>
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleApplyCorrection(cluster)}
                      disabled={isThisApplying || isApplying || tracksToReplaceCount === 0}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-sm dark:shadow-[0_2px_10px_rgba(16,185,129,0.35)] transition active:translate-y-[1px] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isThisApplying ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isThisApplying
                          ? "Aplicando corrección..."
                          : `Unificar Seleccionadas (${tracksToReplaceCount} pistas)`}
                      </span>
                    </button>
                  </div>
                  </div>
                </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ================= FOOTER ================= */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-[#0B0F12] border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between text-slate-600 dark:text-slate-400 font-mono text-[11px]">
          <span>
            {undoStack.length > 0 ? (
              <span className="text-amber-700 dark:text-amber-300">
                • {undoStack.length} cambio(s) disponibles para revertir con el botón Deshacer
              </span>
            ) : (
              <span>Los cambios se guardan directamente en los archivos de audio en disco</span>
            )}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 bg-slate-200 hover:bg-slate-300 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-slate-800 dark:text-white rounded-md transition"
          >
            Cerrar
          </button>
        </div>
      </div>

      {/* Modal de Edición de Letra Expandida si se invoca desde Codificación */}
      {expandedLyricTrack && (
        <ExpandedTextModal
          isOpen={true}
          title="Editar Letra de la Canción"
          value={expandedLyricTrack.lyrics}
          trackTitle={expandedLyricTrack.title}
          isLyrics={true}
          onSave={async (newLyrics: string) => {
            const update: MetadataUpdate = {
              path: expandedLyricTrack.path,
              lyrics: newLyrics,
            };
            await ipc.tags.saveTracksMetadata([update]);
            updateTracksFromUpdates([update]);
            usePlayerStore.getState().syncTrackMetadata(update);
            setExpandedLyricTrack(null);
            showSuccess("Letra actualizada y guardada con éxito en disco.", 3000);
          }}
          onClose={() => setExpandedLyricTrack(null)}
        />
      )}
    </div>
  );
};
