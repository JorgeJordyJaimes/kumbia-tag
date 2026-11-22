import React from "react";
import { ChevronDown, Laptop, Monitor, Settings, SlidersHorizontal } from "lucide-react";
import type { ScreenDensityMode } from "../stores/useSettingsStore";

interface SettingsMenuProps {
  containerRef: React.RefObject<HTMLDivElement>;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  densityMode: ScreenDensityMode;
  onRequestDensityChange: (mode: ScreenDensityMode) => void;
}

/**
 * Popover de configuración de pantalla y densidad.
 * Extraído de HeaderToolbar para aislar su estado y maquetación.
 */
export const SettingsMenu: React.FC<SettingsMenuProps> = ({
  containerRef,
  isOpen,
  onToggle,
  onClose,
  densityMode,
  onRequestDensityChange,
}) => {
  const selectDensity = (mode: ScreenDensityMode) => {
    if (densityMode !== mode) {
      onRequestDensityChange(mode);
    }
    onClose();
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={onToggle}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition active:translate-y-[1px] shadow-sm ${
          isOpen
            ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-600 dark:text-emerald-300 font-bold"
            : "bg-white dark:bg-[#0B0F12] border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/25"
        }`}
        title="Configuración de pantalla, densidad y rendimiento"
        aria-label="Configuración"
      >
        <Settings className={`w-3.5 h-3.5 ${isOpen ? "text-emerald-500 rotate-45" : "text-slate-500 dark:text-slate-400"} transition-transform duration-200`} />
        <span className="hidden md:inline">Configuración</span>
        <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* Popover Desplegable de Configuración */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#0E1318] border border-slate-200 dark:border-white/10 shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-100">
          {/* Cabecera del Menú */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="font-bold text-xs text-slate-900 dark:text-white">
                  Configuración
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Ajustes de visualización y hardware
                </div>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-white/10 font-bold">
              v0.3.0
            </span>
          </div>

          {/* Sección: Pantalla y Rendimiento */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Perfil de Pantalla
              </span>
              <span className="text-[10px] font-mono text-emerald-500 font-bold">
                {densityMode === "laptop" ? "Laptop activo" : "Monitor activo"}
              </span>
            </div>

            {/* Tarjeta Opción Laptop */}
            <button
              type="button"
              onClick={() => selectDensity("laptop")}
              className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                densityMode === "laptop"
                  ? "bg-emerald-500/10 border-emerald-500/50 shadow-sm"
                  : "bg-slate-50 dark:bg-black/30 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"
              }`}
            >
              <div className={`mt-0.5 p-2 rounded-lg ${densityMode === "laptop" ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-200 dark:bg-white/5 text-slate-400"}`}>
                <Laptop className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    Modo Laptop
                    {densityMode === "laptop" && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    )}
                  </span>
                  <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-semibold">
                    60 FPS • Reducido
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                  Aplica todas las reducciones para optimizar la experiencia en pantallas portátiles (13"–15"). Desactiva filtros pesados, reduce consumo GPU y calibra la escala.
                </p>
              </div>
            </button>

            {/* Tarjeta Opción Monitor */}
            <button
              type="button"
              onClick={() => selectDensity("monitor")}
              className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                densityMode === "monitor"
                  ? "bg-emerald-500/10 border-emerald-500/50 shadow-sm"
                  : "bg-slate-50 dark:bg-black/30 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"
              }`}
            >
              <div className={`mt-0.5 p-2 rounded-lg ${densityMode === "monitor" ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-200 dark:bg-white/5 text-slate-400"}`}>
                <Monitor className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    Modo Monitor
                    {densityMode === "monitor" && (
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                    )}
                  </span>
                  <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-600 dark:text-sky-400 font-semibold">
                    Full HD / 4K
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                  Escala amplia y holgada con efectos visuales completos y tipografías grandes para monitores de escritorio externos de 24" en adelante.
                </p>
              </div>
            </button>
          </div>

          {/* Pie de Nota Informativa */}
          <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400">
            <span>⚠️ Requiere reinicio al alternar</span>
            <span className="text-slate-400 dark:text-slate-600">Más opciones pronto</span>
          </div>
        </div>
      )}
    </div>
  );
};
