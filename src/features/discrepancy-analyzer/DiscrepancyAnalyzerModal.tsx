import React, { useState, useMemo, useEffect } from "react";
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
} from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import {
  TargetField,
  TARGET_FIELDS,
  DiscrepancyCluster,
  UndoAction,
  findDiscrepancies,
} from "./discrepancyService";
import { MetadataUpdate, BatchOperationReport } from "../../types";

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

export const DiscrepancyAnalyzerModal: React.FC<DiscrepancyAnalyzerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { tracks, updateTracksFromUpdates } = useLibraryStore();

  const [selectedField, setSelectedField] = useState<TargetField>("album_artist");
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [applyingClusterId, setApplyingClusterId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Selecciones por cluster
  const [clusterSelections, setClusterSelections] = useState<Record<string, ClusterSelectionState>>({});

  // Grupos ignorados explícitamente por el usuario (ej. bandas distintas como Los Mirlos vs Los Mirtos)
  const [ignoredClusterIds, setIgnoredClusterIds] = useState<Set<string>>(new Set());

  // Pila de deshacer (Undo Stack)
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [isUndoing, setIsUndoing] = useState<boolean>(false);

  // Escanear discrepancias en tiempo real cuando cambia el campo o las pistas
  const clusters: DiscrepancyCluster[] = useMemo(() => {
    if (!isOpen) return [];
    return findDiscrepancies(tracks, selectedField);
  }, [tracks, selectedField, isOpen]);

  // Clusters visibles (excluyendo los ignorados manualmente)
  const visibleClusters = useMemo(() => {
    return clusters.filter((c) => !ignoredClusterIds.has(c.id));
  }, [clusters, ignoredClusterIds]);

  // Limpiar ignorados al cambiar de campo/columna
  useEffect(() => {
    setIgnoredClusterIds(new Set());
  }, [selectedField]);

  // Inicializar o sincronizar selecciones por defecto cuando cambian los clusters
  useEffect(() => {
    const nextSelections: Record<string, ClusterSelectionState> = {};

    for (const cluster of clusters) {
      const existing = clusterSelections[cluster.id];
      if (existing) {
        nextSelections[cluster.id] = existing;
      } else {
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
  }, [clusters]);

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

  // Ignorar grupo completo
  const handleIgnoreCluster = (clusterId: string) => {
    setIgnoredClusterIds((prev) => new Set(prev).add(clusterId));
  };

  // Manejador para aplicar la corrección de forma selectiva
  const handleApplyCorrection = async (cluster: DiscrepancyCluster) => {
    const selection = clusterSelections[cluster.id];
    if (!selection) return;

    const chosenValue =
      selection.choice === "custom"
        ? selection.customValue.trim()
        : selection.variantValue;

    if (!chosenValue) {
      alert("Por favor introduce o selecciona un valor válido para la corrección.");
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
      alert("No has seleccionado ninguna variante para reemplazar. Marca al menos una casilla.");
      return;
    }

    setIsApplying(true);
    setApplyingClusterId(cluster.id);

    try {
      const updates: MetadataUpdate[] = tracksToUpdate.map((t) => ({
        path: t.path,
        [cluster.field]: chosenValue,
      }));

      const { invoke } = await import("@tauri-apps/api/core");
      const report = await invoke<BatchOperationReport>("save_tracks_metadata", { updates });

      if (report && report.failed > 0) {
        const errorLines = report.errors?.map((e) => {
          const filename = e.path.split(/[\\/]/).pop() || e.path;
          return `• ${filename}: ${e.error}`;
        }).slice(0, 5).join("\n") || "";

        alert(
          `Atención: No se pudieron actualizar ${report.failed} de ${updates.length} pista(s).\n\n` +
          (errorLines ? `Detalles de los errores:\n${errorLines}\n\n` : "") +
          `Posibles causas:\n` +
          `1. El archivo está siendo reproducido actualmente o abierto por otra aplicación (bloqueo de archivo).\n` +
          `2. Permisos o atributos de seguridad en Windows.`
        );
      }

      const failedPaths = new Set(report?.errors?.map((e) => e.path) || []);
      const successfulUpdates = updates.filter((u) => !failedPaths.has(u.path));

      updateTracksFromUpdates(successfulUpdates);

      // Guardar en la pila de deshacer únicamente las pistas modificadas con éxito
      const successfulPrev = tracksToUpdate.filter((t) => !failedPaths.has(t.path));
      if (successfulPrev.length > 0) {
        const action: UndoAction = {
          id: `undo-${Date.now()}`,
          field: cluster.field,
          fieldLabel: cluster.fieldLabel,
          timestamp: new Date(),
          previousValues: successfulPrev,
          newValue: chosenValue,
          affectedCount: successfulPrev.length,
        };
        setUndoStack((prev) => [action, ...prev]);
      }

      setSuccessMessage(
        `Se unificaron ${successfulPrev.length} pista(s) seleccionadas de "${cluster.fieldLabel}" a "${chosenValue}".`
      );
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err) {
      console.error("Error al aplicar corrección de discrepancia:", err);
      alert(`Error al guardar corrección: ${err}`);
    } finally {
      setIsApplying(false);
      setApplyingClusterId(null);
    }
  };

  // Manejador para Deshacer (Undo)
  const handleUndo = async () => {
    if (undoStack.length === 0) return;

    const [lastAction, ...restStack] = undoStack;
    setIsUndoing(true);

    try {
      const updates: MetadataUpdate[] = lastAction.previousValues.map((item) => ({
        path: item.path,
        [lastAction.field]: item.previousValue,
      }));

      const { invoke } = await import("@tauri-apps/api/core");
      const report = await invoke<BatchOperationReport>("save_tracks_metadata", { updates });

      if (report && report.failed > 0) {
        alert(`Atención: No se pudieron revertir ${report.failed} pista(s).`);
      }

      const failedPaths = new Set(report?.errors?.map((e) => e.path) || []);
      const successfulUpdates = updates.filter((u) => !failedPaths.has(u.path));

      updateTracksFromUpdates(successfulUpdates);
      setUndoStack(restStack);

      setSuccessMessage(
        `Corrección deshecha con éxito: se restauraron ${successfulUpdates.length} pista(s) de "${lastAction.fieldLabel}".`
      );
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err) {
      console.error("Error al deshacer corrección:", err);
      alert(`Error al deshacer: ${err}`);
    } finally {
      setIsUndoing(false);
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
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-[#0B0F12] border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.3)]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                Analizador de Discrepancias y Corrector Ortográfico
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Detecta y unifica inconsistencias en la escritura: dobles espacios, tildes y erratas tipográficas.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Botón de Deshacer */}
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0 || isUndoing}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs transition border active:translate-y-[1px] ${
                undoStack.length > 0 && !isUndoing
                  ? "bg-amber-950/80 hover:bg-amber-900 border-amber-500/40 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.2)]"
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
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.08] transition"
              title="Cerrar (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ================= BARRA DE SELECCIÓN DE COLUMNA ================= */}
        <div className="px-5 py-2.5 bg-slate-100/70 dark:bg-[#090d12] border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto py-0.5">
            <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
              <Search className="w-3.5 h-3.5 text-emerald-400" />
              Columna:
            </span>
            {TARGET_FIELDS.map((field) => {
              const isSelected = selectedField === field.key;
              return (
                <button
                  key={field.key}
                  type="button"
                  onClick={() => setSelectedField(field.key)}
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
          </div>

          <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
            {visibleClusters.length === 0 ? (
              <span className="text-emerald-400 font-semibold">0 discrepancias pendientes</span>
            ) : (
              <span className="text-amber-300 font-semibold">
                {visibleClusters.length} grupo(s) con variantes ({visibleClusters.reduce((sum, c) => sum + c.totalAffectedTracks, 0)} pistas)
              </span>
            )}
            {ignoredClusterIds.size > 0 && (
              <span className="text-slate-500">
                ({ignoredClusterIds.size} ignorado{ignoredClusterIds.size > 1 ? "s" : ""})
              </span>
            )}
          </div>
        </div>

        {/* Notificación de éxito temporal */}
        {successMessage && (
          <div className="px-5 py-2 bg-emerald-950/80 border-b border-emerald-500/40 text-emerald-300 flex items-center gap-2 font-mono text-xs animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* ================= CONTENIDO PRINCIPAL: LISTA DE CLUSTERS ================= */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-100/40 dark:bg-transparent">
          {visibleClusters.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.25)]">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">¡Metadatos Impecables!</h3>
                <p className="text-slate-400 text-xs mt-1 max-w-md">
                  No se detectaron discrepancias pendientes en la columna{" "}
                  <strong className="text-emerald-400 font-semibold">{activeFieldDef.label}</strong>.
                </p>
                <p className="text-[11px] text-slate-500 mt-2 font-mono">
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

              return (
                <div
                  key={cluster.id}
                  className="bg-white dark:bg-[#0B0F12] rounded-xl border border-slate-200 dark:border-white/[0.08] shadow-sm dark:shadow-[0_4px_20px_rgba(0,0,0,0.5)] p-4 space-y-3.5 relative overflow-hidden text-slate-900 dark:text-slate-100"
                >
                  {/* Cabecera del Cluster */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center justify-center font-mono font-bold text-[10px]">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                        {cluster.fieldLabel}: {cluster.variants.length} variantes detectadas
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[10px] border border-slate-200 dark:border-white/10">
                        {cluster.totalAffectedTracks} pistas
                      </span>
                    </div>

                    {/* Etiquetas de razones y botón de ignorar */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {cluster.reasons.map((reason, rIdx) => (
                          <span
                            key={rIdx}
                            className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-500/30 text-amber-300 text-[10px] font-mono flex items-center gap-1"
                          >
                            <AlertTriangle className="w-3 h-3 text-amber-400" />
                            <span>{reason}</span>
                          </span>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleIgnoreCluster(cluster.id)}
                        className="px-2 py-1 rounded bg-white/[0.04] hover:bg-white/[0.08] text-slate-400 hover:text-white border border-white/[0.06] text-[10px] font-mono flex items-center gap-1 transition"
                        title="Ocultar este grupo si son grupos/artistas legítimos diferentes"
                      >
                        <EyeOff className="w-3 h-3 text-slate-400" />
                        <span>Ignorar grupo</span>
                      </button>
                    </div>
                  </div>

                  {/* ================= PASO 1: SELECCIONAR FORMA CANÓNICA DE DESTINO ================= */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center text-[10px]">
                          1
                        </span>
                        <span>Paso 1: Selecciona la versión canónica correcta (Destino):</span>
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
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
                                ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 dark:border-emerald-500/60 shadow-[0_0_12px_rgba(52,211,153,0.2)] ring-1 ring-emerald-500/50"
                                : "bg-slate-50 dark:bg-[#070a0e] border-slate-200 dark:border-white/[0.08] hover:bg-slate-100/70 dark:hover:bg-white/[0.03] text-slate-700 dark:text-slate-300"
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
                                <span className="font-mono text-[11px] text-emerald-400 font-semibold flex-shrink-0">
                                  {variant.count} {variant.count === 1 ? "pista" : "pistas"}
                                </span>
                              </div>

                              {isSuggested && (
                                <span className="inline-block mt-0.5 text-[10px] text-emerald-300/90 font-mono">
                                  ★ Sugerencia más frecuente
                                </span>
                              )}

                              {variant.sampleTitles.length > 0 && (
                                <p className="text-[10px] text-slate-500 truncate mt-0.5">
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
                          : "bg-slate-50 dark:bg-[#070a0e] border-slate-200 dark:border-white/[0.08]"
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
                  <div className="pt-2.5 border-t border-slate-200 dark:border-white/[0.06] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/40 flex items-center justify-center text-[10px]">
                          2
                        </span>
                        <span>Paso 2: Selecciona individualmente cuáles variantes reemplazar:</span>
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleAllVariants(cluster.id, true)}
                          className="text-[10px] text-emerald-400 hover:underline font-mono"
                        >
                          Marcar todas
                        </button>
                        <span className="text-slate-600">·</span>
                        <button
                          type="button"
                          onClick={() => handleToggleAllVariants(cluster.id, false)}
                          className="text-[10px] text-slate-400 hover:text-white font-mono"
                        >
                          Desmarcar todas
                        </button>
                      </div>
                    </div>

                    <p className="text-[10px] text-slate-400">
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
                              className="p-2 rounded-lg bg-emerald-950/25 border border-emerald-500/30 flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-emerald-400 font-bold">★</span>
                                <span className="font-bold text-white truncate">"{variant.value}"</span>
                                <span className="px-2 py-0.2 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                  Versión Canónica (Destino)
                                </span>
                              </div>
                              <span className="text-[11px] font-mono text-emerald-400 font-semibold flex-shrink-0">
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
                                ? "bg-amber-950/20 border-amber-500/40 text-slate-100 hover:bg-amber-950/30"
                                : "bg-black/40 border-white/[0.04] text-slate-400 opacity-60 hover:opacity-90"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleVariant(cluster.id, variant.value)}
                                className="rounded border-white/20 text-emerald-500 focus:ring-0 cursor-pointer"
                              />

                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`font-semibold truncate ${
                                      isChecked ? "text-amber-200" : "line-through text-slate-500"
                                    }`}
                                  >
                                    "{variant.value}"
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-400">
                                    ({variant.count} {variant.count === 1 ? "pista" : "pistas"})
                                  </span>
                                </div>

                                {variant.sampleTitles.length > 0 && (
                                  <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                    Ej: {variant.sampleTitles.join(", ")}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 flex-shrink-0">
                              {isChecked ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                                  ➔ Cambiará a "{chosenValue}"
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.04] text-slate-400 border border-white/[0.08]">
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
                  <div className="pt-2 flex items-center justify-between gap-3 border-t border-white/[0.06]">
                    <span className="text-[11px] text-slate-400 font-mono">
                      {tracksToReplaceCount > 0 ? (
                        <>
                          Se reemplazarán{" "}
                          <strong className="text-amber-300 font-bold">{tracksToReplaceCount}</strong> pista(s) de{" "}
                          <strong className="text-amber-300 font-bold">{markedVariants.length}</strong> variante(s) seleccionada(s) por{" "}
                          <strong className="text-white">"{chosenValue}"</strong>
                        </>
                      ) : (
                        <span className="text-slate-500 italic">
                          Ninguna variante seleccionada para reemplazar. Marca al menos una casilla arriba.
                        </span>
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleApplyCorrection(cluster)}
                      disabled={isThisApplying || isApplying || tracksToReplaceCount === 0}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-[0_2px_10px_rgba(16,185,129,0.35)] transition active:translate-y-[1px] disabled:opacity-40 disabled:cursor-not-allowed"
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
              );
            })
          )}
        </div>

        {/* ================= FOOTER ================= */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-[#0B0F12] border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between text-slate-600 dark:text-slate-400 font-mono text-[11px]">
          <span>
            {undoStack.length > 0 ? (
              <span className="text-amber-300">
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
    </div>
  );
};
