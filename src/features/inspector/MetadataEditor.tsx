import React, { useState, useEffect } from "react";
import { Layers, Music2, Save } from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { MetadataUpdate } from "../../types";
import { CoverArtDropzone } from "./CoverArtDropzone";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";

export const MetadataEditor: React.FC = () => {
  const { tracks, selectedPaths, updateTracksFromUpdates } = useLibraryStore();
  const [isSaving, setIsSaving] = useState(false);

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
  const [bpm, setBpm] = useState<string>("");
  const [initialKey, setInitialKey] = useState("");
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
      setComment(current.comment || "");
      setBpm(current.bpm ? current.bpm.toFixed(1) : "");
      setInitialKey(current.initial_key || "");
      setCoverBase64(current.cover_base64 || null);
    } else if (isMultiple) {
      setTitle("");
      setArtist("");
      setAlbum("");
      setAlbumArtist("");
      setYear("");
      setGenre("");
      setTrackNumber("");
      setTotalTracks("");
      setComment("");
      setBpm("");
      setInitialKey("");
      setCoverBase64(null);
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
        update.comment = comment || undefined;
        update.bpm = bpm ? parseFloat(bpm) : undefined;
        update.initial_key = initialKey || undefined;
        if (coverBase64 !== current?.cover_base64) {
          update.cover_bytes_base64 = coverBase64 || "REMOVE";
        }
      } else {
        if (artist.trim()) update.artist = artist.trim();
        if (album.trim()) update.album = album.trim();
        if (albumArtist.trim()) update.album_artist = albumArtist.trim();
        if (year.trim()) update.year = parseInt(year, 10);
        if (genre.trim()) update.genre = genre.trim();
        if (bpm.trim()) update.bpm = parseFloat(bpm);
        if (initialKey.trim()) update.initial_key = initialKey.trim();
        if (comment.trim()) update.comment = comment.trim();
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
      <aside className="w-80 bg-studio-card border-l border-studio-border p-6 flex flex-col items-center justify-center text-center text-studio-textMuted text-xs select-none">
        <Music2 className="w-10 h-10 mb-3 text-studio-border" />
        <p className="font-semibold text-slate-400">Sin Selección</p>
        <p className="text-[11px] mt-1 text-slate-500">
          Selecciona una o más pistas en la tabla para inspeccionar y editar sus metadatos.
        </p>
      </aside>
    );
  }

  return (
    <aside className="w-80 bg-studio-card border-l border-studio-border flex flex-col h-full text-xs select-none">
      {/* Header */}
      <div className="p-3 border-b border-studio-border flex items-center justify-between bg-studio-card/90">
        <div className="flex items-center gap-2">
          {isMultiple ? (
            <div className="flex items-center gap-1.5 text-amber-400 font-semibold">
              <Layers className="w-4 h-4" />
              <span>Edición en Lote ({selectedTracks.length})</span>
            </div>
          ) : (
            <div className="font-semibold text-slate-200 truncate">
              {current?.title || current?.filename || "Detalles de la Pista"}
            </div>
          )}
        </div>
      </div>

      {/* Editor Form */}
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-3.5">
        <CoverArtDropzone
          coverBase64={coverBase64}
          onCoverChange={setCoverBase64}
          isMultiple={isMultiple}
        />

        {/* Title */}
        <Input
          label={isMultiple ? "Título (deshabilitado en lote)" : "Título"}
          disabled={isMultiple}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={isMultiple ? "Varios títulos" : "Título de la pista"}
        />

        {/* Artist */}
        <Input
          label="Artista"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          placeholder={isMultiple ? "Dejar vacío para mantener" : "Artista"}
        />

        {/* Album */}
        <Input
          label="Álbum"
          value={album}
          onChange={(e) => setAlbum(e.target.value)}
          placeholder={isMultiple ? "Dejar vacío para mantener" : "Álbum"}
        />

        {/* DJ Parameters */}
        <div className="grid grid-cols-2 gap-2 bg-studio-bg/60 p-2.5 rounded-lg border border-studio-border">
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
            label="Key (Camelot)"
            value={initialKey}
            onChange={(e) => setInitialKey(e.target.value)}
            placeholder="8A / Am"
            className="font-mono text-sky-400"
          />
        </div>

        {/* Year and Genre */}
        <div className="grid grid-cols-2 gap-2">
          <Input
            label="Año"
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="2024"
            className="font-mono"
          />
          <Input
            label="Género"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            placeholder="Cumbia"
          />
        </div>

        {/* Track Numbering */}
        {!isMultiple && (
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Pista #"
              type="number"
              value={trackNumber}
              onChange={(e) => setTrackNumber(e.target.value)}
              placeholder="1"
              className="font-mono"
            />
            <Input
              label="Total Pistas"
              type="number"
              value={totalTracks}
              onChange={(e) => setTotalTracks(e.target.value)}
              placeholder="12"
              className="font-mono"
            />
          </div>
        )}

        {/* Comment */}
        <Input
          label="Comentario"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Comentario o nota"
        />

        {/* Save Button */}
        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            isLoading={isSaving}
            icon={<Save className="w-4 h-4" />}
            className="w-full"
          >
            {isMultiple ? "Guardar en Lote" : "Guardar Etiquetas"}
          </Button>
        </div>
      </form>
    </aside>
  );
};
