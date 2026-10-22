import React, { useState, useEffect } from "react";
import { AlertTriangle, FileEdit } from "lucide-react";
import { Modal } from "../../components/Modal";
import { Button } from "../../components/Button";
import { PatternInput } from "./PatternInput";
import { DiffPreview } from "./DiffPreview";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { useFileSystem } from "../../hooks/useFileSystem";
import { RenamePreview } from "../../types";

interface BatchRenamerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BatchRenamerModal: React.FC<BatchRenamerModalProps> = ({ isOpen, onClose }) => {
  const { tracks, selectedPaths, currentPath } = useLibraryStore();
  const { loadFolder } = useFileSystem();

  const [pattern, setPattern] = useState("%artist% - %title%");
  const [previews, setPreviews] = useState<RenamePreview[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const selectedTracks = selectedPaths.size > 0
    ? tracks.filter((t) => selectedPaths.has(t.path))
    : tracks;

  useEffect(() => {
    if (isOpen && selectedTracks.length > 0) {
      generatePreview(pattern);
    }
  }, [isOpen, pattern, selectedTracks.length]);

  const generatePreview = async (currentPattern: string) => {
    setIsLoading(true);
    try {
      const paths = selectedTracks.map((t) => t.path);
      const { invoke } = await import("@tauri-apps/api/core");
      const res = await invoke<RenamePreview[]>("preview_rename", { paths, pattern: currentPattern });
      setPreviews(res);
    } catch {
      // Mock preview
      const paths = selectedTracks.map((t) => t.path);
      setPreviews(
        paths.map((p) => {
          const fname = p.split(/[/\\]/).pop() || "";
          return {
            original_path: p,
            current_filename: fname,
            new_filename: `Artist - Title.mp3`,
            new_path: `${p}.new.mp3`,
            has_conflict: false,
          };
        })
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = async () => {
    setIsApplying(true);
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("execute_rename", { previews });
      onClose();
      if (currentPath) {
        await loadFolder(currentPath);
      }
    } catch (e) {
      alert(`Error al ejecutar renombrado: ${e}`);
    } finally {
      setIsApplying(false);
    }
  };

  const hasConflicts = previews.some((p) => p.has_conflict);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Renombrado Masivo por Plantilla"
      subtitle={`${selectedTracks.length} pistas en plan de cambio`}
      icon={<FileEdit className="w-5 h-5 text-emerald-400" />}
      maxWidth="4xl"
      footer={
        <div className="flex justify-between items-center w-full">
          <div className="text-xs text-studio-textMuted font-mono">
            {hasConflicts ? (
              <span className="text-rose-400 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Resuelve las colisiones antes de ejecutar.
              </span>
            ) : (
              <span className="text-slate-400">Plan validado: sin colisiones en disco.</span>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={handleApply}
              isLoading={isApplying}
              disabled={hasConflicts || previews.length === 0}
            >
              Aplicar Renombrado
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <PatternInput pattern={pattern} onChange={setPattern} />
        <div>
          <div className="text-[11px] text-studio-textMuted uppercase font-mono mb-2">
            Previsualización en Tiempo Real (Dry-run)
          </div>
          <DiffPreview previews={previews} isLoading={isLoading} />
        </div>
      </div>
    </Modal>
  );
};
