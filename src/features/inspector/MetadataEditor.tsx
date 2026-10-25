import React, { useState, useEffect } from "react";
import { Layers, Music2, Save, ChevronDown, ChevronRight, Tag, Disc } from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { MetadataUpdate, AudioMetadata, BatchOperationReport } from "../../types";
import { CoverArtDropzone } from "./CoverArtDropzone";
import { FormatBadge } from "../../components/FormatBadge";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { setCachedCover } from "../../services/coverCache";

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
  const [showExtended, setShowExtended] = useState(true);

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
  const [coverBase64, setCoverBase64] = useState<string | null>(null);
  const [isCoverModified, setIsCoverModified] = useState(false);

  useEffect(() => {
    setIsCoverModified(false);

    if (isSingle && current) {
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
      if (current.cover_base64) {
        setCoverBase64(current.cover_base64);
      } else if (current.has_cover) {
        setCoverBase64(null);
        let cancelled = false;
        (async () => {
          try {
            const { invoke } = await import("@tauri-apps/api/core");
            const b64 = await invoke<string | null>("read_track_cover", { path: current.path });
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
      // In batch editing, pre-fill common values across all selected files!
      setTitle(""); // Title is inherently track-specific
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

      // No sobreescribir la carátula en lote a menos que el usuario la modifique expresamente
      setCoverBase64(null);
    } else {
      setCoverBase64(null);
    }
  }, [selectedTracks.length, current?.path, current?.has_cover, current?.cover_base64]);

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
        update.bpm = bpm ? parseFloat(bpm) : undefined;
        update.initial_key = initialKey || undefined;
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
        if (bpm.trim()) update.bpm = parseFloat(bpm);
        if (initialKey.trim()) update.initial_key = initialKey.trim();
        if (isCoverModified) {
          update.cover_bytes_base64 = coverBase64 || "REMOVE";
        }
      }

      return update;
    });

    setIsSaving(true);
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
    }
  };

  if (selectedTracks.length === 0) {
    return (
      <aside className="w-80 min-w-[320px] max-w-[320px] flex-shrink-0 bg-[#0B0F12] border-l border-white/[0.08] p-6 flex flex-col items-center justify-center text-center text-slate-500 text-xs select-none">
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

  // Comprobación de valores múltiples y estados sucios (Dirty States)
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

  return (
    <aside className="w-80 min-w-[320px] max-w-[320px] flex-shrink-0 bg-[#0B0F12] border-l border-white/[0.08] flex flex-col h-full text-xs select-none shadow-[-10px_0_30px_rgba(0,0,0,0.5)]">
      {/* Header */}
      <div className="p-3 border-b border-white/[0.08] flex items-center justify-between bg-[#0B0F12]">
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
        <CoverArtDropzone
          coverBase64={coverBase64}
          onCoverChange={(val) => {
            setCoverBase64(val);
            setIsCoverModified(true);
          }}
          isMultiple={isMultiple}
        />

        {/* ================= SECCIÓN PRINCIPAL ================= */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-400 uppercase tracking-wider pb-1 border-b border-studio-border/50">
            <Tag className="w-3.5 h-3.5" />
            <span>Principal</span>
          </div>

          {/* Pista # y Total */}
          <div className="flex items-center gap-2">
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
            <span className="text-slate-500 pt-5 font-bold">/</span>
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

          {/* Título */}
          <Input
            label={isMultiple ? "Título (deshabilitado en lote)" : "Título"}
            disabled={isMultiple}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            isDirty={isDirtyTitle}
            placeholder={isMultiple ? "Varios títulos" : "Título de la pista"}
          />

          {/* Grupo */}
          <Input
            label="Grupo"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            isDirty={isDirtyArtist}
            isMultiple={isMultipleArtist}
            placeholder="Grupo"
          />

          {/* Álbum */}
          <Input
            label="Álbum"
            value={album}
            onChange={(e) => setAlbum(e.target.value)}
            isDirty={isDirtyAlbum}
            isMultiple={isMultipleAlbum}
            placeholder="Álbum"
          />

          {/* Cantante */}
          <Input
            label="Cantante"
            value={albumArtist}
            onChange={(e) => setAlbumArtist(e.target.value)}
            isDirty={isDirtyAlbumArtist}
            isMultiple={isMultipleAlbumArtist}
            placeholder="Cantante"
          />

          {/* Año y Género */}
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
            <Input
              label="Género"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              isDirty={isDirtyGenre}
              isMultiple={isMultipleGenre}
              placeholder="Cumbia Norteña"
            />
          </div>

          {/* Comentario */}
          <Input
            label="Comentario"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            isDirty={isDirtyComment}
            isMultiple={isMultipleComment}
            placeholder="Comentario o nota"
          />

          {/* BPM y Clave / Key */}
          <div className="grid grid-cols-2 gap-2 bg-[#050505] p-2 rounded-md border border-white/[0.08]">
            <Input
              label="BPM"
              type="number"
              step="0.1"
              value={bpm}
              onChange={(e) => setBpm(e.target.value)}
              isDirty={isDirtyBpm}
              isMultiple={isMultipleBpm}
              placeholder="128.0"
              className="font-mono text-amber-400"
            />
            <Input
              label="Clave (Camelot / Key)"
              value={initialKey}
              onChange={(e) => setInitialKey(e.target.value)}
              isDirty={isDirtyKey}
              isMultiple={isMultipleKey}
              placeholder="8A / Am"
              className="font-mono text-sky-400"
            />
          </div>

          {/* Número de Catálogo (Crucial para vinilos / LP / Singles / Cassetes) */}
          <div className="bg-[#050505] p-2 rounded-md border border-amber-500/30">
            <Input
              label="Número de Catálogo (LP / Vinilo / Cassette)"
              value={catalogNumber}
              onChange={(e) => setCatalogNumber(e.target.value)}
              isDirty={isDirtyCatalog}
              isMultiple={isMultipleCatalog}
              placeholder="Ej. INF-1234, LP-9988"
              className="font-mono text-amber-300 font-semibold"
            />
          </div>
        </div>

        {/* ================= SECCIÓN EXTENDIDO ================= */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowExtended(!showExtended)}
            className="w-full flex items-center justify-between text-[11px] font-bold text-slate-400 hover:text-white uppercase tracking-wider pb-1 border-b border-white/[0.08] transition-colors"
          >
            <div className="flex items-center gap-1.5">
              <Disc className="w-3.5 h-3.5 text-sky-400" />
              <span>Extendido (Compositor, Conductor, Sello)</span>
            </div>
            {showExtended ? (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>

          {showExtended && (
            <div className="space-y-2.5 pt-2.5">
              <Input
                label="Compositor"
                value={composer}
                onChange={(e) => setComposer(e.target.value)}
                isDirty={isDirtyComposer}
                isMultiple={isMultipleComposer}
                placeholder="Víctor Carrasco Tineo"
              />
              <Input
                label="Conductor / Director"
                value={conductor}
                onChange={(e) => setConductor(e.target.value)}
                isDirty={isDirtyConductor}
                isMultiple={isMultipleConductor}
                placeholder="Walther Arturo Lozada Floriano"
              />
              <Input
                label="Editor / Sello Discográfico"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                isDirty={isDirtyPublisher}
                isMultiple={isMultiplePublisher}
                placeholder="Infopesa, Discos Horóscopo"
              />
            </div>
          )}
        </div>

        {/* Botón de Guardado con efecto Obsidian Glass */}
        <div className="pt-2 sticky bottom-0 bg-gradient-to-t from-[#050505] via-[#070a0e] to-transparent pb-1.5">
          <Button
            type="submit"
            variant="primary"
            isLoading={isSaving}
            icon={<Save className="w-4 h-4" />}
            className="w-full font-bold shadow-[0_4px_15px_rgba(52,211,153,0.35)]"
          >
            {isMultiple ? "Guardar en Lote" : "Guardar Etiquetas"}
          </Button>
        </div>
      </form>
    </aside>
  );
};
