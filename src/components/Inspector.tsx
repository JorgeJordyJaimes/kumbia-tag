import React, { useState, useEffect } from "react";
import { AudioMetadata, MetadataUpdate } from "../types";
import { Save, UploadCloud, Trash2, Music2, Layers } from "lucide-react";

interface InspectorProps {
  selectedTracks: AudioMetadata[];
  onSave: (updates: MetadataUpdate[]) => void;
  isSaving: boolean;
}

export const Inspector: React.FC<InspectorProps> = ({
  selectedTracks,
  onSave,
  isSaving,
}) => {
  const isSingle = selectedTracks.length === 1;
  const isMultiple = selectedTracks.length > 1;
  const current = isSingle ? selectedTracks[0] : null;

  // Form states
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

  // Sync form when selection changes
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
      // In multiple mode, start with blank or common values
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
  }, [selectedTracks]);

  const handleImageDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = () => {
          const res = reader.result as string;
          // extract base64 without prefix: data:image/jpeg;base64,...
          const parts = res.split(",");
          setCoverBase64(parts[1] || parts[0]);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleImageFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        const parts = res.split(",");
        setCoverBase64(parts[1] || parts[0]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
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
        // In multiple mode, only update non-empty fields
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

    onSave(updates);
  };

  if (selectedTracks.length === 0) {
    return (
      <aside className="w-80 bg-studio-card border-l border-studio-border p-6 flex flex-col items-center justify-center text-center text-studio-textMuted text-xs select-none">
        <Music2 className="w-10 h-10 mb-3 text-studio-border" />
        <p className="font-semibold text-slate-400">Sin Selección</p>
        <p className="text-[11px] mt-1 text-slate-500">Selecciona una o más pistas en la tabla para editar sus metadatos y carátula.</p>
      </aside>
    );
  }

  return (
    <aside className="w-80 bg-studio-card border-l border-studio-border flex flex-col h-full text-xs select-none">
      {/* Header */}
      <div className="p-3 border-b border-studio-border flex items-center justify-between bg-studio-card/80">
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
        {/* Cover Art Box */}
        <div className="flex flex-col items-center justify-center">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleImageDrop}
            className="w-40 h-40 rounded-lg border-2 border-dashed border-studio-border bg-studio-bg flex flex-col items-center justify-center relative overflow-hidden group shadow-inner"
          >
            {coverBase64 ? (
              <>
                <img
                  src={`data:image/jpeg;base64,${coverBase64}`}
                  alt="Carátula"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                  <label className="p-1.5 bg-emerald-600 rounded text-white cursor-pointer hover:bg-emerald-500">
                    <UploadCloud className="w-4 h-4" />
                    <input type="file" accept="image/*" onChange={handleImageFileInput} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={() => setCoverBase64(null)}
                    className="p-1.5 bg-rose-600 rounded text-white hover:bg-rose-500"
                    title="Eliminar carátula"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <label className="flex flex-col items-center justify-center text-studio-textMuted cursor-pointer hover:text-white p-4 text-center">
                <UploadCloud className="w-7 h-7 mb-1 text-studio-border group-hover:text-emerald-400 transition" />
                <span className="text-[10px]">Arrastra imagen o clic</span>
                <input type="file" accept="image/*" onChange={handleImageFileInput} className="hidden" />
              </label>
            )}
          </div>
          {isMultiple && (
            <span className="text-[10px] text-amber-500/80 mt-1">
              * Cambiar la imagen la aplicará a todas las pistas seleccionadas
            </span>
          )}
        </div>

        {/* Title (Disabled in multiple mode) */}
        <div>
          <label className="block text-[10px] uppercase font-mono text-studio-textMuted mb-1">
            Título {isMultiple && <span className="text-slate-600">(deshabilitado en lote)</span>}
          </label>
          <input
            type="text"
            value={title}
            disabled={isMultiple}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isMultiple ? "Varios títulos" : "Título de la canción"}
            className="w-full bg-studio-bg border border-studio-border px-2.5 py-1.5 rounded text-xs text-white focus:outline-none focus:border-emerald-500 disabled:opacity-40"
          />
        </div>

        {/* Artist */}
        <div>
          <label className="block text-[10px] uppercase font-mono text-studio-textMuted mb-1">
            Artista
          </label>
          <input
            type="text"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            placeholder={isMultiple ? "Dejar vacío para no modificar" : "Nombre del artista"}
            className="w-full bg-studio-bg border border-studio-border px-2.5 py-1.5 rounded text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Album */}
        <div>
          <label className="block text-[10px] uppercase font-mono text-studio-textMuted mb-1">
            Álbum
          </label>
          <input
            type="text"
            value={album}
            onChange={(e) => setAlbum(e.target.value)}
            placeholder={isMultiple ? "Dejar vacío para no modificar" : "Nombre del álbum"}
            className="w-full bg-studio-bg border border-studio-border px-2.5 py-1.5 rounded text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* DJ Tags Row (BPM & Key) */}
        <div className="grid grid-cols-2 gap-2 bg-studio-bg/60 p-2.5 rounded-lg border border-studio-border">
          <div>
            <label className="block text-[10px] uppercase font-mono text-emerald-400 mb-1 font-semibold">
              BPM
            </label>
            <input
              type="number"
              step="0.1"
              value={bpm}
              onChange={(e) => setBpm(e.target.value)}
              placeholder="Ej. 128.0"
              className="w-full bg-studio-bg border border-studio-border px-2 py-1 rounded text-xs font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-mono text-sky-400 mb-1 font-semibold">
              Key / Tonalidad
            </label>
            <input
              type="text"
              value={initialKey}
              onChange={(e) => setInitialKey(e.target.value)}
              placeholder="Ej. 8A o Am"
              className="w-full bg-studio-bg border border-studio-border px-2 py-1 rounded text-xs font-mono text-sky-400 focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {/* Year & Genre Row */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] uppercase font-mono text-studio-textMuted mb-1">
              Año
            </label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="Ej. 2024"
              className="w-full bg-studio-bg border border-studio-border px-2.5 py-1.5 rounded text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-mono text-studio-textMuted mb-1">
              Género
            </label>
            <input
              type="text"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="Ej. Cumbia / House"
              className="w-full bg-studio-bg border border-studio-border px-2.5 py-1.5 rounded text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Track Number & Total */}
        {!isMultiple && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] uppercase font-mono text-studio-textMuted mb-1">
                Pista #
              </label>
              <input
                type="number"
                value={trackNumber}
                onChange={(e) => setTrackNumber(e.target.value)}
                placeholder="1"
                className="w-full bg-studio-bg border border-studio-border px-2.5 py-1.5 rounded text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-mono text-studio-textMuted mb-1">
                Total Pistas
              </label>
              <input
                type="number"
                value={totalTracks}
                onChange={(e) => setTotalTracks(e.target.value)}
                placeholder="12"
                className="w-full bg-studio-bg border border-studio-border px-2.5 py-1.5 rounded text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        )}

        {/* Comment */}
        <div>
          <label className="block text-[10px] uppercase font-mono text-studio-textMuted mb-1">
            Comentario
          </label>
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Comentario o metadato extra"
            className="w-full bg-studio-bg border border-studio-border px-2.5 py-1.5 rounded text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Save Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded font-medium text-xs shadow-lg shadow-emerald-950/40 transition active:scale-[0.98]"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? "Guardando..." : isMultiple ? "Guardar en Lote" : "Guardar Etiquetas"}</span>
          </button>
        </div>
      </form>
    </aside>
  );
};
