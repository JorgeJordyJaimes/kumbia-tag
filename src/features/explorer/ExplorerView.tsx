import React, { useState, useMemo } from "react";
import {
  Users,
  Mic,
  Disc,
  Music,
  Calendar,
  Building2,
  Tag,
  Hash,
  Search,
  Play,
  ListPlus,
  Edit3,
  SlidersHorizontal,
} from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useNavigationStore } from "../../stores/useNavigationStore";
import { AudioMetadata } from "../../types";

type GroupByField =
  | "artist"
  | "album_artist"
  | "album"
  | "genre"
  | "year"
  | "publisher"
  | "catalog_number"
  | "initial_key";

interface GroupItem {
  key: string;
  count: number;
  tracks: AudioMetadata[];
}

export const ExplorerView: React.FC = () => {
  const { tracks } = useLibraryStore();
  const { playTrack, addToQueue, currentTrack, isPlaying } = usePlayerStore();
  const { setActiveTab } = useNavigationStore();

  const [groupBy, setGroupBy] = useState<GroupByField>("artist");
  const [groupSearchQuery, setGroupSearchQuery] = useState("");
  const [selectedGroupKey, setSelectedGroupKey] = useState<string | null>(null);

  // 1. Group all library tracks by the chosen metadata field
  const groups = useMemo(() => {
    const map = new Map<string, AudioMetadata[]>();

    for (const track of tracks) {
      let val: string | undefined | null = null;
      if (groupBy === "artist") val = track.artist;
      else if (groupBy === "album_artist") val = track.album_artist;
      else if (groupBy === "album") val = track.album;
      else if (groupBy === "genre") val = track.genre;
      else if (groupBy === "year") val = track.year ? String(track.year) : null;
      else if (groupBy === "publisher") val = track.publisher;
      else if (groupBy === "catalog_number") val = track.catalog_number;
      else if (groupBy === "initial_key") val = track.initial_key;

      const groupName = val && val.trim() ? val.trim() : "(Sin especificar)";

      if (!map.has(groupName)) {
        map.set(groupName, []);
      }
      map.get(groupName)!.push(track);
    }

    const items: GroupItem[] = Array.from(map.entries()).map(([key, groupTracks]) => ({
      key,
      count: groupTracks.length,
      tracks: groupTracks,
    }));

    // Sort alphabetically, putting "(Sin especificar)" at the end
    items.sort((a, b) => {
      if (a.key === "(Sin especificar)") return 1;
      if (b.key === "(Sin especificar)") return -1;
      return a.key.localeCompare(b.key, undefined, { numeric: true, sensitivity: "base" });
    });

    return items;
  }, [tracks, groupBy]);

  // 2. Filter groups with the search bar (as requested by user)
  const filteredGroups = useMemo(() => {
    const q = groupSearchQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => g.key.toLowerCase().includes(q));
  }, [groups, groupSearchQuery]);

  // Keep selected group or default to first
  const activeGroup = useMemo(() => {
    if (selectedGroupKey) {
      const found = groups.find((g) => g.key === selectedGroupKey);
      if (found) return found;
    }
    return filteredGroups[0] || null;
  }, [groups, selectedGroupKey, filteredGroups]);

  const handlePlayGroup = (groupTracks: AudioMetadata[]) => {
    if (groupTracks.length > 0) {
      playTrack(groupTracks[0], groupTracks);
    }
  };

  const handleSendToEditor = (groupTracks: AudioMetadata[]) => {
    const paths = new Set(groupTracks.map((t) => t.path));
    useLibraryStore.setState({ selectedPaths: paths });
    setActiveTab("editor");
  };

  const categories: { key: GroupByField; label: string; icon: React.ReactNode }[] = [
    { key: "artist", label: "Cantantes", icon: <Mic className="w-3.5 h-3.5" /> },
    { key: "album_artist", label: "Grupos / Bandas", icon: <Users className="w-3.5 h-3.5" /> },
    { key: "album", label: "Álbumes", icon: <Disc className="w-3.5 h-3.5" /> },
    { key: "genre", label: "Géneros", icon: <Music className="w-3.5 h-3.5" /> },
    { key: "year", label: "Años", icon: <Calendar className="w-3.5 h-3.5" /> },
    { key: "publisher", label: "Disqueras", icon: <Building2 className="w-3.5 h-3.5" /> },
    { key: "catalog_number", label: "Catálogos", icon: <Tag className="w-3.5 h-3.5" /> },
    { key: "initial_key", label: "Tonalidad (Key)", icon: <Hash className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="flex-1 flex overflow-hidden bg-[#050505] text-slate-100">
      {/* Left Column: Category Selector, Group Search Bar, and Group List */}
      <div className="w-80 md:w-96 flex flex-col border-r border-white/[0.08] bg-gradient-to-b from-[#080c10] to-[#050505]">
        {/* Category Selector Tabs */}
        <div className="p-2.5 border-b border-white/[0.08] bg-[#090d12]">
          <div className="text-[10px] font-mono text-emerald-400 font-bold mb-2 flex items-center gap-1.5 uppercase tracking-wider">
            <SlidersHorizontal className="w-3 h-3" />
            <span>Agrupar Biblioteca Por:</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {categories.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => {
                  setGroupBy(cat.key);
                  setGroupSearchQuery("");
                  setSelectedGroupKey(null);
                }}
                className={`px-2 py-1 rounded-lg text-xs flex items-center gap-1 transition-all active:scale-95 ${
                  groupBy === cat.key
                    ? "bg-gradient-to-b from-emerald-500 to-emerald-600 text-slate-950 font-bold shadow-[0_2px_8px_rgba(52,211,153,0.35)]"
                    : "bg-black/60 text-slate-400 hover:text-white ring-1 ring-white/[0.06] hover:bg-white/[0.04]"
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Group Instant Search Bar (Prevents infinite scrolling) */}
        <div className="p-2.5 border-b border-white/[0.08] bg-black/40">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-500" />
            <input
              type="text"
              value={groupSearchQuery}
              onChange={(e) => setGroupSearchQuery(e.target.value)}
              placeholder={`Filtrar ${categories.find((c) => c.key === groupBy)?.label.toLowerCase()}...`}
              className="w-full bg-black/80 ring-1 ring-white/[0.08] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)] pl-8 pr-7 py-1 rounded-lg text-xs text-white focus:outline-none focus:ring-emerald-500/60 font-mono transition"
            />
            {groupSearchQuery && (
              <button
                type="button"
                onClick={() => setGroupSearchQuery("")}
                className="absolute right-2 top-1.5 text-xs text-slate-400 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>
          <div className="text-[10px] font-mono text-emerald-400/80 mt-1.5 px-0.5 flex justify-between">
            <span>{filteredGroups.length} agrupaciones</span>
            <span>Total: {tracks.length} audios</span>
          </div>
        </div>

        {/* Groups Scroll List */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/[0.04]">
          {filteredGroups.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 italic">
              No se encontraron coincidencias para "{groupSearchQuery}".
            </div>
          ) : (
            filteredGroups.map((g) => {
              const isSelected = activeGroup?.key === g.key;
              return (
                <div
                  key={g.key}
                  onClick={() => setSelectedGroupKey(g.key)}
                  className={`px-3 py-2 text-xs flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-gradient-to-r from-emerald-950/70 to-transparent text-emerald-200 border-l-4 border-emerald-400 font-semibold"
                      : "hover:bg-white/[0.03] text-slate-300"
                  }`}
                >
                  <span className="truncate font-medium pr-2">{g.key}</span>
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-md bg-black/70 text-emerald-300 ring-1 ring-white/[0.06] flex-shrink-0">
                    {g.count}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Tracks of the Active Selected Group */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#050505]">
        {activeGroup ? (
          <>
            {/* Header of Active Group */}
            <div className="p-4 border-b border-white/[0.08] bg-gradient-to-b from-[#0a0e13] to-[#070a0e] flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-emerald-400 uppercase tracking-wider font-semibold">
                  {categories.find((c) => c.key === groupBy)?.label}
                </div>
                <h2 className="text-xl font-bold text-white tracking-tight mt-0.5 truncate max-w-xl">
                  {activeGroup.key}
                </h2>
                <div className="text-xs text-slate-400 font-mono mt-1">
                  {activeGroup.count} {activeGroup.count === 1 ? "canción" : "canciones"} disponibles
                </div>
              </div>

              {/* Action Buttons for this group */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePlayGroup(activeGroup.tracks)}
                  className="px-3.5 py-1.5 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-slate-950 rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-[0_2px_10px_rgba(52,211,153,0.35)] transition active:scale-[0.985]"
                >
                  <Play className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                  <span>Reproducir Grupo</span>
                </button>

                <button
                  type="button"
                  onClick={() => addToQueue(activeGroup.tracks)}
                  className="px-3 py-1.5 bg-[#0f151c] hover:bg-[#161f28] text-slate-200 ring-1 ring-white/[0.08] rounded-lg text-xs flex items-center gap-1.5 transition active:scale-[0.985]"
                  title="Añadir estas canciones a la cola en curso"
                >
                  <ListPlus className="w-3.5 h-3.5 text-teal-400" />
                  <span>Añadir a Cola</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSendToEditor(activeGroup.tracks)}
                  className="px-3 py-1.5 bg-[#0f151c] hover:bg-[#161f28] text-slate-200 ring-1 ring-white/[0.08] rounded-lg text-xs flex items-center gap-1.5 transition active:scale-[0.985]"
                  title="Seleccionar estas canciones y editarlas en el Editor"
                >
                  <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                  <span>Editar Metadatos</span>
                </button>
              </div>
            </div>

            {/* Track List of the Group */}
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#080b0f] border-b border-white/[0.08] text-slate-400 font-mono text-[11px] z-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                  <tr>
                    <th className="py-2 px-3 w-10 text-center">#</th>
                    <th className="py-2 px-3">Título</th>
                    <th className="py-2 px-3">Cantante</th>
                    <th className="py-2 px-3">Grupo / Banda</th>
                    <th className="py-2 px-3">Álbum</th>
                    <th className="py-2 px-2 w-16 text-center">Año</th>
                    <th className="py-2 px-3">Género</th>
                    <th className="py-2 px-2 w-16 text-center">BPM</th>
                    <th className="py-2 px-2 w-14 text-center">Key</th>
                    <th className="py-2 px-3 w-16 text-right">Formato</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {activeGroup.tracks.map((track, idx) => {
                    const isThisTrackPlaying =
                      currentTrack?.path === track.path && isPlaying;
                    const isThisTrackCurrent = currentTrack?.path === track.path;

                    return (
                      <tr
                        key={track.path}
                        onDoubleClick={() => playTrack(track, activeGroup.tracks)}
                        className={`group cursor-pointer transition-colors ${
                          isThisTrackCurrent
                            ? "bg-emerald-950/40 text-emerald-200 ring-1 ring-inset ring-emerald-500/30"
                            : idx % 2 === 0
                            ? "bg-[#050505] hover:bg-[#0e141a]"
                            : "bg-[#080b0f] hover:bg-[#0e141a]"
                        }`}
                      >
                        <td className="py-2 px-3 text-center text-slate-500 font-mono text-[11px]">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playTrack(track, activeGroup.tracks);
                            }}
                            className="hover:text-emerald-400 transition-colors"
                            title="Reproducir pista"
                          >
                            {isThisTrackPlaying ? (
                              <span className="text-emerald-400 animate-pulse font-bold">▶</span>
                            ) : (
                              <span className="group-hover:hidden">{track.track_number || idx + 1}</span>
                            )}
                            <Play className="w-3.5 h-3.5 hidden group-hover:inline fill-emerald-400 text-emerald-400" />
                          </button>
                        </td>
                        <td className="py-2 px-3 font-semibold text-white">
                          {track.title || track.filename}
                        </td>
                        <td className="py-2 px-3 text-emerald-300 font-medium">
                          {track.artist || "Desconocido"}
                        </td>
                        <td className="py-2 px-3 text-slate-300">
                          {track.album_artist || "-"}
                        </td>
                        <td className="py-2 px-3 text-slate-400">
                          {track.album || "-"}
                        </td>
                        <td className="py-2 px-2 text-center text-slate-400 font-mono">
                          {track.year || "-"}
                        </td>
                        <td className="py-2 px-3 text-slate-400">
                          {track.genre || "-"}
                        </td>
                        <td className="py-2 px-2 text-center font-mono">
                          {track.bpm ? (
                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30 text-[11px] font-semibold">
                              {track.bpm.toFixed(1)}
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="py-2 px-2 text-center font-mono">
                          {track.initial_key ? (
                            <span className="px-1.5 py-0.5 rounded-md bg-sky-500/10 text-sky-400 ring-1 ring-sky-500/30 text-[11px] font-semibold">
                              {track.initial_key}
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-[10px] text-slate-500">
                          <span className="px-1 py-0.5 bg-black/60 rounded ring-1 ring-white/[0.06]">
                            {track.format}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-xs p-8 text-center">
            <Disc className="w-12 h-12 text-slate-700 mb-3" />
            <p className="font-semibold text-slate-400 text-sm">No hay canciones cargadas</p>
            <p className="mt-1">
              Selecciona una carpeta en la barra superior para explorar por artistas, sellos y géneros.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
