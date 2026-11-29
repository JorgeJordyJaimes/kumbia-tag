import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  ClipboardCopy,
  ClipboardPaste,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  X,
  Check,
  CheckCircle2,
  AlertTriangle,
  Image as ImageIcon,
  ScrollText,
  Zap,
  Undo2,
  Loader2,
  Disc3,
} from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { FormatBadge } from "../../components/FormatBadge";
import { SaveProgressBanner, type SaveProgressState } from "../../components/SaveProgressBanner";
import { useTauriEvent } from "../../hooks/useTauriEvent";
import { ipc, IPC_EVENTS } from "../../lib/ipc";
import { getTrackCoverBase64, setCachedCover } from "../../services/coverCache";
import type { AudioMetadata, MetadataUpdate } from "../../types";
import {
  buildBatchPasteUpdates,
  buildPasteUpdateForPair,
  DEFAULT_TAG_PASTE_OPTIONS,
  reorderItem,
  sortItemsForClipboard,
  type ClipboardSortMode,
  type CopiedTrackSnapshot,
  type TagPasteOptions,
} from "./tagClipboardUtils";
import {
  base64Size,
  formatLimitMb,
  MAX_CLIPBOARD_BYTES,
  MAX_PASTE_TARGETS,
  textSize,
} from "./clipboardLimits";

interface TagCopyPasteModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetTracks: AudioMetadata[];
}

export const TagCopyPasteModal: React.FC<TagCopyPasteModalProps> = ({
  isOpen,
  onClose,
  targetTracks,
}) => {
  const {
    copiedTagsClipboard,
    orderedVisiblePaths,
    updateTracksFromUpdates,
    updateSingleTrackCover,
    clearCopiedTagsClipboard,
  } = useLibraryStore();

  const justPastedRef = useRef(false);

  const [sourceItems, setSourceItems] = useState<CopiedTrackSnapshot[]>([]);
  const [targetItems, setTargetItems] = useState<AudioMetadata[]>([]);
  const [sourceSortMode, setSourceSortMode] = useState<ClipboardSortMode>("table");
  const [targetSortMode, setTargetSortMode] = useState<ClipboardSortMode>("table");
  const [options, setOptions] = useState<TagPasteOptions>(DEFAULT_TAG_PASTE_OPTIONS);

  const [isPasting, setIsPasting] = useState(false);
  const [isUndoing, setIsUndoing] = useState(false);
  const [saveProgress, setSaveProgress] = useState<SaveProgressState | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [undoUpdates, setUndoUpdates] = useState<MetadataUpdate[] | null>(null);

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

  // Inicializar listas ordenadas al abrir el modal
  useEffect(() => {
    if (!isOpen) {
      justPastedRef.current = false;
      return;
    }
    if (justPastedRef.current && copiedTagsClipboard.length === 0) {
      justPastedRef.current = false;
      return;
    }
    setSourceItems(copiedTagsClipboard);
    setTargetItems(
      sortItemsForClipboard(targetTracks, (t) => t, "table", orderedVisiblePaths)
    );
    setSourceSortMode("table");
    setTargetSortMode("table");
    setSuccessMessage(null);
    setUndoUpdates(null);
  }, [isOpen, copiedTagsClipboard, targetTracks, orderedVisiblePaths]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPasting && !isUndoing) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, isPasting, isUndoing]);

  const pairCount = Math.min(sourceItems.length, targetItems.length);
  const maxRows = Math.max(sourceItems.length, targetItems.length);

  const anyBlockSelected =
    options.includeBasic ||
    options.includeDj ||
    options.includeCover ||
    options.includeLyrics ||
    options.includePhonographic;

  const handleSortSources = (mode: ClipboardSortMode) => {
    setSourceSortMode(mode);
    setSourceItems((prev) =>
      sortItemsForClipboard(prev, (item) => item.metadata, mode, orderedVisiblePaths)
    );
  };

  const handleSortTargets = (mode: ClipboardSortMode) => {
    setTargetSortMode(mode);
    setTargetItems((prev) =>
      sortItemsForClipboard(prev, (item) => item, mode, orderedVisiblePaths)
    );
  };

  const toggleOption = (key: keyof TagPasteOptions) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const coverCount = useMemo(
    () => sourceItems.filter((s) => Boolean(s.coverBase64)).length,
    [sourceItems]
  );

  const handlePasteAll = async () => {
    if (pairCount === 0 || !anyBlockSelected) return;

    if (pairCount > MAX_PASTE_TARGETS) {
      alert(
        `El pegado supera el límite de ${MAX_PASTE_TARGETS} pistas destino. Reduce la selección.`
      );
      return;
    }

    setIsPasting(true);
    setSaveProgress({ current: 0, total: pairCount });

    try {
      const targetSlice = targetItems.slice(0, pairCount);
      const targetPaths = targetSlice.map((t) => t.path);

      // Respaldo previo de metadatos y carátulas del destino para permitir Deshacer completo
      const previousMetas = await ipc.tags.readTracksMetadata(targetPaths);
      const previousSnapshots: CopiedTrackSnapshot[] = [];
      let snapshotChars = 0;

      for (const t of targetSlice) {
        const meta = previousMetas.find((m) => m.path === t.path) ?? t;
        const coverBase64 = meta.has_cover
          ? t.cover_base64 ?? (await getTrackCoverBase64(t.path).catch(() => null))
          : null;

        snapshotChars += base64Size(coverBase64) + textSize(meta.lyrics);
        if (snapshotChars > MAX_CLIPBOARD_BYTES) {
          alert(
            `El respaldo de deshacer supera el límite de ${formatLimitMb(
              MAX_CLIPBOARD_BYTES
            )} (carátulas y letras). Reduce la selección.`
          );
          return;
        }

        previousSnapshots.push({ metadata: meta, coverBase64 });
      }

      const estimatedChars = sourceItems
        .slice(0, Math.min(sourceItems.length, targetSlice.length))
        .reduce(
          (sum, source) =>
            sum +
            (options.includeCover ? base64Size(source.coverBase64) : 0) +
            (options.includeLyrics ? textSize(source.metadata.lyrics) : 0),
          0
        );
      if (estimatedChars > MAX_CLIPBOARD_BYTES) {
        alert(
          `El pegado generaría más de ${formatLimitMb(
            MAX_CLIPBOARD_BYTES
          )} de carátulas/letras. Reduce la selección o desactiva la carátula.`
        );
        return;
      }

      const updates = buildBatchPasteUpdates(sourceItems, targetSlice, options);
      const payloadChars = updates.reduce(
        (sum, update) =>
          sum +
          base64Size(update.cover_bytes_base64) +
          textSize(update.lyrics),
        0
      );
      if (payloadChars > MAX_CLIPBOARD_BYTES) {
        alert(
          `El pegado generaría más de ${formatLimitMb(
            MAX_CLIPBOARD_BYTES
          )} de carátulas/letras. Reduce la selección o desactiva la carátula.`
        );
        return;
      }

      const report = await ipc.tags.saveTracksMetadata(updates);

      if (report && report.failed > 0) {
        const errLines = report.errors
          .slice(0, 5)
          .map((e) => `• ${e.path.split(/[\\/]/).pop()}: ${e.error}`)
          .join("\n");
        alert(`Atención: ${report.failed} de ${updates.length} archivo(s) fallaron:\n\n${errLines}`);
      }

      const failedPaths = new Set(report?.errors?.map((e) => e.path) || []);
      const successfulUpdates = updates.filter((u) => !failedPaths.has(u.path));

      if (successfulUpdates.length > 0) {
        updateTracksFromUpdates(successfulUpdates);

        const playerStore = usePlayerStore.getState();
        successfulUpdates.forEach((u) => {
          if (u.cover_bytes_base64 !== undefined) {
            const val = u.cover_bytes_base64 === "REMOVE" ? null : u.cover_bytes_base64;
            setCachedCover(u.path, val);
            updateSingleTrackCover(u.path, val);
          }
          playerStore.syncTrackMetadata(u);
        });

        const revertList: MetadataUpdate[] = previousSnapshots
          .filter((snap) => !failedPaths.has(snap.metadata.path))
          .map((snap) =>
            buildPasteUpdateForPair(snap, snap.metadata.path, {
              ...options,
              clearEmptyFields: true,
            })
          );
        setUndoUpdates(revertList);

        setSuccessMessage(
          `¡Listo! Se pegaron todas las etiquetas en orden sobre ${successfulUpdates.length} pista(s) destino.`
        );

        // El portapapeles es de un solo uso: tras pegar con éxito se vacía para
        // evitar que un segundo clic sobrescriba archivos equivocados.
        justPastedRef.current = true;
        setSourceItems([]);
        clearCopiedTagsClipboard();
      }
    } catch (err) {
      console.error("Error al pegar etiquetas en orden:", err);
      alert(`Error al pegar etiquetas: ${err}`);
    } finally {
      setIsPasting(false);
      setSaveProgress(null);
    }
  };

  const handleUndoPaste = async () => {
    if (!undoUpdates || undoUpdates.length === 0) return;

    setIsUndoing(true);
    setSaveProgress({ current: 0, total: undoUpdates.length });
    try {
      const report = await ipc.tags.saveTracksMetadata(undoUpdates);
      const failedPaths = new Set(report?.errors?.map((e) => e.path) || []);
      const ok = undoUpdates.filter((u) => !failedPaths.has(u.path));

      updateTracksFromUpdates(ok);
      ok.forEach((u) => {
        if (u.cover_bytes_base64 !== undefined) {
          const val = u.cover_bytes_base64 === "REMOVE" ? null : u.cover_bytes_base64;
          setCachedCover(u.path, val);
          updateSingleTrackCover(u.path, val);
        }
        usePlayerStore.getState().syncTrackMetadata(u);
      });

      setUndoUpdates(null);
      setSuccessMessage(`Se revirtió el pegado en ${ok.length} pista(s) a su estado anterior.`);
    } catch (err) {
      console.error("Error al deshacer pegado:", err);
      alert(`Error al deshacer pegado: ${err}`);
    } finally {
      setIsUndoing(false);
      setSaveProgress(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 dark:bg-black/80 backdrop-blur-sm p-4 animate-fade-in select-none"
      onClick={() => {
        if (!isPasting && !isUndoing) onClose();
      }}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] bg-white dark:bg-[#070a0e] rounded-xl border border-slate-200 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden text-xs text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= HEADER ================= */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-[#0B0F12] border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/35 flex items-center justify-center text-sky-400">
              <ClipboardPaste className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                Pegar Etiquetas en Orden (Migración MP3 → FLAC / WAV)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Empareja cada pista copiada con su archivo nuevo 1 a 1, incluyendo carátula, letras, DJ y campos fonográficos.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {undoUpdates && undoUpdates.length > 0 && (
              <button
                type="button"
                onClick={handleUndoPaste}
                disabled={isUndoing || isPasting}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs bg-amber-950/80 hover:bg-amber-900 border border-amber-500/40 text-amber-200 transition active:translate-y-[1px]"
              >
                <Undo2 className={`w-3.5 h-3.5 ${isUndoing ? "animate-spin" : ""}`} />
                <span>{isUndoing ? "Revirtiendo..." : "Deshacer pegado"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              disabled={isPasting || isUndoing}
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.08] transition disabled:opacity-40"
              title="Cerrar (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ================= OPCIONES DE BLOQUES A PEGAR ================= */}
        <div className="px-5 py-2.5 bg-slate-100/70 dark:bg-[#090d12] border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
              Copiar bloques:
            </span>
            {(
              [
                ["includeBasic", "Básicos (Título, Artista, Álbum...)"],
                ["includeDj", "DJ (BPM, Key, Energía)"],
                ["includeCover", `Carátula / Foto (${coverCount})`],
                ["includeLyrics", "Letras"],
                ["includePhonographic", "Catalogación Kumbia Sound"],
              ] as Array<[keyof TagPasteOptions, string]>
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300 font-medium"
              >
                <input
                  type="checkbox"
                  checked={options[key]}
                  onChange={() => toggleOption(key)}
                  className="rounded border-slate-300 text-emerald-500 focus:ring-0 cursor-pointer"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <label
            className="flex items-center gap-1.5 cursor-pointer text-[11px] font-mono text-amber-600 dark:text-amber-300"
            title="Si una etiqueta está vacía en el origen (ej. MP3), la limpia también en el archivo destino"
          >
            <input
              type="checkbox"
              checked={options.clearEmptyFields}
              onChange={() => toggleOption("clearEmptyFields")}
              className="rounded border-slate-300 text-amber-500 focus:ring-0 cursor-pointer"
            />
            <span>Limpiar vacíos en destino</span>
          </label>
        </div>

        {/* Barra de progreso en vivo (actual / total / %) */}
        <SaveProgressBanner
          progress={saveProgress}
          label={isUndoing ? "Revirtiendo etiquetas al estado previo" : "Copiando etiquetas en orden"}
          accent="sky"
        />

        {successMessage && (
          <div className="px-5 py-2 bg-emerald-950/80 border-b border-emerald-500/40 text-emerald-300 flex items-center gap-2 font-mono text-xs animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {sourceItems.length !== targetItems.length && (
          <div className="px-5 py-2 bg-amber-500/10 border-b border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-center gap-2 font-mono text-[11px]">
            <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
            <span>
              Diferencia de cantidad: tienes <strong>{sourceItems.length}</strong> etiqueta(s) copiada(s) y{" "}
              <strong>{targetItems.length}</strong> pista(s) destino seleccionada(s). Se emparejarán las primeras{" "}
              <strong>{pairCount}</strong> en orden.
            </span>
          </div>
        )}

        {/* ================= CONTROLES DE ORDENAMIENTO DE COLUMNAS ================= */}
        <div className="px-5 py-2 bg-slate-50 dark:bg-[#0B0F12]/80 border-b border-slate-200 dark:border-white/[0.06] grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
              <ClipboardCopy className="w-3.5 h-3.5" />
              <span>Origen Copiado ({sourceItems.length})</span>
            </span>
            <div className="flex items-center gap-1 font-mono text-[10px]">
              <span className="text-slate-400">Orden:</span>
              {(
                [
                  ["table", "Tabla"],
                  ["filename", "Archivo"],
                  ["track_number", "Pista #"],
                ] as Array<[ClipboardSortMode, string]>
              ).map(([mode, lbl]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleSortSources(mode)}
                  className={`px-2 py-0.5 rounded border transition ${
                    sourceSortMode === mode
                      ? "bg-sky-500/20 border-sky-500/50 text-sky-600 dark:text-sky-300 font-bold"
                      : "bg-white dark:bg-black/30 border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <Disc3 className="w-3.5 h-3.5" />
              <span>Destino Seleccionado ({targetItems.length})</span>
            </span>
            <div className="flex items-center gap-1 font-mono text-[10px]">
              <span className="text-slate-400">Orden:</span>
              {(
                [
                  ["table", "Tabla"],
                  ["filename", "Archivo"],
                  ["track_number", "Pista #"],
                ] as Array<[ClipboardSortMode, string]>
              ).map(([mode, lbl]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleSortTargets(mode)}
                  className={`px-2 py-0.5 rounded border transition ${
                    targetSortMode === mode
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-600 dark:text-emerald-300 font-bold"
                      : "bg-white dark:bg-black/30 border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ================= TABLA DE EMPAREJAMIENTO 1 A 1 ================= */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-slate-100/40 dark:bg-transparent">
          {Array.from({ length: maxRows }).map((_, idx) => {
            const src = sourceItems[idx];
            const dst = targetItems[idx];
            const isPaired = Boolean(src && dst);

            return (
              <div
                key={`${src?.metadata.path ?? "empty-s"}-${dst?.path ?? "empty-d"}-${idx}`}
                className={`grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-2.5 p-2.5 rounded-xl border transition ${
                  isPaired
                    ? "bg-white dark:bg-[#0B0F12] border-slate-200 dark:border-white/[0.08] shadow-sm"
                    : "bg-slate-100/70 dark:bg-black/30 border-dashed border-slate-300 dark:border-white/10 opacity-60"
                }`}
              >
                {/* Celda Origen */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-sky-500/15 text-sky-500 border border-sky-500/35 flex items-center justify-center font-mono font-bold text-[10px] flex-shrink-0">
                    {idx + 1}
                  </span>

                  {src ? (
                    <>
                      {src.coverBase64 ? (
                        <img
                          src={`data:image/jpeg;base64,${src.coverBase64}`}
                          alt="Portada"
                          className="w-9 h-9 rounded object-cover border border-white/15 flex-shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-400 flex-shrink-0">
                          <ImageIcon className="w-4 h-4 opacity-50" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <FormatBadge format={src.metadata.format} size="xs" />
                          <span className="font-bold text-slate-900 dark:text-white truncate">
                            {src.metadata.title || src.metadata.filename}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 font-mono mt-0.5 truncate">
                          <span className="truncate">{src.metadata.filename}</span>
                          {src.metadata.track_number && (
                            <span className="text-sky-500 font-semibold">
                              #{src.metadata.track_number}
                            </span>
                          )}
                          {src.metadata.bpm && (
                            <span className="text-amber-500">{src.metadata.bpm.toFixed(1)}</span>
                          )}
                          {src.metadata.initial_key && (
                            <span className="text-sky-400">{src.metadata.initial_key}</span>
                          )}
                          {src.metadata.energy_level && (
                            <span className="inline-flex items-center gap-0.5 text-emerald-400">
                              <Zap className="w-2.5 h-2.5" />
                              {src.metadata.energy_level}
                            </span>
                          )}
                          {(src.metadata.has_lyrics || src.metadata.lyrics) && (
                            <span className="inline-flex items-center gap-0.5 text-sky-400">
                              <ScrollText className="w-2.5 h-2.5" />
                              LRC
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-0.5 flex-shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0 || isPasting}
                          onClick={() => setSourceItems((p) => reorderItem(p, idx, idx - 1))}
                          className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-white/10 text-slate-400 hover:text-sky-400 disabled:opacity-20"
                          title="Subir origen"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx >= sourceItems.length - 1 || isPasting}
                          onClick={() => setSourceItems((p) => reorderItem(p, idx, idx + 1))}
                          className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-white/10 text-slate-400 hover:text-sky-400 disabled:opacity-20"
                          title="Bajar origen"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <span className="text-slate-400 italic font-mono text-[11px]">
                      (Sin pista origen para emparejar)
                    </span>
                  )}
                </div>

                {/* Flecha central */}
                <div className="hidden md:flex items-center justify-center px-1">
                  <ArrowRight
                    className={`w-4 h-4 ${isPaired ? "text-emerald-500" : "text-slate-400 opacity-40"}`}
                  />
                </div>

                {/* Celda Destino */}
                <div className="flex items-center justify-between gap-2 min-w-0">
                  {dst ? (
                    <>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <FormatBadge format={dst.format} size="xs" />
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {dst.filename}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-slate-500 truncate mt-0.5">
                          {dst.title ? `Actual: ${dst.title}` : "Sin título previo"}
                        </div>
                      </div>

                      <div className="flex flex-col gap-0.5 flex-shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0 || isPasting}
                          onClick={() => setTargetItems((p) => reorderItem(p, idx, idx - 1))}
                          className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-white/10 text-slate-400 hover:text-emerald-400 disabled:opacity-20"
                          title="Subir destino"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx >= targetItems.length - 1 || isPasting}
                          onClick={() => setTargetItems((p) => reorderItem(p, idx, idx + 1))}
                          className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-white/10 text-slate-400 hover:text-emerald-400 disabled:opacity-20"
                          title="Bajar destino"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <span className="text-slate-400 italic font-mono text-[11px]">
                      (Sin archivo destino en esta posición)
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* ================= FOOTER ================= */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-[#0B0F12] border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3">
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Se escribirán <strong>{pairCount}</strong> pista(s) destino directamente en disco.
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPasting || isUndoing}
              className="px-3.5 py-1.5 rounded-md bg-slate-200 hover:bg-slate-300 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-slate-800 dark:text-white font-medium transition disabled:opacity-40"
            >
              Cerrar
            </button>

            <button
              type="button"
              onClick={handlePasteAll}
              disabled={pairCount === 0 || !anyBlockSelected || isPasting || isUndoing}
              className="px-4 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1.5 shadow-[0_2px_10px_rgba(16,185,129,0.35)] transition active:translate-y-[1px] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isPasting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>
                {isPasting
                  ? "Pegando etiquetas..."
                  : `Pegar Etiquetas en Orden (${pairCount} pistas)`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
