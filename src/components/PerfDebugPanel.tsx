import React, { useState, useEffect, useMemo } from "react";
import { perfMonitor, FrameMetrics, ABFlags } from "../lib/perf";
import { useFxStore, FxLevel } from "../stores/useFxStore";
import { useLibraryStore } from "../stores/useLibraryStore";
import {
  Activity,
  X,
  Copy,
  Download,
  RotateCcw,
  Sliders,
} from "lucide-react";

interface PerfDebugPanelProps {
  defaultOpen?: boolean;
}

export const PerfDebugPanel: React.FC<PerfDebugPanelProps> = ({ defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [metrics, setMetrics] = useState<FrameMetrics>(perfMonitor.getFrameMetrics());
  const [flags, setFlags] = useState<ABFlags>({ ...perfMonitor.flags });
  const [copied, setCopied] = useState(false);
  const [heapMB, setHeapMB] = useState<number | null>(null);
  const { fxLevel, effectiveLevel, governorActive, setFxLevel } = useFxStore();
  const { tracks, folderStats } = useLibraryStore();

  const libraryStats = useMemo(() => {
    const trackCount = tracks.length;
    const folderCount = Object.keys(folderStats).length;
    const distinctCovers = new Set(
      tracks.filter((t) => t.has_cover).map((t) => t.album || t.path)
    ).size;
    const totalSizeBytes = tracks.reduce((acc, t) => acc + (t.file_size_bytes || 0), 0);
    return { trackCount, folderCount, distinctCovers, totalSizeBytes };
  }, [tracks, folderStats]);

  // Escuchar atajo global Ctrl+Shift+P para alternar panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === "KeyP") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Intervalo de refresco de telemetría a 2 Hz (cada 500 ms)
  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      setMetrics(perfMonitor.getFrameMetrics());
      setFlags({ ...perfMonitor.flags });

      if ((performance as any).memory) {
        setHeapMB(Math.round(((performance as any).memory.usedJSHeapSize / 1048576) * 10) / 10);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        title="Panel de Rendimiento (Ctrl+Shift+P) - Clic para cambiar perfil"
        className="fixed bottom-3 right-3 z-50 flex items-center gap-1.5 px-2.5 py-1 bg-black/85 hover:bg-black text-emerald-400 border border-emerald-500/40 rounded-full shadow-lg text-[11px] font-mono transition-all cursor-pointer select-none active:scale-95"
      >
        <Activity className="w-3.5 h-3.5 text-emerald-400" />
        <span>{metrics.fps > 0 ? `${metrics.fps} FPS` : "PERF"}</span>
        <span className="text-[9px] uppercase px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
          {effectiveLevel}
        </span>
      </button>
    );
  }

  const handleToggle = (key: keyof ABFlags) => {
    const nextVal = !flags[key];
    perfMonitor.setFlag(key, nextVal);
    setFlags({ ...perfMonitor.flags });
  };

  const handleCopyJson = () => {
    const json = perfMonitor.exportReportJson("PC", libraryStats);
    navigator.clipboard.writeText(json);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadJson = () => {
    const json = perfMonitor.exportReportJson("PC", libraryStats);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStr = new Date().toISOString().replace(/[:.]/g, "-");
    a.href = url;
    a.download = `perf-PC-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    perfMonitor.resetMetrics();
    setMetrics(perfMonitor.getFrameMetrics());
  };

  const fpsColor =
    metrics.fps >= 55
      ? "text-emerald-400"
      : metrics.fps >= 30
      ? "text-amber-400"
      : "text-rose-400";

  return (
    <div className="fixed top-14 right-4 z-50 w-96 max-h-[85vh] bg-[#070a0e] text-slate-200 border border-emerald-500/30 rounded-xl shadow-[0_12px_40px_rgba(0,0,0,0.85)] flex flex-col font-mono text-xs overflow-hidden select-none">
      {/* Cabecera del Panel */}
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-black/40 border-b border-white/10">
        <div className="flex items-center gap-2 text-emerald-400 font-bold tracking-wider">
          <Activity className="w-4 h-4 text-emerald-400" />
          <span>KUMBIA-PERF // PROFILER</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-slate-500">Ctrl+Shift+P</span>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-white/10 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-3.5 space-y-3.5 overflow-y-auto custom-scrollbar flex-1">
        {/* Tarjeta de Datos Reales de Biblioteca (R2-0) */}
        <div className="bg-black/60 p-2.5 rounded-lg border border-emerald-500/20 text-[11px] space-y-1">
          <div className="flex justify-between items-center text-slate-300">
            <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">Biblioteca (Set R):</span>
            <span className="font-bold text-white text-xs">{libraryStats.trackCount.toLocaleString()} pistas</span>
          </div>
          <div className="flex justify-between text-slate-400 text-[10px]">
            <span>Carpetas: {libraryStats.folderCount}</span>
            <span>Carátulas: {libraryStats.distinctCovers}</span>
            <span>Peso: {Math.round((libraryStats.totalSizeBytes / 1048576) * 10) / 10} MB</span>
          </div>
        </div>

        {/* Métricas Principales (FPS / Frame Times / Heap) */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-black/50 p-2 rounded-lg border border-white/5 text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Fluidez</div>
            <div className={`text-xl font-black ${fpsColor}`}>{metrics.fps} <span className="text-xs font-normal text-slate-400">FPS</span></div>
          </div>
          <div className="bg-black/50 p-2 rounded-lg border border-white/5 text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Frame p95</div>
            <div className="text-xl font-bold text-sky-400">{metrics.p95} <span className="text-xs font-normal text-slate-400">ms</span></div>
          </div>
          <div className="bg-black/50 p-2 rounded-lg border border-white/5 text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Heap JS</div>
            <div className="text-xl font-bold text-purple-400">{heapMB ?? "N/A"} <span className="text-xs font-normal text-slate-400">MB</span></div>
          </div>
        </div>

        {/* Desglose de Percentiles y Tareas Largas */}
        <div className="bg-black/30 p-2.5 rounded-lg border border-white/5 space-y-1.5 text-[11px]">
          <div className="flex justify-between text-slate-400">
            <span>Frame p50 / p99:</span>
            <span className="text-slate-200">{metrics.p50} ms / {metrics.p99} ms</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Fotogramas &gt; 16.7 ms:</span>
            <span className={metrics.framesOver16msPct > 10 ? "text-amber-400" : "text-emerald-400"}>
              {metrics.framesOver16msPct}%
            </span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Fotogramas &gt; 33.3 ms:</span>
            <span className={metrics.framesOver33msPct > 5 ? "text-rose-400" : "text-emerald-400"}>
              {metrics.framesOver33msPct}%
            </span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Tareas largas (&gt;50 ms):</span>
            <span className={perfMonitor.longTasks.length > 0 ? "text-amber-400 font-bold" : "text-emerald-400"}>
              {perfMonitor.longTasks.length} registradas
            </span>
          </div>
        </div>


        {/* Nivel de Efectos Visuales Adaptativo (Tarea A8) */}
        <div className="bg-black/40 p-2.5 rounded-lg border border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Perfil FX:</span>
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-500/30 uppercase">
                {effectiveLevel}
              </span>
              {governorActive && (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-950 text-amber-400 border border-amber-500/30">
                  ⚡ AUTO-ADAPTADO
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 text-[10px]">
            {(['auto', 'full', 'reduced', 'min'] as FxLevel[]).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setFxLevel(lvl)}
                className={`py-1 px-1.5 rounded border text-center font-bold uppercase transition-colors ${
                  fxLevel === lvl
                    ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                    : 'bg-black/30 border-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Sección de Experimentos A/B (Interruptores para aislar cuellos de botella) */}
        <div>
          <div className="flex items-center gap-1.5 mb-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
            <Sliders className="w-3.5 h-3.5" />
            <span>Aislamiento de Causa (A/B)</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <button
              onClick={() => handleToggle("fxOff")}
              className={`p-1.5 rounded border text-left flex items-center justify-between transition-colors ${
                flags.fxOff ? "bg-amber-500/20 border-amber-500/60 text-amber-300" : "bg-black/30 border-white/5 text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>fx-off (Sombras)</span>
              <span className="text-[9px] font-bold">{flags.fxOff ? "ON" : "OFF"}</span>
            </button>

            <button
              onClick={() => handleToggle("filterOff")}
              className={`p-1.5 rounded border text-left flex items-center justify-between transition-colors ${
                flags.filterOff ? "bg-amber-500/20 border-amber-500/60 text-amber-300" : "bg-black/30 border-white/5 text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>filter-off (Drop-shadow)</span>
              <span className="text-[9px] font-bold">{flags.filterOff ? "ON" : "OFF"}</span>
            </button>

            <button
              onClick={() => handleToggle("blurOff")}
              className={`p-1.5 rounded border text-left flex items-center justify-between transition-colors ${
                flags.blurOff ? "bg-amber-500/20 border-amber-500/60 text-amber-300" : "bg-black/30 border-white/5 text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>blur-off (Backdrop)</span>
              <span className="text-[9px] font-bold">{flags.blurOff ? "ON" : "OFF"}</span>
            </button>

            <button
              onClick={() => handleToggle("gradOff")}
              className={`p-1.5 rounded border text-left flex items-center justify-between transition-colors ${
                flags.gradOff ? "bg-amber-500/20 border-amber-500/60 text-amber-300" : "bg-black/30 border-white/5 text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>grad-off (Gradients)</span>
              <span className="text-[9px] font-bold">{flags.gradOff ? "ON" : "OFF"}</span>
            </button>

            <button
              onClick={() => handleToggle("animOff")}
              className={`p-1.5 rounded border text-left flex items-center justify-between transition-colors ${
                flags.animOff ? "bg-amber-500/20 border-amber-500/60 text-amber-300" : "bg-black/30 border-white/5 text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>anim-off (Transitions)</span>
              <span className="text-[9px] font-bold">{flags.animOff ? "ON" : "OFF"}</span>
            </button>

            <button
              onClick={() => handleToggle("hoverOff")}
              className={`p-1.5 rounded border text-left flex items-center justify-between transition-colors ${
                flags.hoverOff ? "bg-amber-500/20 border-amber-500/60 text-amber-300" : "bg-black/30 border-white/5 text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>hover-off (Row hover)</span>
              <span className="text-[9px] font-bold">{flags.hoverOff ? "ON" : "OFF"}</span>
            </button>
          </div>

          <button
            onClick={() => handleToggle("allOff")}
            className={`w-full mt-2 py-1.5 px-3 rounded-lg border font-bold text-center tracking-wider transition-colors ${
              flags.allOff
                ? "bg-rose-500/30 border-rose-500 text-rose-300"
                : "bg-black/40 border-white/10 text-slate-300 hover:bg-black/60"
            }`}
          >
            {flags.allOff ? "⚡ ALL-OFF ACTIVO (Línea Base Mínima)" : "PROBAR ALL-OFF (Desactivar Todo)"}
          </button>
        </div>
      </div>

      {/* Barra de Acciones Inferior */}
      <div className="p-2.5 bg-black/60 border-t border-white/10 flex items-center justify-between gap-1.5">
        <button
          onClick={handleReset}
          title="Reiniciar métricas acumuladas"
          className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={handleCopyJson}
          className="flex-1 py-1.5 px-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded border border-white/10 flex items-center justify-center gap-1.5 transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>{copied ? "¡Copiado!" : "Copiar JSON"}</span>
        </button>

        <button
          onClick={handleDownloadJson}
          className="flex-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Exportar</span>
        </button>
      </div>
    </div>
  );
};
