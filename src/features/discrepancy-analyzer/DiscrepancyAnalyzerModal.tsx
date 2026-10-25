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

export const DiscrepancyAnalyzerModal: React.FC<DiscrepancyAnalyzerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { tracks, updateTracksFromUpdates } = useLibraryStore();

  const [selectedField, setSelectedField] = useState<TargetField>("album_artist");
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [applyingClusterId, setApplyingClusterId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Selecciones por cluster: { [clusterId]: { choice: "variant" | "custom", variantValue: string, customValue: string } }
  const [clusterSelections, setClusterSelections] = useState<
    Record<string, { choice: "variant" | "custom"; variantValue: string; customValue: string }>
  >({});

  // Pila de deshacer (Undo Stack)
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [isUndoing, setIsUndoing] = useState<boolean>(false);

  // Escanear discrepancias en tiempo real cuando cambia el campo o las pistas
  const clusters: DiscrepancyCluster[] = useMemo(() => {
    if (!isOpen) return [];
    return findDiscrepancies(tracks, selectedField);
  }, [tracks, selectedField, isOpen]);

  // Inicializar o ajustar selecciones por defecto cuando cambian los clusters
  useEffect(() => {
    const nextSelections: Record<
      string,
      { choice: "variant" | "custom"; variantValue: string; customValue: string }
    > = {};

    for (const cluster of clusters) {
      const existing = clusterSelections[cluster.id];
      if (existing) {
        nextSelections[cluster.id] = existing;
      } else {
        nextSelections[cluster.id] = {
          choice: "variant",
          variantValue: cluster.suggestedCanonical,
          customValue: cluster.suggestedCanonical,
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

  // Manejador para aplicar una corrección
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

    // Filtrar pistas que necesitan actualización (las que no tienen el valor elegido)
    const tracksToUpdate: Array<{ path: string; previousValue: string }> = [];

    for (const variant of cluster.variants) {
      if (variant.value !== chosenValue) {
        for (const path of variant.trackPaths) {
          tracksToUpdate.push({
            path,
            previousValue: variant.value,
          });
        }
      }
    }

    if (tracksToUpdate.length === 0) {
      setSuccessMessage("Todas las pistas de este grupo ya tienen el valor seleccionado.");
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
        alert(`Atención: No se pudieron actualizar ${report.failed} pista(s).`);
      }

      const failedPaths = new Set(report?.errors?.map((e) => e.path) || []);
      const successfulUpdates = updates.filter((u) => !failedPaths.has(u.path));

      updateTracksFromUpdates(successfulUpdates);

      // Guardar en la pila de deshacer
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
        `Se unificaron ${successfulPrev.length} pista(s) de "${cluster.fieldLabel}" a "${chosenValue}".`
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-[#070a0e] rounded-xl border border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= HEADER ================= */}
        <div className="px-5 py-3.5 bg-[#0B0F12] border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.3)]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-white flex items-center gap-2">
                Analizador de Discrepancias y Corrector Ortográfico
              </h2>
              <p className="text-[11px] text-slate-400">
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
                  : "bg-white/[0.03] border-white/[0.06] text-slate-500 cursor-not-allowed"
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
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.08] transition"
              title="Cerrar (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ================= BARRA DE SELECCIÓN DE COLUMNA ================= */}
        <div className="px-5 py-2.5 bg-[#090d12] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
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
                      : "bg-[#070a0e] text-slate-300 hover:text-white border border-white/[0.08] hover:bg-white/[0.04]"
                  }`}
                >
                  <span>{field.label}</span>
                </button>
              );
            })}
          </div>

          <div className="text-[11px] font-mono text-slate-400">
            {clusters.length === 0 ? (
              <span className="text-emerald-400 font-semibold">0 discrepancias encontradas</span>
            ) : (
              <span className="text-amber-300 font-semibold">
                {clusters.length} grupo(s) con variantes ({clusters.reduce((sum, c) => sum + c.totalAffectedTracks, 0)} pistas)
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
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {clusters.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.25)]">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">¡Metadatos Impecables!</h3>
                <p className="text-slate-400 text-xs mt-1 max-w-md">
                  No se detectaron discrepancias tipográficas, de espaciado ni tildes duplicadas en la columna{" "}
                  <strong className="text-emerald-400 font-semibold">{activeFieldDef.label}</strong>.
                </p>
                <p className="text-[11px] text-slate-500 mt-2 font-mono">
                  Prueba seleccionando otra columna arriba (Cantante, Grupo, Álbum, Género, Sello...).
                </p>
              </div>
            </div>
          ) : (
            clusters.map((cluster, idx) => {
              const selection = clusterSelections[cluster.id] || {
                choice: "variant",
                variantValue: cluster.suggestedCanonical,
                customValue: cluster.suggestedCanonical,
              };

              const isThisApplying = isApplying && applyingClusterId === cluster.id;

              return (
                <div
                  key={cluster.id}
                  className="bg-[#0B0F12] rounded-lg border border-white/[0.08] shadow-[0_4px_20px_rgba(0,0,0,0.5)] p-4 space-y-3 relative overflow-hidden"
                >
                  {/* Cabecera del Cluster */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center justify-center font-mono font-bold text-[10px]">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-slate-200 text-xs">
                        {cluster.fieldLabel}: {cluster.variants.length} variantes detectadas
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono text-[10px] border border-white/10">
                        {cluster.totalAffectedTracks} pistas
                      </span>
                    </div>

                    {/* Etiquetas con las razones descriptivas */}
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
                  </div>

                  {/* Opciones de Variantes Detectadas */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-semibold text-slate-400">
                      Selecciona la versión canónica con la que deseas quedarte:
                    </span>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {cluster.variants.map((variant) => {
                        const isChosen =
                          selection.choice === "variant" &&
                          selection.variantValue === variant.value;
                        const isSuggested = variant.value === cluster.suggestedCanonical;

                        return (
                          <label
                            key={variant.value}
                            onClick={() =>
                              setClusterSelections((prev) => ({
                                ...prev,
                                [cluster.id]: {
                                  choice: "variant",
                                  variantValue: variant.value,
                                  customValue: variant.value,
                                },
                              }))
                            }
                            className={`p-2.5 rounded-md border cursor-pointer transition flex items-start gap-2.5 ${
                              isChosen
                                ? "bg-emerald-950/40 border-emerald-500/60 shadow-[0_0_12px_rgba(52,211,153,0.15)] ring-1 ring-emerald-500/40"
                                : "bg-[#070a0e] border-white/[0.08] hover:bg-white/[0.03] text-slate-300"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`cluster-${cluster.id}`}
                              checked={isChosen}
                              onChange={() => {}}
                              className="mt-0.5 text-emerald-500 focus:ring-0"
                            />

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-white text-xs truncate">
                                  "{variant.value}"
                                </span>
                                <span className="font-mono text-[11px] text-emerald-400 font-semibold flex-shrink-0">
                                  {variant.count} {variant.count === 1 ? "pista" : "pistas"}
                                </span>
                              </div>

                              {isSuggested && (
                                <span className="inline-block mt-0.5 text-[10px] text-emerald-300/90 font-mono">
                                  ★ Versión más frecuente
                                </span>
                              )}

                              {variant.sampleTitles.length > 0 && (
                                <p className="text-[10px] text-slate-500 truncate mt-1">
                                  Ej: {variant.sampleTitles.join(", ")}
                                </p>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {/* Opción personalizada: Introducir nueva versión corregida */}
                    <div
                      className={`p-2.5 rounded-md border transition space-y-2 ${
                        selection.choice === "custom"
                          ? "bg-emerald-950/30 border-emerald-500/50 ring-1 ring-emerald-500/30"
                          : "bg-[#070a0e] border-white/[0.08]"
                      }`}
                    >
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name={`cluster-${cluster.id}`}
                          checked={selection.choice === "custom"}
                          onChange={() =>
                            setClusterSelections((prev) => ({
                              ...prev,
                              [cluster.id]: {
                                ...selection,
                                choice: "custom",
                              },
                            }))
                          }
                          className="text-emerald-500 focus:ring-0"
                        />
                        <span className="font-semibold text-slate-200 text-xs">
                          O escribe una nueva versión corregida manualmente:
                        </span>
                      </label>

                      {selection.choice === "custom" && (
                        <div className="flex items-center gap-2 pl-6">
                          <input
                            type="text"
                            value={selection.customValue}
                            onChange={(e) =>
                              setClusterSelections((prev) => ({
                                ...prev,
                                [cluster.id]: {
                                  ...selection,
                                  choice: "custom",
                                  customValue: e.target.value,
                                },
                              }))
                            }
                            placeholder="Introduce el nombre correctamente escrito..."
                            className="flex-1 bg-black/80 border border-emerald-500/40 rounded-md px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                            autoFocus
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Botón de Aplicar para este Cluster */}
                  <div className="pt-1 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-400 font-mono">
                      Reemplazará todas las demás variantes por{" "}
                      <strong className="text-white">
                        "{selection.choice === "custom" ? selection.customValue : selection.variantValue}"
                      </strong>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleApplyCorrection(cluster)}
                      disabled={isThisApplying || isApplying}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-[0_2px_10px_rgba(16,185,129,0.35)] transition active:translate-y-[1px] disabled:opacity-50"
                    >
                      {isThisApplying ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isThisApplying
                          ? "Aplicando corrección..."
                          : `Unificar Grupo (${cluster.totalAffectedTracks} pistas)`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ================= FOOTER ================= */}
        <div className="px-5 py-2.5 bg-[#0B0F12] border-t border-white/[0.08] flex items-center justify-between text-slate-400 font-mono text-[11px]">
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
            className="px-3 py-1 bg-white/[0.06] hover:bg-white/[0.1] text-white rounded-md transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
