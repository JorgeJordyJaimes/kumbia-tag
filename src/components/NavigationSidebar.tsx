import React, { useState } from "react";
import { FolderOpen, Music, HardDrive, Filter, Search, Disc3, RefreshCw } from "lucide-react";
import { useLibraryStore } from "../stores/useLibraryStore";
import { useFileSystem } from "../hooks/useFileSystem";
import { AudioFormatFilter } from "../types";
import { Button } from "./Button";

export const NavigationSidebar: React.FC = () => {
  const {
    currentPath,
    formatFilter,
    setFormatFilter,
    searchQuery,
    setSearchQuery,
    tracks,
    selectedPaths,
    isLoading,
  } = useLibraryStore();

  const { loadFolder, pickFolder } = useFileSystem();
  const [manualPath, setManualPath] = useState("");

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualPath.trim()) {
      loadFolder(manualPath.trim());
      setManualPath("");
    }
  };

  const formats: AudioFormatFilter[] = ["TODOS", "MP3", "FLAC", "M4A"];

  return (
    <aside className="w-72 bg-studio-card border-r border-studio-border flex flex-col h-full select-none text-sm">
      {/* Header */}
      <div className="p-4 border-b border-studio-border flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-sm">
            <Disc3 className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight text-white flex items-center gap-1.5">
              Kumbia<span className="text-emerald-400">Tag</span>
            </h1>
            <p className="text-[10px] text-studio-textMuted uppercase tracking-wider font-mono">MATA Audio v2</p>
          </div>
        </div>
        <button
          onClick={() => currentPath && loadFolder(currentPath)}
          disabled={!currentPath || isLoading}
          title="Recargar carpeta"
          className="p-1.5 text-studio-textMuted hover:text-white rounded hover:bg-studio-hover disabled:opacity-30 transition"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-emerald-400" : ""}`} />
        </button>
      </div>

      {/* Folder Picker Action */}
      <div className="p-3 border-b border-studio-border flex flex-col gap-2">
        <Button
          variant="primary"
          onClick={pickFolder}
          isLoading={isLoading}
          icon={<FolderOpen className="w-4 h-4" />}
          className="w-full text-xs font-semibold py-2"
        >
          Examinar Carpeta...
        </Button>

        {/* Manual path form */}
        <form onSubmit={handleManualSubmit} className="flex gap-1">
          <input
            type="text"
            value={manualPath}
            onChange={(e) => setManualPath(e.target.value)}
            placeholder="O escribe ruta..."
            className="flex-1 bg-studio-bg border border-studio-border px-2 py-1 rounded text-xs text-studio-text focus:outline-none focus:border-emerald-500 transition"
          />
          <button
            type="submit"
            className="px-2 py-1 bg-studio-hover border border-studio-border text-xs rounded hover:text-white transition"
          >
            Ir
          </button>
        </form>
      </div>

      {/* Current Directory Info */}
      <div className="px-3 py-2 bg-studio-bg/50 border-b border-studio-border text-xs">
        <div className="text-studio-textMuted text-[10px] uppercase font-mono mb-0.5">Ruta de Trabajo:</div>
        <div className="truncate font-mono text-[11px] text-studio-text" title={currentPath || "Ninguna seleccionada"}>
          {currentPath || "Selecciona una carpeta"}
        </div>
      </div>

      {/* Quick Search */}
      <div className="p-3 border-b border-studio-border">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-studio-textMuted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar pista, artista, BPM..."
            className="w-full bg-studio-bg border border-studio-border pl-8 pr-3 py-1.5 rounded text-xs text-studio-text focus:outline-none focus:border-emerald-500 transition"
          />
        </div>
      </div>

      {/* Format Filter */}
      <div className="p-3 border-b border-studio-border">
        <div className="flex items-center gap-1 text-[11px] text-studio-textMuted uppercase font-mono mb-2">
          <Filter className="w-3 h-3" />
          <span>Filtro por Formato</span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          {formats.map((fmt) => (
            <button
              key={fmt}
              onClick={() => setFormatFilter(fmt)}
              className={`py-1 px-2 rounded text-xs font-mono transition text-center ${
                formatFilter === fmt
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-semibold"
                  : "bg-studio-bg/60 text-studio-textMuted hover:bg-studio-hover border border-transparent"
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {/* Shortcuts */}
      <div className="flex-1 p-3 overflow-y-auto">
        <div className="text-[11px] text-studio-textMuted uppercase font-mono mb-2 flex items-center gap-1">
          <HardDrive className="w-3 h-3" />
          <span>Accesos Rápidos</span>
        </div>
        <div className="space-y-1">
          <button
            onClick={() => loadFolder("C:\\Users\\CACTU\\Music")}
            className="w-full text-left px-2 py-1.5 rounded text-xs text-studio-textMuted hover:text-white hover:bg-studio-hover flex items-center gap-2 transition"
          >
            <Music className="w-3.5 h-3.5 text-sky-400" />
            <span>Música Personal</span>
          </button>
          <button
            onClick={() => loadFolder("C:\\Users\\CACTU\\Downloads")}
            className="w-full text-left px-2 py-1.5 rounded text-xs text-studio-textMuted hover:text-white hover:bg-studio-hover flex items-center gap-2 transition"
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>Descargas</span>
          </button>
        </div>
      </div>

      {/* Footer stats */}
      <div className="p-3 bg-studio-bg border-t border-studio-border text-xs flex justify-between items-center text-studio-textMuted font-mono">
        <div>Total: <span className="text-white font-bold">{tracks.length}</span></div>
        <div>Sel: <span className="text-emerald-400 font-bold">{selectedPaths.size}</span></div>
      </div>
    </aside>
  );
};
