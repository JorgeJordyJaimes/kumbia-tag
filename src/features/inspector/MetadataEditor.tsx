import React, { useState, useEffect } from "react";
import { Layers, Music2, Save, Tag, Loader2 } from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { MetadataUpdate, AudioMetadata, BatchOperationReport } from "../../types";
import { CoverArtDropzone, DistinctCoverItem } from "./CoverArtDropzone";
import { FormatBadge } from "../../components/FormatBadge";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { setCachedCover, getTrackCoverBase64 } from "../../services/coverCache";
import { useTauriEvent } from "../../hooks/useTauriEvent";

function getCommonValue<T>(
  tracks: AudioMetadata[],
  getter: (t: AudioMetadata) => T | undefined | null
): string {
  if (tracks.length === 0) return "";
  const first = getter(tracks[0]);
  if (first === undefined || first === null || first === "") return "";
  const allMatch = tracks.every((t) => getter(t) === first);
  return allMatch ? String(first) : "";
}

export const MetadataEditor: React.FC = () => {
  const { tracks, selectedPaths, updateTracksFromUpdates, updateSingleTrackCover } = useLibraryStore();
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingCover, setIsSavingCover] = useState(false);
  const [saveProgress, setSaveProgress] = useState<{ current: number; total: number } | null>(null);

  const selectedTracks = tracks.filter((t) => selectedPaths.has(t.path));
  const isSingle = selectedTracks.length === 1;
  const isMultiple = selectedTracks.length > 1;
  const current = isSingle ? selectedTracks[0] : null;

  // Form state
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [albumArtist, setAlbumArtist] = useState("");
  const [year, setYear] = useState<string>("");
  const [genre, setGenre] = useState("");
  const [trackNumber, setTrackNumber] = useState<string>("");
  const [totalTracks, setTotalTracks] = useState<string>("");
  const [comment, setComment] = useState("");
  const [catalogNumber, setCatalogNumber] = useState("");
  const [bpm, setBpm] = useState<string>("");
  const [initialKey, setInitialKey] = useState("");
  const [composer, setComposer] = useState("");
  const [conductor, setConductor] = useState("");
  const [publisher, setPublisher] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [coverBase64, setCoverBase64] = useState<string | null>(null);
  const [distinctCovers, setDistinctCovers] = useState<DistinctCoverItem[]>([]);
  const [isLoadingCovers, setIsLoadingCovers] = useState(false);
  const [isCoverModified, setIsCoverModified] = useState(false);

  // Escuchar eventos en vivo del backend para mostrar el progreso de guardado
  useTauriEvent<{ current: number; total: number; path: string }>(
    "save-metadata-progress",
    (payload) => {
      setSaveProgress({ current: payload.current, total: payload.total });
    }
  );

  const selectionKey = selectedTracks.map((t) => t.path).sort().join("|");

  useEffect(() => {
    setIsCoverModified(false);

    if (isSingle && current) {
      setDistinctCovers([]);
      setIsLoadingCovers(false);

      setTitle(current.title || "");
      setArtist(current.artist || "");
      setAlbum(current.album || "");
      setAlbumArtist(current.album_artist || "");
      setYear(current.year ? current.year.toString() : "");
      setGenre(current.genre || "");
      setTrackNumber(current.track_number ? current.track_number.toString() : "");
      setTotalTracks(current.total_tracks ? current.total_tracks.toString() : "");
      setComment(current.comment || "");
      setCatalogNumber(current.catalog_number || "");
      setBpm(current.bpm ? current.bpm.toFixed(1) : "");
      setInitialKey(current.initial_key || "");
      setComposer(current.composer || "");
      setConductor(current.conductor || "");
      setPublisher(current.publisher || "");
      setLyrics(current.lyrics || "");

      // D1: Si la pista tiene letras pero se omitieron en la carga masiva, cargarlas bajo demanda
      if (current.has_lyrics && !current.lyrics) {
        let cancelledLyrics = false;
        (async () => {
          try {
            const { invoke } = await import("@tauri-apps/api/core");
            const res = await invoke<any[]>("read_tracks_metadata", { paths: [current.path] });
            if (!cancelledLyrics && res && res[0] && res[0].lyrics) {
              setLyrics(res[0].lyrics);
              current.lyrics = res[0].lyrics;
            }
          } catch {}
        })();
      }

      if (current.cover_base64) {
        setCoverBase64(current.cover_base64);
      } else if (current.has_cover) {
        setCoverBase64(null);
        let cancelled = false;
        (async () => {
          try {
            const b64 = await getTrackCoverBase64(current.path);
            if (!cancelled && b64) {
              setCoverBase64(b64);
              updateSingleTrackCover(current.path, b64);
            }
          } catch {}
        })();
        return () => {
          cancelled = true;
        };
      } else {
        setCoverBase64(null);
      }
    } else if (isMultiple) {
      // In batch editing, pre-fill common values across all selected files
      setTitle(""); // Title is track-specific
      setArtist(getCommonValue(selectedTracks, (t) => t.artist));
      setAlbum(getCommonValue(selectedTracks, (t) => t.album));
      setAlbumArtist(getCommonValue(selectedTracks, (t) => t.album_artist));
      setYear(getCommonValue(selectedTracks, (t) => t.year));
      setGenre(getCommonValue(selectedTracks, (t) => t.genre));
      setTrackNumber("");
      setTotalTracks(getCommonValue(selectedTracks, (t) => t.total_tracks));
      setComment(getCommonValue(selectedTracks, (t) => t.comment));
      setCatalogNumber(getCommonValue(selectedTracks, (t) => t.catalog_number));
      setBpm(getCommonValue(selectedTracks, (t) => (t.bpm ? t.bpm.toFixed(1) : "")));
      setInitialKey(getCommonValue(selectedTracks, (t) => t.initial_key));
      setComposer(getCommonValue(selectedTracks, (t) => t.composer));
      setConductor(getCommonValue(selectedTracks, (t) => t.conductor));
      setPublisher(getCommonValue(selectedTracks, (t) => t.publisher));
      setLyrics(getCommonValue(selectedTracks, (t) => t.lyrics));

      const tracksWithCover = selectedTracks.filter((t) => t.has_cover);
      if (tracksWithCover.length === 0) {
        setCoverBase64(null);
        setDistinctCovers([]);
        setIsLoadingCovers(false);
      } else {
        setCoverBase64(null);
        setDistinctCovers([]);
        setIsLoadingCovers(true);
        let cancelled = false;

        (async () => {
          try {
            const sample = tracksWithCover.slice(0, 50);
            const results = await Promise.all(
              sample.map(async (t) => {
                if (t.cover_base64) return { base64: t.cover_base64, path: t.path };
                const b64 = await getTrackCoverBase64(t.path);
                return { base64: b64, path: t.path };
              })
            );

            if (cancelled) return;

            const map = new Map<string, { base64: string; count: number; samplePath: string }>();
            for (const item of results) {
              if (!item.base64) continue;
              const sig = item.base64.length > 200
                ? `${item.base64.length}_${item.base64.slice(0, 80)}_${item.base64.slice(-80)}`
                : item.base64;
              const existing = map.get(sig);
              if (existing) {
                existing.count++;
              } else {
                map.set(sig, { base64: item.base64, count: 1, samplePath: item.path });
              }
            }

            const unique = Array.from(map.values()).map((v, i) => ({
              id: `distinct-${i}`,
              base64: v.base64,
              trackCount: v.count,
              samplePath: v.samplePath,
            }));

            setDistinctCovers(unique);

            if (unique.length === 1) {
              // Todas las pistas con carátula comparten exactamente la misma
              setCoverBase64(unique[0].base64);
            } else {
              // Existen diferentes carátulas -> Modo Diggin'
              setCoverBase64(null);
            }
          } catch (err) {
            console.error("Error al cargar carátulas en lote:", err);
          } finally {
            if (!cancelled) setIsLoadingCovers(false);
          }
        })();

        return () => {
          cancelled = true;
        };
      }
    } else {
      setCoverBase64(null);
      setDistinctCovers([]);
      setIsLoadingCovers(false);
    }
  }, [selectionKey, current?.has_cover, current?.cover_base64, current?.bpm, current?.initial_key]);

  // Guardado independiente exclusivo para la carátula
  const handleSaveCoverOnly = async () => {
    if (selectedTracks.length === 0) return;

    setIsSavingCover(true);
    try {
      const updates: MetadataUpdate[] = selectedTracks.map((track) => ({
        path: track.path,
        cover_bytes_base64: coverBase64 || "REMOVE",
      }));

      const { invoke } = await import("@tauri-apps/api/core");
      const report = await invoke<BatchOperationReport>("save_tracks_metadata", { updates });

      if (report && report.failed > 0) {
        console.error("Errores al guardar carátula:", report.errors);
        alert(`Atención: Hubo problemas al guardar la carátula en ${report.failed} archivo(s).`);
      }

      const failedPaths = new Set(report?.errors?.map((e) => e.path) || []);
      const successfulUpdates = updates.filter((u) => !failedPaths.has(u.path));

      updateTracksFromUpdates(successfulUpdates);

      // Actualizar caché de carátulas para las pistas modificadas
      successfulUpdates.forEach((u) => {
        const val = u.cover_bytes_base64 === "REMOVE" ? null : u.cover_bytes_base64 || null;
        setCachedCover(u.path, val);
        updateSingleTrackCover(u.path, val);
      });

      setIsCoverModified(false);
      if (coverBase64) {
        setDistinctCovers([
          {
            id: "distinct-saved",
            base64: coverBase64,
            trackCount: selectedTracks.length,
            samplePath: selectedTracks[0]?.path || "",
          },
        ]);
      } else {
        setDistinctCovers([]);
      }
    } catch (err) {
      console.error("Error al guardar carátula:", err);
      alert(`Error al guardar carátula: ${err}`);
    } finally {
      setIsSavingCover(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedTracks.length === 0) return;

    const updates: MetadataUpdate[] = selectedTracks.map((track) => {
      const update: MetadataUpdate = {
        path: track.path,
      };

      if (isSingle) {
        update.title = title || undefined;
        update.artist = artist || undefined;
        update.album = album || undefined;
        update.album_artist = albumArtist || undefined;
        update.year = year ? parseInt(year, 10) : undefined;
        update.genre = genre || undefined;
        update.track_number = trackNumber ? parseInt(trackNumber, 10) : undefined;
        update.total_tracks = totalTracks ? parseInt(totalTracks, 10) : undefined;
        update.comment = comment || undefined;
        update.catalog_number = catalogNumber || undefined;
        update.composer = composer || undefined;
        update.conductor = conductor || undefined;
        update.publisher = publisher || undefined;
        update.bpm = bpm.trim() ? parseFloat(bpm) : (track.bpm ?? undefined);
        update.initial_key = initialKey.trim() ? initialKey.trim() : (track.initial_key ?? undefined);
        update.lyrics = lyrics !== undefined ? lyrics : undefined;
        if (isCoverModified) {
          update.cover_bytes_base64 = coverBase64 || "REMOVE";
        }
      } else {
        // Multi-track batch updates: apply non-empty fields
        if (artist.trim()) update.artist = artist.trim();
        if (album.trim()) update.album = album.trim();
        if (albumArtist.trim()) update.album_artist = albumArtist.trim();
        if (year.trim()) update.year = parseInt(year, 10);
        if (genre.trim()) update.genre = genre.trim();
        if (totalTracks.trim()) update.total_tracks = parseInt(totalTracks, 10);
        if (comment.trim()) update.comment = comment.trim();
        if (catalogNumber.trim()) update.catalog_number = catalogNumber.trim();
        if (composer.trim()) update.composer = composer.trim();
        if (conductor.trim()) update.conductor = conductor.trim();
        if (publisher.trim()) update.publisher = publisher.trim();
        if (bpm.trim()) {
          update.bpm = parseFloat(bpm);
        } else if (track.bpm !== undefined && track.bpm !== null) {
          update.bpm = track.bpm;
        }
        if (initialKey.trim()) {
          update.initial_key = initialKey.trim();
        } else if (track.initial_key) {
          update.initial_key = track.initial_key;
        }
        if (lyrics.trim()) update.lyrics = lyrics.trim();
        if (isCoverModified) {
          update.cover_bytes_base64 = coverBase64 || "REMOVE";
        }
      }

      return update;
    });

    setIsSaving(true);
    setSaveProgress({ current: 0, total: updates.length });

    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const report = await invoke<BatchOperationReport>("save_tracks_metadata", { updates });

      if (report && report.failed > 0) {
        console.error("Errores al guardar metadatos en archivos físicos:", report.errors);
        alert(
          `Atención: Hubo problemas al guardar ${report.failed} archivo(s):\n\n` +
          report.errors
            .map((err) => `• ${err.path.split(/[\\/]/).pop()}: ${err.error}`)
            .join("\n")
        );
      }

      const failedPaths = new Set(report?.errors?.map((e) => e.path) || []);
      const successfulUpdates = updates.filter((u) => !failedPaths.has(u.path));

      updateTracksFromUpdates(successfulUpdates);

      // Actualizar caché de carátulas para las pistas guardadas con éxito
      successfulUpdates.forEach((u) => {
        if (u.cover_bytes_base64 !== undefined) {
          const val = u.cover_bytes_base64 === "REMOVE" ? null : u.cover_bytes_base64;
          setCachedCover(u.path, val);
          updateSingleTrackCover(u.path, val);
        }
      });

      setIsCoverModified(false);
    } catch (err) {
      console.error("Error al invocar save_tracks_metadata:", err);
      alert(`Error al guardar metadatos: ${err}`);
    } finally {
      setIsSaving(false);
      setSaveProgress(null);
    }
  };

  if (selectedTracks.length === 0) {
    return (
      <aside className="w-80 min-w-[320px] max-w-[320px] flex-shrink-0 bg-white dark:bg-[#0B0F12] border-l border-slate-200 dark:border-white/[0.08] p-6 flex flex-col items-center justify-center text-center text-slate-500 text-xs select-none">
        <div className="w-12 h-12 rounded-md bg-[#050505] border border-white/10 flex items-center justify-center mb-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
          <Music2 className="w-6 h-6 text-slate-600" />
        </div>
        <p className="font-semibold text-slate-300 text-sm">Sin Selección</p>
        <p className="text-[11px] mt-1 text-slate-500 max-w-[200px]">
          Selecciona una o más pistas en la tabla para inspeccionar y editar sus metadatos.
        </p>
      </aside>
    );
  }

  // Comprobación de estados sucios (Dirty States)
  const isDirtyTrackNumber = isSingle && current ? trackNumber !== (current.track_number ? current.track_number.toString() : "") : false;
  const isDirtyTotalTracks = isSingle && current ? totalTracks !== (current.total_tracks ? current.total_tracks.toString() : "") : false;
  const isDirtyTitle = isSingle && current ? title !== (current.title || "") : false;
  const isDirtyArtist = isSingle && current ? artist !== (current.artist || "") : isMultiple ? artist.trim() !== "" && artist !== getCommonValue(selectedTracks, (t) => t.artist) : false;
  const isDirtyAlbum = isSingle && current ? album !== (current.album || "") : isMultiple ? album.trim() !== "" && album !== getCommonValue(selectedTracks, (t) => t.album) : false;
  const isDirtyAlbumArtist = isSingle && current ? albumArtist !== (current.album_artist || "") : isMultiple ? albumArtist.trim() !== "" && albumArtist !== getCommonValue(selectedTracks, (t) => t.album_artist) : false;
  const isDirtyYear = isSingle && current ? year !== (current.year ? current.year.toString() : "") : isMultiple ? year.trim() !== "" && year !== getCommonValue(selectedTracks, (t) => t.year) : false;
  const isDirtyGenre = isSingle && current ? genre !== (current.genre || "") : isMultiple ? genre.trim() !== "" && genre !== getCommonValue(selectedTracks, (t) => t.genre) : false;
  const isDirtyComment = isSingle && current ? comment !== (current.comment || "") : isMultiple ? comment.trim() !== "" && comment !== getCommonValue(selectedTracks, (t) => t.comment) : false;
  const isDirtyCatalog = isSingle && current ? catalogNumber !== (current.catalog_number || "") : isMultiple ? catalogNumber.trim() !== "" && catalogNumber !== getCommonValue(selectedTracks, (t) => t.catalog_number) : false;
  const isDirtyBpm = isSingle && current ? bpm !== (current.bpm ? current.bpm.toFixed(1) : "") : isMultiple ? bpm.trim() !== "" && bpm !== getCommonValue(selectedTracks, (t) => (t.bpm ? t.bpm.toFixed(1) : "")) : false;
  const isDirtyKey = isSingle && current ? initialKey !== (current.initial_key || "") : isMultiple ? initialKey.trim() !== "" && initialKey !== getCommonValue(selectedTracks, (t) => t.initial_key) : false;
  const isDirtyComposer = isSingle && current ? composer !== (current.composer || "") : isMultiple ? composer.trim() !== "" && composer !== getCommonValue(selectedTracks, (t) => t.composer) : false;
  const isDirtyConductor = isSingle && current ? conductor !== (current.conductor || "") : isMultiple ? conductor.trim() !== "" && conductor !== getCommonValue(selectedTracks, (t) => t.conductor) : false;
  const isDirtyPublisher = isSingle && current ? publisher !== (current.publisher || "") : isMultiple ? publisher.trim() !== "" && publisher !== getCommonValue(selectedTracks, (t) => t.publisher) : false;
  const isDirtyLyrics = isSingle && current ? lyrics !== (current.lyrics || "") : isMultiple ? lyrics.trim() !== "" && lyrics !== getCommonValue(selectedTracks, (t) => t.lyrics) : false;

  const isMultipleArtist = isMultiple && !getCommonValue(selectedTracks, (t) => t.artist);
  const isMultipleAlbum = isMultiple && !getCommonValue(selectedTracks, (t) => t.album);
  const isMultipleAlbumArtist = isMultiple && !getCommonValue(selectedTracks, (t) => t.album_artist);
  const isMultipleYear = isMultiple && !getCommonValue(selectedTracks, (t) => t.year);
  const isMultipleGenre = isMultiple && !getCommonValue(selectedTracks, (t) => t.genre);
  const isMultipleComment = isMultiple && !getCommonValue(selectedTracks, (t) => t.comment);
  const isMultipleCatalog = isMultiple && !getCommonValue(selectedTracks, (t) => t.catalog_number);
  const isMultipleBpm = isMultiple && !getCommonValue(selectedTracks, (t) => t.bpm);
  const isMultipleKey = isMultiple && !getCommonValue(selectedTracks, (t) => t.initial_key);
  const isMultipleComposer = isMultiple && !getCommonValue(selectedTracks, (t) => t.composer);
  const isMultipleConductor = isMultiple && !getCommonValue(selectedTracks, (t) => t.conductor);
  const isMultiplePublisher = isMultiple && !getCommonValue(selectedTracks, (t) => t.publisher);
  const isMultipleLyrics = isMultiple && !getCommonValue(selectedTracks, (t) => t.lyrics);

  const dirtyCount = [
    isDirtyTitle,
    isDirtyArtist,
    isDirtyAlbum,
    isDirtyAlbumArtist,
    isDirtyYear,
    isDirtyGenre,
    isDirtyTrackNumber,
    isDirtyTotalTracks,
    isDirtyComment,
    isDirtyCatalog,
    isDirtyBpm,
    isDirtyKey,
    isDirtyComposer,
    isDirtyConductor,
    isDirtyPublisher,
    isDirtyLyrics,
  ].filter(Boolean).length;

  const handleDiscardChanges = () => {
    if (!current) return;
    setTitle(current.title || "");
    setArtist(current.artist || "");
    setAlbum(current.album || "");
    setAlbumArtist(current.album_artist || "");
    setYear(current.year ? current.year.toString() : "");
    setGenre(current.genre || "");
    setTrackNumber(current.track_number ? current.track_number.toString() : "");
    setTotalTracks(current.total_tracks ? current.total_tracks.toString() : "");
    setComment(current.comment || "");
    setCatalogNumber(current.catalog_number || "");
    setBpm(current.bpm ? current.bpm.toFixed(1) : "");
    setInitialKey(current.initial_key || "");
    setComposer(current.composer || "");
    setConductor(current.conductor || "");
    setPublisher(current.publisher || "");
    setLyrics(current.lyrics || "");
  };

  // Progreso calculado para el botón de guardado
  const progressPercent = saveProgress && saveProgress.total > 0
    ? Math.round((saveProgress.current / saveProgress.total) * 100)
    : 0;

  return (
    <aside className="w-80 min-w-[320px] max-w-[320px] flex-shrink-0 bg-white dark:bg-[#0B0F12] border-l border-slate-200 dark:border-white/[0.08] flex flex-col h-full text-xs select-none shadow-sm dark:shadow-[-10px_0_30px_rgba(0,0,0,0.5)] panel-contained">
      {/* Header */}
      <div className="p-3 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-slate-50 dark:bg-[#0B0F12]">
        <div className="flex items-center gap-2 overflow-hidden w-full">
          {isMultiple ? (
            <div className="flex items-center gap-1.5 text-amber-400 font-semibold truncate">
              <Layers className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">Edición en Lote ({selectedTracks.length} pistas)</span>
            </div>
          ) : (
            <div className="font-semibold text-slate-100 truncate flex items-center justify-between gap-1.5 w-full">
              <div className="flex items-center gap-1.5 truncate">
                <Tag className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span className="truncate">
                  {current?.title || current?.filename || "Detalles de la Pista"}
                </span>
              </div>
              {current?.format && (
                <FormatBadge
                  format={current.format}
                  bitrateKbps={current.bitrate_kbps}
                  size="xs"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Editor Form */}
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* Dropzone de Carátula con detalles TagScanner y botón de guardado independiente */}
        <CoverArtDropzone
          coverBase64={coverBase64}
          distinctCovers={distinctCovers}
          isLoadingCovers={isLoadingCovers}
          onCoverChange={(val) => {
            setCoverBase64(val);
            if (val) {
              setDistinctCovers([]);
            }
            setIsCoverModified(true);
          }}
          onSaveCoverOnly={handleSaveCoverOnly}
          isSavingCover={isSavingCover}
          isCoverModified={isCoverModified}
          isMultiple={isMultiple}
          selectedCount={selectedTracks.length}
        />

        {/* ================= SECCIÓN PRINCIPAL UNIFICADA (Sin separación) ================= */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider pb-1 border-b border-slate-200 dark:border-studio-border/50">
            <Tag className="w-3.5 h-3.5" />
            <span>Principal</span>
          </div>

          {/* 1. Título */}
          <Input
            label={isMultiple ? "Título (deshabilitado en lote)" : "Título"}
            disabled={isMultiple}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            isDirty={isDirtyTitle}
            placeholder={isMultiple ? "Varios títulos" : "Título de la pista"}
          />

          {/* 2. Cantante y Grupo (Pares de identidad) */}
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Cantante"
              value={albumArtist}
              onChange={(e) => setAlbumArtist(e.target.value)}
              isDirty={isDirtyAlbumArtist}
              isMultiple={isMultipleAlbumArtist}
              placeholder="Cantante"
            />
            <Input
              label="Grupo"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              isDirty={isDirtyArtist}
              isMultiple={isMultipleArtist}
              placeholder="Grupo"
            />
          </div>

          {/* 3. Álbum */}
          <Input
            label="Álbum"
            value={album}
            onChange={(e) => setAlbum(e.target.value)}
            isDirty={isDirtyAlbum}
            isMultiple={isMultipleAlbum}
            placeholder="Álbum"
          />

          {/* 4. Año y Pistas en un solo par ergonómico */}
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Año"
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              isDirty={isDirtyYear}
              isMultiple={isMultipleYear}
              placeholder="1986"
              className="font-mono"
            />
            <div className="flex items-center gap-1.5">
              <div className="flex-1">
                <Input
                  label="Pista #"
                  type="number"
                  disabled={isMultiple}
                  value={trackNumber}
                  onChange={(e) => setTrackNumber(e.target.value)}
                  isDirty={isDirtyTrackNumber}
                  placeholder="1"
                  className="font-mono text-center"
                />
              </div>
              <span className="text-slate-400 dark:text-slate-600 pt-5 font-bold">/</span>
              <div className="flex-1">
                <Input
                  label="Total"
                  type="number"
                  value={totalTracks}
                  onChange={(e) => setTotalTracks(e.target.value)}
                  isDirty={isDirtyTotalTracks}
                  placeholder="12"
                  className="font-mono text-center"
                />
              </div>
            </div>
          </div>

          {/* 5. Sello Discográfico y Catálogo (Par de edición física) */}
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Sello Discográfico"
              value={publisher}
              onChange={(e) => setPublisher(e.target.value)}
              isDirty={isDirtyPublisher}
              isMultiple={isMultiplePublisher}
              placeholder="Infopesa, Horóscopo"
            />
            <Input
              label="Catálogo"
              value={catalogNumber}
              onChange={(e) => setCatalogNumber(e.target.value)}
              isDirty={isDirtyCatalog}
              isMultiple={isMultipleCatalog}
              placeholder="INF-1234, LP-9988"
              className="font-mono text-amber-500 dark:text-amber-300 font-semibold"
            />
          </div>

          {/* 6. BPM y Clave Camelot (Par acústico para DJs) */}
          <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-[#050505] p-2 rounded-md border border-slate-200 dark:border-white/[0.08]">
            <Input
              label="BPM"
              type="number"
              step="0.1"
              value={bpm}
              onChange={(e) => setBpm(e.target.value)}
              isDirty={isDirtyBpm}
              isMultiple={isMultipleBpm}
              placeholder="128.0"
              className="font-mono text-amber-500 dark:text-amber-400 font-bold"
            />
            <Input
              label="Camelot / Key"
              value={initialKey}
              onChange={(e) => setInitialKey(e.target.value)}
              isDirty={isDirtyKey}
              isMultiple={isMultipleKey}
              placeholder="8A / Am"
              className="font-mono text-sky-500 dark:text-sky-400 font-bold"
            />
          </div>

          {/* 7. Género y Comentario */}
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Género"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              isDirty={isDirtyGenre}
              isMultiple={isMultipleGenre}
              placeholder="Cumbia Norteña"
            />
            <Input
              label="Comentario"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              isDirty={isDirtyComment}
              isMultiple={isMultipleComment}
              placeholder="Nota o detalle"
            />
          </div>

          {/* 8. Compositor y Conductor/Director */}
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Compositor"
              value={composer}
              onChange={(e) => setComposer(e.target.value)}
              isDirty={isDirtyComposer}
              isMultiple={isMultipleComposer}
              placeholder="Autor de la obra"
            />
            <Input
              label="Director Musical"
              value={conductor}
              onChange={(e) => setConductor(e.target.value)}
              isDirty={isDirtyConductor}
              isMultiple={isMultipleConductor}
              placeholder="Director / Conductor"
            />
          </div>

          {/* 13. Letra de la canción (Ubicada de últimas, justo debajo del catálogo) */}
          <div className="space-y-1 bg-slate-50 dark:bg-[#050505] p-2 rounded-md border border-slate-200 dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Letra de la canción
              </label>
              {isDirtyLyrics && (
                <span className="text-[9px] text-amber-400 font-mono font-semibold">
                  MODIFICADO
                </span>
              )}
            </div>
            <textarea
              rows={4}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder={
                isMultiple
                  ? isMultipleLyrics
                    ? "Varios textos de letra..."
                    : "Letra de la canción..."
                  : "Letra de la canción o versos LRC..."
              }
              className={`w-full bg-white dark:bg-[#070a0e] ring-1 ring-slate-300 dark:ring-white/10 px-2.5 py-1.5 rounded-md text-xs font-mono text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none transition resize-y ${
                isDirtyLyrics
                  ? "ring-amber-400/60 bg-amber-950/10"
                  : "ring-white/[0.08] focus:ring-emerald-500/50"
              }`}
            />
          </div>
        </div>

        {/* Barra de Progreso y Botón de Guardar Etiquetas */}
        <div className="pt-2 sticky bottom-0 bg-gradient-to-t from-white via-white/95 to-transparent dark:from-[#050505] dark:via-[#070a0e] dark:to-transparent pb-1.5 space-y-1.5">
          {/* Indicador de Avance Visual */}
          {isSaving && saveProgress && (
            <div className="bg-[#050505] p-2 rounded-md border border-emerald-500/40 space-y-1 animate-fade-in shadow-lg">
              <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300 font-semibold">
                <span className="flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  <span>
                    Guardando {saveProgress.current} de {saveProgress.total} etiquetas...
                  </span>
                </span>
                <span>{progressPercent}%</span>
              </div>
              <div className="w-full h-1.5 bg-black/80 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-150 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Button
              type="submit"
              variant="primary"
              isLoading={isSaving}
              icon={isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              className="flex-1 font-bold shadow-[0_4px_15px_rgba(52,211,153,0.35)]"
            >
              {isSaving
                ? saveProgress
                  ? `Guardando (${saveProgress.current}/${saveProgress.total})...`
                  : "Guardando..."
                : dirtyCount > 0
                ? isMultiple
                  ? `Guardar ${dirtyCount} cambios (${selectedTracks.length} pistas)`
                  : `Guardar ${dirtyCount} cambio${dirtyCount === 1 ? '' : 's'} · Ctrl+S`
                : isMultiple
                ? `Guardar en Lote (${selectedTracks.length} pistas)`
                : "Guardar Etiquetas"}
            </Button>

            {dirtyCount > 0 && !isMultiple && (
              <button
                type="button"
                onClick={handleDiscardChanges}
                className="px-2.5 py-2 rounded-md bg-slate-100 dark:bg-[#12181D] hover:bg-slate-200 dark:hover:bg-[#1A2229] border border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-800 dark:hover:text-white text-xs font-semibold transition active:translate-y-[1px]"
                title="Descartar cambios y volver a los valores originales del archivo"
              >
                Descartar
              </button>
            )}
          </div>
        </div>
      </form>
    </aside>
  );
};
