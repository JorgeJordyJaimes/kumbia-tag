import React, { useState, useEffect } from "react";
import { Layers, Music2, Save, ChevronDown, ChevronRight, Tag, Disc } from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { MetadataUpdate, AudioMetadata } from "../../types";
import { CoverArtDropzone } from "./CoverArtDropzone";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";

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
  const { tracks, selectedPaths, updateTracksFromUpdates } = useLibraryStore();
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
  const [discNumber, setDiscNumber] = useState<string>("");
  const [totalDiscs, setTotalDiscs] = useState<string>("");
  const [comment, setComment] = useState("");
  const [catalogNumber, setCatalogNumber] = useState("");
  const [bpm, setBpm] = useState<string>("");
  const [initialKey, setInitialKey] = useState("");
  const [composer, setComposer] = useState("");
  const [conductor, setConductor] = useState("");
  const [publisher, setPublisher] = useState("");
  const [coverBase64, setCoverBase64] = useState<string | null>(null);

  useEffect(() => {
    if (isSingle && current) {
      setTitle(current.title || "");
      setArtist(current.artist || "");
      setAlbum(current.album || "");
      setAlbumArtist(current.album_artist || "");
      setYear(current.year ? current.year.toString() : "");
      setGenre(current.genre || "");
      setTrackNumber(current.track_number ? current.track_number.toString() : "");
      setTotalTracks(current.total_tracks ? current.total_tracks.toString() : "");
      setDiscNumber(current.disc_number ? current.disc_number.toString() : "");
      setTotalDiscs(current.total_discs ? current.total_discs.toString() : "");
      setComment(current.comment || "");
      setCatalogNumber(current.catalog_number || "");
      setBpm(current.bpm ? current.bpm.toFixed(1) : "");
      setInitialKey(current.initial_key || "");
      setComposer(current.composer || "");
      setConductor(current.conductor || "");
      setPublisher(current.publisher || "");
      setCoverBase64(current.cover_base64 || null);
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
      setDiscNumber(getCommonValue(selectedTracks, (t) => t.disc_number));
      setTotalDiscs(getCommonValue(selectedTracks, (t) => t.total_discs));
      setComment(getCommonValue(selectedTracks, (t) => t.comment));
      setCatalogNumber(getCommonValue(selectedTracks, (t) => t.catalog_number));
      setBpm(getCommonValue(selectedTracks, (t) => t.bpm ? t.bpm.toFixed(1) : ""));
      setInitialKey(getCommonValue(selectedTracks, (t) => t.initial_key));
      setComposer(getCommonValue(selectedTracks, (t) => t.composer));
      setConductor(getCommonValue(selectedTracks, (t) => t.conductor));
      setPublisher(getCommonValue(selectedTracks, (t) => t.publisher));

      // Cover: only show if all have the identical cover
      const firstCover = selectedTracks[0]?.cover_base64;
      const allSameCover = selectedTracks.every((t) => t.cover_base64 === firstCover);
      setCoverBase64(allSameCover ? firstCover || null : null);
    }
  }, [selectedTracks.length, current?.path]);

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
        update.disc_number = discNumber ? parseInt(discNumber, 10) : undefined;
        update.total_discs = totalDiscs ? parseInt(totalDiscs, 10) : undefined;
        update.comment = comment || undefined;
        update.catalog_number = catalogNumber || undefined;
        update.composer = composer || undefined;
        update.conductor = conductor || undefined;
        update.publisher = publisher || undefined;
        update.bpm = bpm ? parseFloat(bpm) : undefined;
        update.initial_key = initialKey || undefined;
        if (coverBase64 !== current?.cover_base64) {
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
        if (discNumber.trim()) update.disc_number = parseInt(discNumber, 10);
        if (totalDiscs.trim()) update.total_discs = parseInt(totalDiscs, 10);
        if (comment.trim()) update.comment = comment.trim();
        if (catalogNumber.trim()) update.catalog_number = catalogNumber.trim();
        if (composer.trim()) update.composer = composer.trim();
        if (conductor.trim()) update.conductor = conductor.trim();
        if (publisher.trim()) update.publisher = publisher.trim();
        if (bpm.trim()) update.bpm = parseFloat(bpm);
        if (initialKey.trim()) update.initial_key = initialKey.trim();
        if (coverBase64) update.cover_bytes_base64 = coverBase64;
      }

      return update;
    });

    setIsSaving(true);
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("save_tracks_metadata", { updates });
      updateTracksFromUpdates(updates);
    } catch {
      updateTracksFromUpdates(updates);
    } finally {
      setIsSaving(false);
    }
  };

  if (selectedTracks.length === 0) {
    return (
      <aside className="w-84 bg-studio-card border-l border-studio-border p-6 flex flex-col items-center justify-center text-center text-studio-textMuted text-xs select-none">
        <Music2 className="w-10 h-10 mb-3 text-studio-border" />
        <p className="font-semibold text-slate-400">Sin Selección</p>
        <p className="text-[11px] mt-1 text-slate-500">
          Selecciona una o más pistas en la tabla para inspeccionar y editar sus metadatos.
        </p>
      </aside>
    );
  }

  return (
    <aside className="w-84 bg-studio-card border-l border-studio-border flex flex-col h-full text-xs select-none">
      {/* Header */}
      <div className="p-3 border-b border-studio-border flex items-center justify-between bg-studio-card/90">
        <div className="flex items-center gap-2 overflow-hidden">
          {isMultiple ? (
            <div className="flex items-center gap-1.5 text-amber-400 font-semibold truncate">
              <Layers className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">Edición en Lote ({selectedTracks.length} pistas)</span>
            </div>
          ) : (
            <div className="font-semibold text-slate-200 truncate flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span className="truncate">
                {current?.title || current?.filename || "Detalles de la Pista"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Editor Form */}
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-3.5 space-y-3">
        <CoverArtDropzone
          coverBase64={coverBase64}
          onCoverChange={setCoverBase64}
          isMultiple={isMultiple}
        />

        {/* ================= SECCIÓN PRINCIPAL ================= */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-400 uppercase tracking-wider pb-1 border-b border-studio-border/50">
            <Tag className="w-3.5 h-3.5" />
            <span>Principal</span>
          </div>

          {/* Pista / Disco en una sola fila */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-1">
              <Input
                label="Pista #"
                type="number"
                disabled={isMultiple}
                value={trackNumber}
                onChange={(e) => setTrackNumber(e.target.value)}
                placeholder="1"
                className="font-mono text-center"
              />
              <span className="text-slate-500 pt-5">/</span>
              <Input
                label="Total"
                type="number"
                value={totalTracks}
                onChange={(e) => setTotalTracks(e.target.value)}
                placeholder="12"
                className="font-mono text-center"
              />
            </div>

            <div className="flex items-center gap-1">
              <Input
                label="Disco #"
                type="number"
                value={discNumber}
                onChange={(e) => setDiscNumber(e.target.value)}
                placeholder="1"
                className="font-mono text-center"
              />
              <span className="text-slate-500 pt-5">/</span>
              <Input
                label="Total"
                type="number"
                value={totalDiscs}
                onChange={(e) => setTotalDiscs(e.target.value)}
                placeholder="1"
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
            placeholder={isMultiple ? "Varios títulos" : "Título de la pista"}
          />

          {/* Artista */}
          <Input
            label="Artista"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            placeholder={isMultiple ? "Varios artistas (dejar vacío para mantener)" : "Artista"}
          />

          {/* Álbum */}
          <Input
            label="Álbum"
            value={album}
            onChange={(e) => setAlbum(e.target.value)}
            placeholder={isMultiple ? "Varios álbumes (dejar vacío para mantener)" : "Álbum"}
          />

          {/* Álbum del Artista */}
          <Input
            label="Álbum del Artista"
            value={albumArtist}
            onChange={(e) => setAlbumArtist(e.target.value)}
            placeholder={isMultiple ? "Dejar vacío para mantener" : "Artista del álbum"}
          />

          {/* Año y Género */}
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Año"
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="1986"
              className="font-mono"
            />
            <Input
              label="Género"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="Cumbia Norteña"
            />
          </div>

          {/* Comentario */}
          <Input
            label="Comentario"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Comentario o nota"
          />

          {/* BPM y Clave / Key */}
          <div className="grid grid-cols-2 gap-2 bg-studio-bg/60 p-2 rounded-lg border border-studio-border">
            <Input
              label="BPM"
              type="number"
              step="0.1"
              value={bpm}
              onChange={(e) => setBpm(e.target.value)}
              placeholder="128.0"
              className="font-mono text-emerald-400"
            />
            <Input
              label="Clave (Camelot / Key)"
              value={initialKey}
              onChange={(e) => setInitialKey(e.target.value)}
              placeholder="8A / Am"
              className="font-mono text-sky-400"
            />
          </div>

          {/* Número de Catálogo (Crucial para vinilos / LP / Singles / Cassetes) */}
          <div className="bg-amber-950/20 p-2 rounded-lg border border-amber-500/30">
            <Input
              label="Número de Catálogo (LP / Vinilo / Cassette)"
              value={catalogNumber}
              onChange={(e) => setCatalogNumber(e.target.value)}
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
            className="w-full flex items-center justify-between text-[11px] font-bold text-slate-400 hover:text-white uppercase tracking-wider pb-1 border-b border-studio-border/50 transition-colors"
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
                placeholder="Víctor Carrasco Tineo"
              />
              <Input
                label="Conductor / Director"
                value={conductor}
                onChange={(e) => setConductor(e.target.value)}
                placeholder="Walther Arturo Lozada Floriano"
              />
              <Input
                label="Editor / Sello Discográfico"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="Infopesa, Discos Horóscopo"
              />
            </div>
          )}
        </div>

        {/* Botón de Guardado */}
        <div className="pt-2 sticky bottom-0 bg-studio-card pb-1">
          <Button
            type="submit"
            variant="primary"
            isLoading={isSaving}
            icon={<Save className="w-4 h-4" />}
            className="w-full font-bold shadow-md shadow-emerald-950/50"
          >
            {isMultiple ? "Guardar en Lote" : "Guardar Etiquetas"}
          </Button>
        </div>
      </form>
    </aside>
  );
};
