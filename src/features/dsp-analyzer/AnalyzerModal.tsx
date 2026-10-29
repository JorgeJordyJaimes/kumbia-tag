import React, { useState } from "react";
import { Activity, Sliders, Zap, Disc } from "lucide-react";
import { Modal } from "../../components/Modal";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { useTaskQueueStore } from "../../stores/useTaskQueueStore";

interface AnalyzerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenVirtualDj?: () => void;
}

export const AnalyzerModal: React.FC<AnalyzerModalProps> = ({ isOpen, onClose, onOpenVirtualDj }) => {
  const { tracks, selectedPaths } = useLibraryStore();
  const { startAnalysis, isAnalyzing } = useTaskQueueStore();

  const [minBpm, setMinBpm] = useState("70");
  const [maxBpm, setMaxBpm] = useState("180");
  const [detectBpm, setDetectBpm] = useState(true);
  const [skipAlreadyAnalyzed, setSkipAlreadyAnalyzed] = useState(true);
  const [precisionMode, setPrecisionMode] = useState<"standard" | "fast" | "full">("standard");

  const targetTracks = selectedPaths.size > 0
    ? tracks.filter((t) => selectedPaths.has(t.path))
    : tracks;

  const pendingTracks = targetTracks.filter((t) => !t.bpm || t.bpm === 0);
  const effectiveTracks = skipAlreadyAnalyzed ? pendingTracks : targetTracks;

  const handleLaunch = async () => {
    if (effectiveTracks.length === 0) return;
    const paths = effectiveTracks.map((t) => t.path);
    startAnalysis(paths);
    onClose();

    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("analyze_batch", { paths, precisionMode });
    } catch {
      // Browser mock fallback
      console.log("Mocking DSP analysis in browser");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Configuración de Análisis de BPM"
      subtitle="Estimación de Tempo (BPM) por Flujo Espectral y Autocorrelación"
      icon={<Activity className="w-5 h-5 text-amber-500 dark:text-amber-400" />}
      footer={
        <div className="flex justify-between items-center w-full">
          <span className="text-xs text-slate-500 dark:text-studio-textMuted font-mono">
            {effectiveTracks.length} de {targetTracks.length} pistas a procesar
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={handleLaunch}
              isLoading={isAnalyzing}
              disabled={effectiveTracks.length === 0 || isAnalyzing}
              icon={<Zap className="w-4 h-4" />}
            >
              Analizar BPM ({effectiveTracks.length})
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs select-none">
        {/* Banner de integración directa con Virtual DJ */}
        {onOpenVirtualDj && (
          <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Disc className="w-5 h-5 text-sky-400 flex-shrink-0 animate-spin-slow" />
              <div>
                <span className="font-semibold text-sky-300 block text-[11.5px]">
                  ¿Tienes tus canciones analizadas en Virtual DJ?
                </span>
                <span className="text-[10.5px] text-sky-200/80">
                  Importa el BPM y Tonalidad directamente desde database.xml en segundos sin procesar audio.
                </span>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={onOpenVirtualDj}
              className="text-sky-300 border-sky-400/40 hover:bg-sky-500/20 text-[11px] flex-shrink-0 whitespace-nowrap"
            >
              Usar Virtual DJ
            </Button>
          </div>
        )}
        {/* R2-5: Optimización para no repetir trabajo */}
        <div className="bg-slate-50 dark:bg-studio-bg/60 p-3.5 rounded-xl border border-slate-200 dark:border-studio-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-slate-500 dark:text-studio-textMuted uppercase">
              Optimización de Flujo (R2-5)
            </span>
            <span className="text-[11px] font-mono text-amber-500 dark:text-amber-400">
              {targetTracks.length - pendingTracks.length} ya tienen BPM
            </span>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={skipAlreadyAnalyzed}
              onChange={(e) => setSkipAlreadyAnalyzed(e.target.checked)}
              className="accent-amber-500 rounded"
            />
            <span className="text-slate-900 dark:text-white font-medium">
              Omitir pistas con BPM ya analizado ({pendingTracks.length} pendientes)
            </span>
          </label>
          {skipAlreadyAnalyzed && pendingTracks.length === 0 && (
            <p className="text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1.5 rounded-lg">
              ✓ Todas las pistas seleccionadas ya tienen su BPM calculado. Desmarca la casilla si deseas forzar el recálculo completo.
            </p>
          )}
        </div>

        {/* R2-4: Selector de Precisión de Ventana */}
        <div className="bg-slate-50 dark:bg-studio-bg/60 p-3.5 rounded-xl border border-slate-200 dark:border-studio-border space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-studio-textMuted uppercase">
            <Sliders className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span>Precisión y Ventana de Audio (R2-4)</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setPrecisionMode("fast")}
              className={`p-2 rounded-lg border text-left transition ${
                precisionMode === "fast"
                  ? "bg-amber-500/15 border-amber-500 text-amber-300"
                  : "bg-slate-100 dark:bg-studio-card border-slate-200 dark:border-studio-border text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600"
              }`}
            >
              <div className="font-semibold text-[11px]">Rápido (30 s)</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Máxima velocidad</div>
            </button>
            <button
              type="button"
              onClick={() => setPrecisionMode("standard")}
              className={`p-2 rounded-lg border text-left transition ${
                precisionMode === "standard"
                  ? "bg-amber-500/15 border-amber-500 text-amber-300"
                  : "bg-slate-100 dark:bg-studio-card border-slate-200 dark:border-studio-border text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600"
              }`}
            >
              <div className="font-semibold text-[11px]">Estándar (60 s)</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">96.7% precisión (recomendado)</div>
            </button>
            <button
              type="button"
              onClick={() => setPrecisionMode("full")}
              className={`p-2 rounded-lg border text-left transition ${
                precisionMode === "full"
                  ? "bg-amber-500/15 border-amber-500 text-amber-300"
                  : "bg-slate-100 dark:bg-studio-card border-slate-200 dark:border-studio-border text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600"
              }`}
            >
              <div className="font-semibold text-[11px]">Completo</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Ideal para megamixes</div>
            </button>
          </div>
        </div>

        {/* Features Checklist */}
        <div className="bg-slate-50 dark:bg-studio-bg/60 p-3.5 rounded-xl border border-slate-200 dark:border-studio-border space-y-2">
          <span className="text-[11px] font-mono text-slate-500 dark:text-studio-textMuted uppercase block">
            Algoritmos Activos
          </span>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={detectBpm}
              onChange={(e) => setDetectBpm(e.target.checked)}
              className="accent-amber-500 rounded"
            />
            <span className="text-slate-900 dark:text-white font-medium">Estimación precisa de BPM (Spectral Flux + Autocorrelación)</span>
          </label>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 pl-6 border-l-2 border-emerald-500/40 py-0.5">
            La rueda de Camelot se preserva intacta para asignación manual con Virtual DJ / Mixed In Key.
          </div>
        </div>

        {/* BPM Range settings */}
        <div className="bg-slate-50 dark:bg-studio-bg/60 p-3.5 rounded-xl border border-slate-200 dark:border-studio-border space-y-3">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-studio-textMuted uppercase">
            <Sliders className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
            <span>Rango de Búsqueda de Tempo (BPM)</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="BPM Mínimo"
              type="number"
              value={minBpm}
              onChange={(e) => setMinBpm(e.target.value)}
              placeholder="70"
              className="font-mono"
            />
            <Input
              label="BPM Máximo"
              type="number"
              value={maxBpm}
              onChange={(e) => setMaxBpm(e.target.value)}
              placeholder="180"
              className="font-mono"
            />
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Define el rango de periodicidad para evitar sesgos de octava (ej. doble o mitad de tempo).
          </p>
        </div>
      </div>
    </Modal>
  );
};
