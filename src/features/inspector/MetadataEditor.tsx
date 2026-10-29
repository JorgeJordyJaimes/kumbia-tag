import React, { useState, useEffect } from "react";
import {
  Layers,
  Music2,
  Save,
  Tag,
  Loader2,
  Disc3,
  Mic,
  Music,
  Sparkles,
} from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { MetadataUpdate, AudioMetadata, BatchOperationReport } from "../../types";
import { CoverArtDropzone, DistinctCoverItem } from "./CoverArtDropzone";
import { FormatBadge } from "../../components/FormatBadge";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { setCachedCover, getTrackCoverBase64 } from "../../services/coverCache";
import { formatDurationMMSS } from "../../services/kumbiaSoundExport";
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

function getCommonBool(
  tracks: AudioMetadata[],
  getter: (t: AudioMetadata) => boolean | undefined | null
): boolean {
  if (tracks.length === 0) return false;
  const first = !!getter(tracks[0]);
  const allMatch = tracks.every((t) => !!getter(t) === first);
  return allMatch ? first : false;
}

export const MetadataEditor: React.FC = () => {
  const { tracks, selectedPaths, updateTracksFromUpdates, updateSingleTrackCover } = useLibraryStore();
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingCover, setIsSavingCover] = useState(false);
  const [saveProgress, setSaveProgress] = useState<{ current: number; total: number } | null>(null);

  // Selector de Pestañas: General vs Avanzadas (Catalogación Fonográfica Kumbia Sound)
  const [activeInspectorTab, setActiveInspectorTab] = useState<"general" | "advanced">("general");

  const selectedTracks = tracks.filter((t) => selectedPaths.has(t.path));
  const isSingle = selectedTracks.length === 1;
  const isMultiple = selectedTracks.length > 1;
  const current = isSingle ? selectedTracks[0] : null;

  // Form state - Campos Estándar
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

  // Form state - Campos Avanzados de Catalogación Fonográfica (Kumbia Sound)
  const [releaseFormat, setReleaseFormat] = useState<string>("45");
  const [physicalSide, setPhysicalSide] = useState<string>("A");
  const [vocalLead, setVocalLead] = useState<string>("");
  const [realComposer, setRealComposer] = useState<string>("");
  const [supportCredit, setSupportCredit] = useState<string>("");
  const [isCompilation, setIsCompilation] = useState<boolean>(false);
  const [isVariousArtists, setIsVariousArtists] = useState<boolean>(false);
  const [isSplitRelease, setIsSplitRelease] = useState<boolean>(false);
  const [isReissue, setIsReissue] = useState<boolean>(false);
  const [originalReleaseCatalog, setOriginalReleaseCatalog] = useState<string>("");
  const [isMedley, setIsMedley] = useState<boolean>(false);
  const [is45Only, setIs45Only] = useState<boolean>(false);
  const [isIncludedInLp, setIsIncludedInLp] = useState<boolean>(false);
  const [isExtractedFromLp, setIsExtractedFromLp] = useState<boolean>(false);
  const [relatedLpCatalog, setRelatedLpCatalog] = useState<string>("");
  const [isUnreleasedRecording, setIsUnreleasedRecording] = useState<boolean>(false);
  const [origin45Catalog, setOrigin45Catalog] = useState<string>("");
  const [agentNotes, setAgentNotes] = useState<string>("");

  // Escuchar eventos en vivo del backend para mostrar el progreso de guardado
  useTauriEvent<{ current: number; total: number; path: string }>(
    "save-metadata-progress",
    (payload) => {
      setSaveProgress({ current: payload.current, total: payload.total });
    }
  );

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

      // Campos fonográficos avanzados
      setReleaseFormat(current.release_format || "45");
      setPhysicalSide(
        current.physical_side || (current.release_format === "CD" ? "" : current.track_number === 2 ? "B" : "A")
      );
      setVocalLead(current.vocal_lead || "");
      setRealComposer(current.real_composer || current.composer || "");
      setSupportCredit(current.support_credit || current.composer || "");
      setIsCompilation(!!current.is_compilation);
      setIsVariousArtists(!!current.is_various_artists);
      setIsSplitRelease(!!current.is_split_release);
      setIsReissue(!!current.is_reissue);
      setOriginalReleaseCatalog(current.original_release_catalog || "");
      setIsMedley(!!current.is_medley);
      setIs45Only(!!current.is_45_only);
      setIsIncludedInLp(!!current.is_included_in_lp);
      setIsExtractedFromLp(!!current.is_extracted_from_lp);
      setRelatedLpCatalog(current.related_lp_catalog || "");
      setIsUnreleasedRecording(!!current.is_unreleased_recording);
      setOrigin45Catalog(current.origin_45_catalog || "");
      setAgentNotes(current.agent_notes || "");

      // Si la pista tiene letras pero se omitieron en la carga masiva, cargarlas bajo demanda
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

      // Campos fonográficos comunes
      setReleaseFormat(getCommonValue(selectedTracks, (t) => t.release_format) || "45");
      setPhysicalSide(getCommonValue(selectedTracks, (t) => t.physical_side));
      setVocalLead(getCommonValue(selectedTracks, (t) => t.vocal_lead));
      setRealComposer(getCommonValue(selectedTracks, (t) => t.real_composer));
      setSupportCredit(getCommonValue(selectedTracks, (t) => t.support_credit));
      setIsCompilation(getCommonBool(selectedTracks, (t) => t.is_compilation));
      setIsVariousArtists(getCommonBool(selectedTracks, (t) => t.is_various_artists));
      setIsSplitRelease(getCommonBool(selectedTracks, (t) => t.is_split_release));
      setIsReissue(getCommonBool(selectedTracks, (t) => t.is_reissue));
      setOriginalReleaseCatalog(getCommonValue(selectedTracks, (t) => t.original_release_catalog));
      setIsMedley(getCommonBool(selectedTracks, (t) => t.is_medley));
      setIs45Only(getCommonBool(selectedTracks, (t) => t.is_45_only));
      setIsIncludedInLp(getCommonBool(selectedTracks, (t) => t.is_included_in_lp));
      setIsExtractedFromLp(getCommonBool(selectedTracks, (t) => t.is_extracted_from_lp));
      setRelatedLpCatalog(getCommonValue(selectedTracks, (t) => t.related_lp_catalog));
      setIsUnreleasedRecording(getCommonBool(selectedTracks, (t) => t.is_unreleased_recording));
      setOrigin45Catalog(getCommonValue(selectedTracks, (t) => t.origin_45_catalog));
      setAgentNotes(getCommonValue(selectedTracks, (t) => t.agent_notes));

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
              setCoverBase64(unique[0].base64);
            } else {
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
    }
  }, [selectedTracks.length, selectedTracks.map((t) => t.path).sort().join("|")]);

  const handleSaveCoverOnly = async () => {
    if (selectedTracks.length === 0) return;
    const updates: MetadataUpdate[] = selectedTracks.map((track) => ({
      path: track.path,
      cover_bytes_base64: coverBase64 || "REMOVE",
    }));

    setIsSavingCover(true);
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke<BatchOperationReport>("save_tracks_metadata", { updates });

      updates.forEach((u) => {
        const val = u.cover_bytes_base64 === "REMOVE" ? null : u.cover_bytes_base64 ?? null;
        setCachedCover(u.path, val);
        updateSingleTrackCover(u.path, val);
      });

      setIsCoverModified(false);
    } catch (err) {
      console.error("Error al guardar solo carátula:", err);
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

        // Campos fonográficos Kumbia Sound
        update.release_format = releaseFormat || "45";
        update.physical_side = releaseFormat === "CD" ? "" : physicalSide || undefined;
        update.vocal_lead = vocalLead !== undefined ? vocalLead : undefined;
        update.real_composer = realComposer !== undefined ? realComposer : undefined;
        update.support_credit = supportCredit !== undefined ? supportCredit : undefined;
        update.is_compilation = isCompilation;
        update.is_various_artists = isVariousArtists;
        update.is_split_release = isSplitRelease;
        update.is_reissue = isReissue;
        update.original_release_catalog = originalReleaseCatalog || undefined;
        update.is_medley = isMedley;
        update.is_45_only = releaseFormat === "45" ? is45Only : false;
        update.is_included_in_lp = releaseFormat === "45" ? isIncludedInLp : false;
        update.is_extracted_from_lp = releaseFormat === "45" ? isExtractedFromLp : false;
        update.related_lp_catalog = releaseFormat === "45" ? relatedLpCatalog || undefined : undefined;
        update.is_unreleased_recording = releaseFormat !== "45" ? isUnreleasedRecording : false;
        update.origin_45_catalog = releaseFormat !== "45" ? origin45Catalog || undefined : undefined;
        update.agent_notes = agentNotes || undefined;
      } else {
        // Multi-track batch updates: apply non-empty or modified fields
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

        // Batch phonographic updates
        if (releaseFormat) update.release_format = releaseFormat;
        if (physicalSide.trim()) update.physical_side = releaseFormat === "CD" ? "" : physicalSide.trim();
        if (vocalLead.trim()) update.vocal_lead = vocalLead.trim();
        if (realComposer.trim()) update.real_composer = realComposer.trim();
        if (supportCredit.trim()) update.support_credit = supportCredit.trim();
        update.is_compilation = isCompilation;
        update.is_various_artists = isVariousArtists;
        update.is_split_release = isSplitRelease;
        update.is_reissue = isReissue;
        if (originalReleaseCatalog.trim()) update.original_release_catalog = originalReleaseCatalog.trim();
        update.is_medley = isMedley;
        if (releaseFormat === "45") {
          update.is_45_only = is45Only;
          update.is_included_in_lp = isIncludedInLp;
          update.is_extracted_from_lp = isExtractedFromLp;
          if (relatedLpCatalog.trim()) update.related_lp_catalog = relatedLpCatalog.trim();
        } else {
          update.is_unreleased_recording = isUnreleasedRecording;
          if (origin45Catalog.trim()) update.origin_45_catalog = origin45Catalog.trim();
        }
        if (agentNotes.trim()) update.agent_notes = agentNotes.trim();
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

      successfulUpdates.forEach((u) => {
        if (u.cover_bytes_base64 !== undefined) {
          const val = u.cover_bytes_base64 === "REMOVE" ? null : u.cover_bytes_base64 ?? null;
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

  // Estados sucios avanzados
  const isDirtyReleaseFormat = isSingle && current ? releaseFormat !== (current.release_format || "45") : false;
  const isDirtyPhysicalSide = isSingle && current ? physicalSide !== (current.physical_side || (current.track_number === 2 ? "B" : "A")) : false;
  const isDirtyVocalLead = isSingle && current ? vocalLead !== (current.vocal_lead || "") : false;
  const isDirtyRealComposer = isSingle && current ? realComposer !== (current.real_composer || current.composer || "") : false;
  const isDirtySupportCredit = isSingle && current ? supportCredit !== (current.support_credit || current.composer || "") : false;
  const isDirtyCompilation = isSingle && current ? isCompilation !== (!!current.is_compilation) : false;
  const isDirtyVariousArtists = isSingle && current ? isVariousArtists !== (!!current.is_various_artists) : false;
  const isDirtySplitRelease = isSingle && current ? isSplitRelease !== (!!current.is_split_release) : false;
  const isDirtyReissue = isSingle && current ? isReissue !== (!!current.is_reissue) : false;
  const isDirtyOriginalCatalog = isSingle && current ? originalReleaseCatalog !== (current.original_release_catalog || "") : false;
  const isDirtyMedley = isSingle && current ? isMedley !== (!!current.is_medley) : false;
  const isDirtyAgentNotes = isSingle && current ? agentNotes !== (current.agent_notes || "") : false;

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
    isDirtyReleaseFormat,
    isDirtyPhysicalSide,
    isDirtyVocalLead,
    isDirtyRealComposer,
    isDirtySupportCredit,
    isDirtyCompilation,
    isDirtyVariousArtists,
    isDirtySplitRelease,
    isDirtyReissue,
    isDirtyOriginalCatalog,
    isDirtyMedley,
    isDirtyAgentNotes,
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

    setReleaseFormat(current.release_format || "45");
    setPhysicalSide(current.physical_side || (current.track_number === 2 ? "B" : "A"));
    setVocalLead(current.vocal_lead || "");
    setRealComposer(current.real_composer || current.composer || "");
    setSupportCredit(current.support_credit || current.composer || "");
    setIsCompilation(!!current.is_compilation);
    setIsVariousArtists(!!current.is_various_artists);
    setIsSplitRelease(!!current.is_split_release);
    setIsReissue(!!current.is_reissue);
    setOriginalReleaseCatalog(current.original_release_catalog || "");
    setIsMedley(!!current.is_medley);
    setIs45Only(!!current.is_45_only);
    setIsIncludedInLp(!!current.is_included_in_lp);
    setIsExtractedFromLp(!!current.is_extracted_from_lp);
    setRelatedLpCatalog(current.related_lp_catalog || "");
    setIsUnreleasedRecording(!!current.is_unreleased_recording);
    setOrigin45Catalog(current.origin_45_catalog || "");
    setAgentNotes(current.agent_notes || "");
  };

  // Progreso calculado para el botón de guardado
  const progressPercent = saveProgress && saveProgress.total > 0
    ? Math.round((saveProgress.current / saveProgress.total) * 100)
    : 0;

  // Formatos dinámicos
  const is45Format = releaseFormat === "45";
  const isCdFormat = releaseFormat === "CD";

  // Duración formateada en MM:SS
  const durationMMSS = formatDurationMMSS(current?.duration_secs);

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

      {/* Pestañas de Navegación: General vs Avanzadas */}
      <div className="flex border-b border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-[#070a0e] px-2 pt-1 gap-1 flex-shrink-0">
        <button
          type="button"
          onClick={() => setActiveInspectorTab("general")}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-t-md border-b-2 transition flex items-center justify-center gap-1.5 ${
            activeInspectorTab === "general"
              ? "text-emerald-500 border-emerald-500 bg-white dark:bg-[#0B0F12]"
              : "text-slate-400 hover:text-slate-200 border-transparent hover:bg-white/[0.03]"
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          <span>General</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveInspectorTab("advanced")}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-t-md border-b-2 transition flex items-center justify-center gap-1.5 ${
            activeInspectorTab === "advanced"
              ? "text-emerald-500 border-emerald-500 bg-white dark:bg-[#0B0F12]"
              : "text-slate-400 hover:text-slate-200 border-transparent hover:bg-white/[0.03]"
          }`}
        >
          <Disc3 className="w-3.5 h-3.5" />
          <span>Avanzadas</span>
          <span className="px-1 py-0.2 rounded text-[9px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            {releaseFormat}
          </span>
        </button>
      </div>

      {/* Editor Form */}
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* =========================================================================
            PESTAÑA 1: GENERAL (Convencional)
        ========================================================================= */}
        {activeInspectorTab === "general" && (
          <div className="space-y-3 animate-fade-in">
            {/* Dropzone de Carátula */}
            <CoverArtDropzone
              coverBase64={coverBase64}
              distinctCovers={distinctCovers}
              isLoadingCovers={isLoadingCovers}
              onCoverChange={(val) => {
                setCoverBase64(val);
                if (val) setDistinctCovers([]);
                setIsCoverModified(true);
              }}
              onSaveCoverOnly={handleSaveCoverOnly}
              isSavingCover={isSavingCover}
              isCoverModified={isCoverModified}
              isMultiple={isMultiple}
              selectedCount={selectedTracks.length}
            />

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

              {/* 2. Cantante y Grupo */}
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

              {/* 4. Año y Pistas */}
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

              {/* 5. Sello y Catálogo */}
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

              {/* 6. BPM y Clave Camelot */}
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

              {/* 8. Compositor y Conductor */}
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

              {/* Letra de la canción */}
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
          </div>
        )}

        {/* =========================================================================
            PESTAÑA 2: AVANZADAS (Sistema de Catalogación Fonográfica Kumbia Sound)
        ========================================================================= */}
        {activeInspectorTab === "advanced" && (
          <div className="space-y-3.5 animate-fade-in">
            {/* 1. Selector Obligatorio de Formato de Soporte Físico */}
            <div className="space-y-1 bg-emerald-500/10 p-2.5 rounded-lg border border-emerald-500/30 shadow-sm">
              <label className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center justify-between">
                <span>Formato de Origen (Soporte Físico)</span>
                <span className="text-[10px] font-mono font-bold text-emerald-500 uppercase">Obligatorio</span>
              </label>
              <div className="grid grid-cols-5 gap-1 bg-white dark:bg-[#050505] p-1 rounded-md border border-slate-200 dark:border-white/10">
                {(["45", "LP", "EP", "CASSETE", "CD"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      setReleaseFormat(fmt);
                      if (fmt === "CD") {
                        setPhysicalSide("");
                      } else if (!physicalSide || (physicalSide !== "A" && physicalSide !== "B")) {
                        setPhysicalSide("A");
                      }
                    }}
                    className={`py-1 text-center font-mono text-[11px] font-bold rounded transition ${
                      releaseFormat === fmt
                        ? "bg-emerald-500 text-white shadow"
                        : "text-slate-500 hover:text-slate-200 hover:bg-white/[0.05]"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">
                {is45Format
                  ? "Single 45 RPM: activa banderas de origen y LP relacionado"
                  : isCdFormat
                  ? "Disco Compacto: pistas correlativas continuas (Lado Físico vacío)"
                  : "Álbum en Vinilo / Casete: pistas con división por Lado A y Lado B"}
              </p>
            </div>

            {/* SECCIÓN A: Metadatos a nivel de Álbum / Lanzamiento */}
            <div className="space-y-2.5 p-2.5 rounded-lg bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-white/[0.08]">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider pb-1 border-b border-slate-200 dark:border-white/10">
                <Disc3 className="w-3.5 h-3.5" />
                <span>A. Lanzamiento / Álbum (Sesión)</span>
              </div>

              {/* Nombre Álbum & Grupo Álbum */}
              <div className="space-y-1">
                <Input
                  label="Nombre del Álbum"
                  value={album}
                  onChange={(e) => setAlbum(e.target.value)}
                  isDirty={isDirtyAlbum}
                  placeholder={is45Format ? "En 45 RPM: 'Lado A / Lado B' (auto si vacío)" : "Título del álbum"}
                />
                {is45Format && !album.trim() && (
                  <p className="text-[10px] text-amber-500/90 italic pl-1">
                    ⚡ Se autogenerará como &quot;Tema Lado A / Tema Lado B&quot; al exportar.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Grupo Principal (Álbum)"
                  value={albumArtist}
                  onChange={(e) => setAlbumArtist(e.target.value)}
                  isDirty={isDirtyAlbumArtist}
                  placeholder="Los Destellos o Varios Artistas"
                />
                <Input
                  label="Año Prensaje"
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  isDirty={isDirtyYear}
                  placeholder="1975"
                  className="font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Número Catálogo Físico"
                  value={catalogNumber}
                  onChange={(e) => setCatalogNumber(e.target.value)}
                  isDirty={isDirtyCatalog}
                  placeholder="LPS-2001, VIR-1024"
                  className="font-mono text-amber-500 dark:text-amber-300 font-semibold"
                />
                <Input
                  label="Sello Editor"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  isDirty={isDirtyPublisher}
                  placeholder="Infopesa, Virrey, Sono Radio"
                />
              </div>

              {/* Banderas Booleanas del Álbum */}
              <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-white/10">
                <span className="text-[10.5px] font-semibold text-slate-700 dark:text-slate-300">
                  Características de Edición:
                </span>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <label className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-white/[0.04]">
                    <input
                      type="checkbox"
                      checked={isCompilation}
                      onChange={(e) => setIsCompilation(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-500 focus:ring-0"
                    />
                    <span className="text-slate-700 dark:text-slate-300">Recopilatorio</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-white/[0.04]">
                    <input
                      type="checkbox"
                      checked={isVariousArtists}
                      onChange={(e) => setIsVariousArtists(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-500 focus:ring-0"
                    />
                    <span className="text-slate-700 dark:text-slate-300">Varios Artistas</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-white/[0.04]">
                    <input
                      type="checkbox"
                      checked={isSplitRelease}
                      onChange={(e) => setIsSplitRelease(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-500 focus:ring-0"
                    />
                    <span className="text-slate-700 dark:text-slate-300">Disco Split (Caras compartidas)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-white/[0.04]">
                    <input
                      type="checkbox"
                      checked={isReissue}
                      onChange={(e) => setIsReissue(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-500 focus:ring-0"
                    />
                    <span className="text-slate-700 dark:text-slate-300">Es Reedición</span>
                  </label>
                </div>

                {/* Si es reedición, mostrar campo de catálogo original */}
                {isReissue && (
                  <div className="pt-1 animate-fade-in">
                    <Input
                      label="Catálogo Edición Original"
                      value={originalReleaseCatalog}
                      onChange={(e) => setOriginalReleaseCatalog(e.target.value)}
                      isDirty={isDirtyOriginalCatalog}
                      placeholder="Catálogo de la 1ra edición (ej. LPS-001)"
                      className="font-mono"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* SECCIÓN B: Metadatos a nivel de Pista */}
            <div className="space-y-2.5 p-2.5 rounded-lg bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-white/[0.08]">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider pb-1 border-b border-slate-200 dark:border-white/10">
                <Music className="w-3.5 h-3.5" />
                <span>B. Pista Particular (Fonograma)</span>
              </div>

              {/* Lado Físico y Pista Número */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Lado Físico
                  </label>
                  {isCdFormat ? (
                    <div className="px-2 py-1.5 rounded bg-slate-200/60 dark:bg-white/[0.04] text-slate-500 text-[11px] font-mono text-center">
                      (No aplica en CD)
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1 bg-white dark:bg-[#070a0e] p-0.5 rounded border border-slate-300 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => setPhysicalSide("A")}
                        className={`py-1 text-center font-mono font-bold text-xs rounded transition ${
                          physicalSide === "A"
                            ? "bg-sky-500 text-white shadow"
                            : "text-slate-500 hover:text-slate-200"
                        }`}
                      >
                        Lado A
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhysicalSide("B")}
                        className={`py-1 text-center font-mono font-bold text-xs rounded transition ${
                          physicalSide === "B"
                            ? "bg-sky-500 text-white shadow"
                            : "text-slate-500 hover:text-slate-200"
                        }`}
                      >
                        Lado B
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <Input
                    label="Pista Número"
                    type="number"
                    disabled={isMultiple}
                    value={trackNumber}
                    onChange={(e) => setTrackNumber(e.target.value)}
                    isDirty={isDirtyTrackNumber}
                    placeholder="1"
                    className="font-mono text-center"
                  />
                </div>
              </div>

              {/* Título & Grupo Intérprete */}
              <Input
                label="Título de la Canción"
                disabled={isMultiple}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                isDirty={isDirtyTitle}
                placeholder="Título de la obra"
              />

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Grupo Intérprete
                  </label>
                  {albumArtist && (
                    <button
                      type="button"
                      onClick={() => setArtist(albumArtist)}
                      className="text-[10px] text-emerald-500 hover:underline"
                    >
                      Heredar del Álbum
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  placeholder="Agrupación que ejecuta la pista"
                  className={`w-full bg-white dark:bg-[#070a0e] ring-1 ring-slate-300 dark:ring-white/10 px-2.5 py-1.5 rounded-md text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-emerald-500/50 ${
                    isDirtyArtist ? "ring-amber-400/60 bg-amber-950/10" : ""
                  }`}
                />
              </div>

              {/* Voz (Vocalista Principal / Instrumental) */}
              <div className="space-y-1 bg-white dark:bg-[#070a0e] p-2 rounded-md border border-slate-200 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-sky-400" />
                    <span>Voz (Cantante Principal)</span>
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setVocalLead("Instrumental")}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                        vocalLead.toLowerCase() === "instrumental"
                          ? "bg-amber-500 text-white border-amber-600"
                          : "bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-400 border-slate-300 dark:border-white/10 hover:text-white"
                      }`}
                    >
                      Instrumental
                    </button>
                    {vocalLead && (
                      <button
                        type="button"
                        onClick={() => setVocalLead("")}
                        className="px-1 py-0.5 rounded text-[9px] text-slate-400 hover:text-red-400"
                      >
                        Limpiar
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  value={vocalLead}
                  onChange={(e) => setVocalLead(e.target.value)}
                  placeholder="Nombre del cantante, o dejar vacío si desconocido"
                  className={`w-full bg-white dark:bg-[#050505] ring-1 ring-slate-300 dark:ring-white/10 px-2 py-1 rounded text-xs text-slate-900 dark:text-slate-200 focus:outline-none ${
                    isDirtyVocalLead ? "ring-amber-400/60 bg-amber-950/10" : ""
                  }`}
                />
              </div>

              {/* Compositor Real y Crédito de Soporte */}
              <div className="space-y-2">
                <Input
                  label="Compositor Real (Nombre Biográfico)"
                  value={realComposer}
                  onChange={(e) => setRealComposer(e.target.value)}
                  isDirty={isDirtyRealComposer}
                  placeholder="ej. Enrique Delgado Montes"
                />
                <Input
                  label="Crédito Soporte (Impreso en Disco)"
                  value={supportCredit}
                  onChange={(e) => setSupportCredit(e.target.value)}
                  isDirty={isDirtySupportCredit}
                  placeholder="ej. Seudónimos: E. Delgado, V. Casahuamán"
                />
              </div>

              {/* Subgénero, Duración MM:SS y Clave Camelot */}
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Género / Subgénero"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  isDirty={isDirtyGenre}
                  placeholder="Cumbia Costeña, Cumbia Andina"
                />
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Duración MM:SS
                  </label>
                  <div className="w-full bg-slate-100 dark:bg-[#070a0e] border border-slate-300 dark:border-white/10 px-2.5 py-1.5 rounded-md text-xs font-mono font-bold text-emerald-500 text-center">
                    {durationMMSS}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="BPM (Tempo)"
                  type="number"
                  step="1"
                  value={bpm}
                  onChange={(e) => setBpm(e.target.value)}
                  isDirty={isDirtyBpm}
                  placeholder="105"
                  className="font-mono text-amber-500 font-bold text-center"
                />
                <Input
                  label="Tono Camelot"
                  value={initialKey}
                  onChange={(e) => setInitialKey(e.target.value)}
                  isDirty={isDirtyKey}
                  placeholder="8A, 11B, 4A"
                  className="font-mono text-sky-400 font-bold text-center"
                />
              </div>

              {/* Banderas Condicionales por Formato */}
              <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    Banderas Especiales ({releaseFormat})
                  </span>
                  <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMedley}
                      onChange={(e) => setIsMedley(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-500 focus:ring-0"
                    />
                    <span className="font-semibold text-amber-500">Es Mosaico (Popurrí)</span>
                  </label>
                </div>

                {/* Banderas específicas para Singles 45 RPM */}
                {is45Format && (
                  <div className="p-2 rounded bg-amber-500/10 border border-amber-500/30 space-y-2 animate-fade-in">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500">
                      Banderas Exclusivas de 45 RPM:
                    </span>
                    <div className="space-y-1 text-[11px]">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={is45Only}
                          onChange={(e) => setIs45Only(e.target.checked)}
                          className="rounded border-slate-300 text-amber-500 focus:ring-0"
                        />
                        <span>Solo en 45 (Jamás incluido en LP posterior)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isIncludedInLp}
                          onChange={(e) => setIsIncludedInLp(e.target.checked)}
                          className="rounded border-slate-300 text-amber-500 focus:ring-0"
                        />
                        <span>Incluido en LP (Posteriormente formó parte de LP)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isExtractedFromLp}
                          onChange={(e) => setIsExtractedFromLp(e.target.checked)}
                          className="rounded border-slate-300 text-amber-500 focus:ring-0"
                        />
                        <span>Extraído de LP (Nació en LP, single promocional)</span>
                      </label>
                    </div>

                    {(isIncludedInLp || isExtractedFromLp) && (
                      <div className="pt-1">
                        <Input
                          label="LP Relacionado (Catálogo)"
                          value={relatedLpCatalog}
                          onChange={(e) => setRelatedLpCatalog(e.target.value)}
                          placeholder="Catálogo del LP asociado (ej. LPS-005)"
                          className="font-mono"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Banderas para Álbumes (LP, EP, Cassette, CD) */}
                {!is45Format && (
                  <div className="p-2 rounded bg-sky-500/10 border border-sky-500/30 space-y-2 animate-fade-in">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                      Banderas Exclusivas de Álbum / CD:
                    </span>
                    <label className="flex items-center gap-2 cursor-pointer text-[11px]">
                      <input
                        type="checkbox"
                        checked={isUnreleasedRecording}
                        onChange={(e) => setIsUnreleasedRecording(e.target.checked)}
                        className="rounded border-slate-300 text-sky-500 focus:ring-0"
                      />
                      <span>Grabación Inédita (Grabado para el álbum, no existía en 45)</span>
                    </label>

                    {!isUnreleasedRecording && (
                      <Input
                        label="Single Origen (Catálogo 45 RPM)"
                        value={origin45Catalog}
                        onChange={(e) => setOrigin45Catalog(e.target.value)}
                        placeholder="Catálogo del 45 RPM previo (si provino de single)"
                        className="font-mono"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* SECCIÓN C: Documentación y Notas para el Agente */}
            <div className="space-y-2.5 p-2.5 rounded-lg bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-white/[0.08]">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider pb-1 border-b border-slate-200 dark:border-white/10">
                <Sparkles className="w-3.5 h-3.5" />
                <span>C. Instrucciones IA e Investigación</span>
              </div>

              {/* Nota para el Agente */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Nota para el Agente de IA
                  </label>
                  {isDirtyAgentNotes && (
                    <span className="text-[9px] text-amber-400 font-mono font-semibold">MODIFICADO</span>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={agentNotes}
                  onChange={(e) => setAgentNotes(e.target.value)}
                  placeholder="ej. Desglose de mosaico: '1. Colegiala (01:10) / 2. Cariñito (00:55)', advertencias..."
                  className="w-full bg-white dark:bg-[#070a0e] ring-1 ring-slate-300 dark:ring-white/10 px-2.5 py-1.5 rounded-md text-xs font-mono text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none transition resize-y"
                />
              </div>

              {/* Comentarios de Investigación */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Comentarios y Notas Históricas
                </label>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Notas de prensaje, matriz, anécdotas..."
                  className="w-full bg-white dark:bg-[#070a0e] ring-1 ring-slate-300 dark:ring-white/10 px-2.5 py-1.5 rounded-md text-xs font-mono text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none transition resize-y"
                />
              </div>
            </div>
          </div>
        )}

        {/* Barra de Progreso y Botón de Guardar Etiquetas */}
        <div className="pt-2 sticky bottom-0 bg-gradient-to-t from-white via-white/95 to-transparent dark:from-[#050505] dark:via-[#070a0e] dark:to-transparent pb-1.5 space-y-1.5 z-10">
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
