import React, { useState } from "react";
import { Activity, Sliders, Zap } from "lucide-react";
import { Modal } from "../../components/Modal";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { useTaskQueueStore } from "../../stores/useTaskQueueStore";

interface AnalyzerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AnalyzerModal: React.FC<AnalyzerModalProps> = ({ isOpen, onClose }) => {
  const { tracks, selectedPaths } = useLibraryStore();
  const { startAnalysis, isAnalyzing } = useTaskQueueStore();

  const [minBpm, setMinBpm] = useState("70");
  const [maxBpm, setMaxBpm] = useState("180");
  const [detectBpm, setDetectBpm] = useState(true);

  const targetTracks = selectedPaths.size > 0
    ? tracks.filter((t) => selectedPaths.has(t.path))
    : tracks;

  const handleLaunch = async () => {
    if (targetTracks.length === 0) return;
    const paths = targetTracks.map((t) => t.path);
    startAnalysis(paths);
    onClose();

    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("analyze_batch", { paths });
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
            {targetTracks.length} pistas seleccionadas
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={handleLaunch}
              isLoading={isAnalyzing}
              icon={<Zap className="w-4 h-4" />}
            >
              Analizar BPM
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs select-none">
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
