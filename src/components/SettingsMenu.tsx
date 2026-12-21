import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Download,
  Keyboard,
  Laptop,
  Loader2,
  Monitor,
  RefreshCw,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import { getVersion } from "@tauri-apps/api/app";
import type { ScreenDensityMode } from "../stores/useSettingsStore";
import {
  buscarActualizacion,
  instalarActualizacion,
  type AppUpdateInfo,
} from "../services/appUpdater";

type UpdateUiState =
  | "idle"
  | "checking"
  | "available"
  | "downloading"
  | "uptodate"
  | "installed"
  | "error";

/** Atajos del estudio de calibración que se muestran en la configuración. */
const CALIBRATION_SHORTCUTS: Array<{ keys: string; action: string }> = [
  { keys: "F2 · Ctrl+Espacio", action: "Marcar el inicio de la línea" },
  { keys: "Enter", action: "Confirmar el texto y avanzar" },
  { keys: "Espacio", action: "Reproducir / pausar" },
  { keys: "[ · ]", action: "−50 / +50 ms" },
  { keys: "Shift + [ · ]", action: "−200 / +200 ms" },
  { keys: "L", action: "Bucle del verso" },
  { keys: "Ctrl+Z · Ctrl+Y", action: "Deshacer / rehacer" },
  { keys: "Ctrl+Enter · Ctrl+S", action: "Guardar" },
  { keys: "Esc", action: "Volver / cerrar" },
];

const KBD_CLASS =
  "whitespace-nowrap rounded border border-slate-300 bg-white px-1 py-0.5 font-mono text-[9.5px] font-bold text-slate-700 shadow-sm dark:border-white/15 dark:bg-white/10 dark:text-slate-200";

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

  const [appVersion, setAppVersion] = useState("0.10.0");
  useEffect(() => {
    let active = true;
    getVersion()
      .then((version) => {
        if (active && version) setAppVersion(version);
      })
      .catch(() => {
        // Fuera de Tauri (web/tests) se conserva la versión de respaldo.
      });
    return () => {
      active = false;
    };
  }, []);

  const [updateState, setUpdateState] = useState<UpdateUiState>("idle");
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updateProgress, setUpdateProgress] = useState(0);
  const [updateMessage, setUpdateMessage] = useState("");

  const handleCheckUpdates = async () => {
    setUpdateState("checking");
    setUpdateMessage("");
    try {
      const info = await buscarActualizacion();
      if (!info) {
        setUpdateState("uptodate");
        setUpdateMessage(
          import.meta.env.DEV
            ? "La búsqueda de actualizaciones solo funciona en la versión instalada."
            : "Ya estás en la última versión."
        );
        return;
      }
      setUpdateInfo(info);
      setUpdateState("available");
    } catch (error) {
      setUpdateState("error");
      setUpdateMessage(
        error instanceof Error
          ? `No se pudo buscar: ${error.message}`
          : "No se pudo buscar actualizaciones (¿sin conexión?)."
      );
    }
  };

  const handleInstallUpdate = async () => {
    setUpdateState("downloading");
    setUpdateProgress(0);
    setUpdateMessage("");
    try {
      await instalarActualizacion((percent) => setUpdateProgress(percent));
      setUpdateState("installed");
      setUpdateMessage("Actualización instalada. La app se está reiniciando…");
    } catch (error) {
      setUpdateState("error");
      setUpdateMessage(
        error instanceof Error
          ? `No se pudo instalar: ${error.message}`
          : "No se pudo instalar la actualización."
      );
    }
  };

  const updateBusy =
    updateState === "checking" || updateState === "downloading";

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
        title="Configuración de pantalla, atajos y rendimiento"
        aria-label="Configuración"
      >
        <Settings className={`w-3.5 h-3.5 ${isOpen ? "text-emerald-500 rotate-45" : "text-slate-500 dark:text-slate-400"} transition-transform duration-200`} />
        <span className="hidden md:inline">Configuración</span>
        <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* Popover Desplegable de Configuración */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-2 w-80 sm:w-96 max-h-[min(82vh,680px)] overflow-y-auto rounded-2xl bg-white dark:bg-[#0E1318] border border-slate-200 dark:border-white/10 shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-100 origin-top-left">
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
                  Ajustes de visualización, atajos y hardware
                </div>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-white/10 font-bold">
              v{appVersion}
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

          {/* Sección: Actualizaciones de la app */}
          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-white/10 dark:bg-black/20">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Actualizaciones
              </span>
              {updateState !== "idle" && updateState !== "checking" && (
                <span
                  className={`flex items-center gap-1 text-[10px] font-bold ${
                    updateState === "error"
                      ? "text-rose-500"
                      : "text-emerald-500"
                  }`}
                >
                  {updateState === "error" ? (
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  )}
                  {updateState === "available"
                    ? `v${updateInfo?.version} disponible`
                    : updateState === "downloading"
                    ? `Instalando… ${updateProgress}%`
                    : updateState === "installed"
                    ? "Instalada"
                    : updateState === "error"
                    ? "Error"
                    : "Al día"}
                </span>
              )}
            </div>

            {updateState === "downloading" && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${updateProgress}%` }}
                />
              </div>
            )}

            {updateMessage && (
              <p className="mt-1.5 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                {updateMessage}
              </p>
            )}

            {updateState === "available" && updateInfo ? (
              <button
                type="button"
                onClick={handleInstallUpdate}
                disabled={updateBusy}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Descargar e instalar v{updateInfo.version}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCheckUpdates}
                disabled={updateBusy}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-emerald-400 hover:text-emerald-600 disabled:opacity-60 dark:border-white/15 dark:bg-black/30 dark:text-slate-200 dark:hover:border-emerald-400/60"
              >
                {updateState === "checking" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {updateState === "checking"
                  ? "Buscando actualizaciones…"
                  : "Buscar actualizaciones"}
              </button>
            )}
            <p className="mt-1.5 text-[9.5px] leading-snug text-slate-400 dark:text-slate-500">
              Al abrir la app se comprueba en silencio. Tus datos e imágenes
              subidas se conservan siempre.
            </p>
          </div>

          {/* Sección: Atajos del estudio de calibración */}
          <details className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/10 dark:bg-black/20">
            <summary className="flex cursor-pointer select-none items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
              Atajos del estudio
            </summary>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[10.5px]">
              {CALIBRATION_SHORTCUTS.map((shortcut) => (
                <React.Fragment key={shortcut.keys}>
                  <dt>
                    <kbd className={KBD_CLASS}>{shortcut.keys}</kbd>
                  </dt>
                  <dd className="text-slate-600 dark:text-slate-300">
                    {shortcut.action}
                  </dd>
                </React.Fragment>
              ))}
            </dl>
            <p className="mt-2 text-[9.5px] leading-snug text-slate-400 dark:text-slate-500">
              Se aplican con el estudio de calibración abierto. En un campo de
              texto, Espacio y los corchetes mantienen su función nativa.
            </p>
          </details>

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
