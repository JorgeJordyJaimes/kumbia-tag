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
  Star,
  X,
  UploadCloud,
  Maximize2,
  Zap,
  AudioLines,
} from "lucide-react";
import { ExpandedTextModal } from "./ExpandedTextModal";
import { parseMikComment } from "../discrepancy-analyzer/mikCommentCleaner";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { MetadataUpdate } from "../../types";
import { CoverArtDropzone, DistinctCoverItem } from "./CoverArtDropzone";
import { FormatBadge } from "../../components/FormatBadge";
import { Button } from "../../components/Button";
import { Input, VARIOS_SIN_CAMBIAR } from "../../components/Input";
import { setCachedCover, getTrackCoverBase64 } from "../../services/coverCache";
import { formatDurationMMSS } from "../../services/kumbiaSoundExport";
import { useTauriEvent } from "../../hooks/useTauriEvent";
import { readTextFileWithEncodingFallback } from "../../lib/fileEncoding";
import { ipc, IPC_EVENTS } from "../../lib/ipc";
import { getCommonBool, getCommonValue } from "./fieldUtils";
import { parseLrc } from "../../services/lyricsService";
import {
  chooseCalibrationMode,
  openCalibration,
} from "../lyrics-calibration/openCalibration";
import { onCalibrationSaved } from "../lyrics-calibration/calibrationEvents";

export const MetadataEditor: React.FC = () => {
  const { tracks, selectedPaths, updateTracksFromUpdates, updateSingleTrackCover } = useLibraryStore();
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingCover, setIsSavingCover] = useState(false);
  const [saveProgress, setSaveProgress] = useState<{ current: number; total: number } | null>(null);

  // Selector de Pestañas: General vs Avanzadas (Catalogación Fonográfica Kumbia Sound)
  const [activeInspectorTab, setActiveInspectorTab] = useState<"general" | "advanced">("general");

  // Modal frontal de edición extendida para Letra o Comentario
  const [expandedModalField, setExpandedModalField] = useState<"lyrics" | "comment" | null>(null);

  // Rastreo de campos modificados activamente para guardado atómico en lote
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());

  const markTouched = (fieldName: string) => {
    setTouchedFields((prev) => {
      if (prev.has(fieldName)) return prev;
      const next = new Set(prev);
      next.add(fieldName);
      return next;
    });
  };

  const selectedTracks = tracks.filter((t) => selectedPaths.has(t.path));
  const isSingle = selectedTracks.length === 1;
  const isMultiple = selectedTracks.length > 1;
  const current = isSingle ? selectedTracks[0] : null;
  const isBasicOnlyFormat =
    selectedTracks.length > 0 &&
    selectedTracks.every((track) =>
      ["WMA", "ASF"].includes((track.format || "").toUpperCase())
    );

  // WMA/ASF no escriben campos fonográficos: evitar que el usuario edite una pestaña engañosa.
  useEffect(() => {
    if (isBasicOnlyFormat && activeInspectorTab === "advanced") {
      setActiveInspectorTab("general");
    }
  }, [isBasicOnlyFormat, activeInspectorTab]);

  // El estudio de calibración guarda la letra fuera de este formulario: al
  // recibir el aviso se refresca el texto y se descarta su marca de sucio,
  // sin tocar el resto de campos que el usuario tenga a medio editar.
  const calibrationPath = current?.path;
  useEffect(() => {
    if (!calibrationPath) return;
    return onCalibrationSaved((payload) => {
      if (payload.path !== calibrationPath) return;
      setLyrics(payload.lrc);
      setTouchedFields((prev) => {
        if (!prev.has("lyrics")) return prev;
        const next = new Set(prev);
        next.delete("lyrics");
        return next;
      });
    });
  }, [calibrationPath]);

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
  const [energyLevel, setEnergyLevel] = useState<string>("");
  const [rating, setRating] = useState<number>(0);
  const [ratingMixed, setRatingMixed] = useState<boolean>(false);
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
    IPC_EVENTS.saveMetadataProgress,
    (payload) => {
      setSaveProgress({ current: payload.current, total: payload.total });
    }
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        const form = document.querySelector("form");
        if (form) {
          form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    setIsCoverModified(false);
    setTouchedFields(new Set());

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
      setEnergyLevel(current.energy_level ? current.energy_level.toString() : "");
      setRating(current.rating ?? 0);
      setRatingMixed(false);
      setComposer(current.composer || "");
      setConductor(current.conductor || "");
      setPublisher(current.publisher || "");
      setLyrics(current.lyrics || "");

      // Campos fonográficos avanzados
      setReleaseFormat(current.release_format || "45");
      setPhysicalSide(
        current.physical_side || (current.release_format === "CD" ? "" : current.track_number === 2 ? "B" : "A")
      );
      setVocalLead(current.vocal_lead || current.album_artist || current.artist || "");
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
            const res = await ipc.tags.readTracksMetadata([current.path]);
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
      setTitle(getCommonValue(selectedTracks, (t) => t.title));
      setArtist(getCommonValue(selectedTracks, (t) => t.artist));
      setAlbum(getCommonValue(selectedTracks, (t) => t.album));
      setAlbumArtist(getCommonValue(selectedTracks, (t) => t.album_artist));
      setYear(getCommonValue(selectedTracks, (t) => t.year));
      setGenre(getCommonValue(selectedTracks, (t) => t.genre));
      setTrackNumber(getCommonValue(selectedTracks, (t) => t.track_number));
      setTotalTracks(getCommonValue(selectedTracks, (t) => t.total_tracks));
      setComment(getCommonValue(selectedTracks, (t) => t.comment));
      setCatalogNumber(getCommonValue(selectedTracks, (t) => t.catalog_number));
      setBpm(getCommonValue(selectedTracks, (t) => (t.bpm ? t.bpm.toFixed(1) : "")));
      setInitialKey(getCommonValue(selectedTracks, (t) => t.initial_key));
      setEnergyLevel(getCommonValue(selectedTracks, (t) => (t.energy_level ? t.energy_level.toString() : "")));
      {
        const firstRating = selectedTracks[0]?.rating ?? 0;
        const mixedRating = selectedTracks.some(
          (t) => (t.rating ?? 0) !== firstRating
        );
        setRating(mixedRating ? 0 : firstRating);
        setRatingMixed(mixedRating);
      }
      setComposer(getCommonValue(selectedTracks, (t) => t.composer));
      setConductor(getCommonValue(selectedTracks, (t) => t.conductor));
      setPublisher(getCommonValue(selectedTracks, (t) => t.publisher));
      setLyrics(getCommonValue(selectedTracks, (t) => t.lyrics));

      // Campos fonográficos comunes
      setReleaseFormat(getCommonValue(selectedTracks, (t) => t.release_format) || "45");
      setPhysicalSide(getCommonValue(selectedTracks, (t) => t.physical_side));
      setVocalLead(getCommonValue(selectedTracks, (t) => t.vocal_lead || t.album_artist || t.artist));
      setRealComposer(getCommonValue(selectedTracks, (t) => t.real_composer || t.composer));
      setSupportCredit(getCommonValue(selectedTracks, (t) => t.support_credit || t.composer));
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
      await ipc.tags.saveTracksMetadata(updates);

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
        update.title = title.trim();
        update.artist = artist.trim();
        update.album = album.trim();
        update.album_artist = albumArtist.trim();
        update.year = year.trim() ? parseInt(year, 10) : 0;
        update.genre = genre.trim();
        update.track_number = trackNumber.trim() ? parseInt(trackNumber, 10) : 0;
        update.total_tracks = totalTracks.trim() ? parseInt(totalTracks, 10) : 0;
        update.comment = comment.trim();
        update.catalog_number = catalogNumber.trim();
        update.composer = composer.trim();
        update.conductor = conductor.trim();
        update.publisher = publisher.trim();
        update.bpm = bpm.trim() ? parseFloat(bpm) : 0;
        update.initial_key = initialKey.trim();
        const parsedEnergy = energyLevel.trim() ? parseInt(energyLevel, 10) : 0;
        update.energy_level =
          !isNaN(parsedEnergy) && parsedEnergy >= 1 && parsedEnergy <= 10 ? parsedEnergy : 0;
        update.rating = Math.max(0, Math.min(5, Math.round(rating)));
        update.lyrics = lyrics.trim();
        if (isCoverModified) {
          update.cover_bytes_base64 = coverBase64 || "REMOVE";
        }

        // Campos fonográficos Kumbia Sound
        update.release_format = releaseFormat || "45";
        update.physical_side = releaseFormat === "CD" ? "" : physicalSide;
        update.vocal_lead = vocalLead.trim();
        if (touchedFields.has("vocalLead") && !touchedFields.has("albumArtist") && vocalLead.toLowerCase() !== "instrumental" && vocalLead.trim().length > 0) {
          update.album_artist = vocalLead.trim();
        }
        update.real_composer = realComposer.trim();
        update.support_credit = supportCredit.trim();
        update.is_compilation = isCompilation;
        update.is_various_artists = isVariousArtists;
        update.is_split_release = isSplitRelease;
        update.is_reissue = isReissue;
        update.original_release_catalog = originalReleaseCatalog.trim();
        update.is_medley = isMedley;
        update.is_45_only = releaseFormat === "45" ? is45Only : false;
        update.is_included_in_lp = releaseFormat === "45" ? isIncludedInLp : false;
        update.is_extracted_from_lp = releaseFormat === "45" ? isExtractedFromLp : false;
        update.related_lp_catalog = releaseFormat === "45" ? relatedLpCatalog.trim() : "";
        update.is_unreleased_recording = releaseFormat !== "45" ? isUnreleasedRecording : false;
        update.origin_45_catalog = releaseFormat !== "45" ? origin45Catalog.trim() : "";
        update.agent_notes = agentNotes.trim();
      } else {
        // Multi-track batch updates: solo aplicar campos modificados que difieren de VARIOS_SIN_CAMBIAR
        if (touchedFields.has("title") && title !== VARIOS_SIN_CAMBIAR) {
          update.title = title.trim();
        }
        if (touchedFields.has("artist") && artist !== VARIOS_SIN_CAMBIAR) {
          update.artist = artist.trim();
        }
        if (touchedFields.has("album") && album !== VARIOS_SIN_CAMBIAR) {
          update.album = album.trim();
        }
        if (touchedFields.has("albumArtist") && albumArtist !== VARIOS_SIN_CAMBIAR) {
          update.album_artist = albumArtist.trim();
        }
        if (touchedFields.has("year") && year !== VARIOS_SIN_CAMBIAR) {
          update.year = year.trim() ? parseInt(year, 10) : 0;
        }
        if (touchedFields.has("genre") && genre !== VARIOS_SIN_CAMBIAR) {
          update.genre = genre.trim();
        }
        if (touchedFields.has("trackNumber") && trackNumber !== VARIOS_SIN_CAMBIAR) {
          update.track_number = trackNumber.trim() ? parseInt(trackNumber, 10) : 0;
        }
        if (touchedFields.has("totalTracks") && totalTracks !== VARIOS_SIN_CAMBIAR) {
          update.total_tracks = totalTracks.trim() ? parseInt(totalTracks, 10) : 0;
        }
        if (touchedFields.has("comment") && comment !== VARIOS_SIN_CAMBIAR) {
          update.comment = comment.trim(); // Vaciado propaga eliminación masiva
        }
        if (touchedFields.has("catalogNumber") && catalogNumber !== VARIOS_SIN_CAMBIAR) {
          update.catalog_number = catalogNumber.trim();
        }
        if (touchedFields.has("composer") && composer !== VARIOS_SIN_CAMBIAR) {
          update.composer = composer.trim();
        }
        if (touchedFields.has("conductor") && conductor !== VARIOS_SIN_CAMBIAR) {
          update.conductor = conductor.trim();
        }
        if (touchedFields.has("publisher") && publisher !== VARIOS_SIN_CAMBIAR) {
          update.publisher = publisher.trim();
        }
        if (touchedFields.has("bpm") && bpm !== VARIOS_SIN_CAMBIAR) {
          update.bpm = bpm.trim() ? parseFloat(bpm) : 0;
        }
        if (touchedFields.has("initialKey") && initialKey !== VARIOS_SIN_CAMBIAR) {
          update.initial_key = initialKey.trim();
        }
        if (touchedFields.has("energyLevel") && energyLevel !== VARIOS_SIN_CAMBIAR) {
          const parsedEnergy = energyLevel.trim() ? parseInt(energyLevel, 10) : 0;
          update.energy_level =
            !isNaN(parsedEnergy) && parsedEnergy >= 1 && parsedEnergy <= 10 ? parsedEnergy : 0;
        }
        if (touchedFields.has("lyrics") && lyrics !== VARIOS_SIN_CAMBIAR) {
          update.lyrics = lyrics.trim();
        }
        if (touchedFields.has("rating")) {
          update.rating = Math.max(0, Math.min(5, Math.round(rating)));
        }
        if (isCoverModified) {
          update.cover_bytes_base64 = coverBase64 || "REMOVE";
        }

        // Batch phonographic updates
        if (touchedFields.has("releaseFormat") && releaseFormat !== VARIOS_SIN_CAMBIAR) {
          update.release_format = releaseFormat;
        }
        if (touchedFields.has("physicalSide") && physicalSide !== VARIOS_SIN_CAMBIAR) {
          update.physical_side = releaseFormat === "CD" ? "" : physicalSide.trim();
        }
        if (touchedFields.has("vocalLead") && vocalLead !== VARIOS_SIN_CAMBIAR) {
          update.vocal_lead = vocalLead.trim();
        if (touchedFields.has("vocalLead") && !touchedFields.has("albumArtist") && vocalLead.toLowerCase() !== "instrumental" && vocalLead.trim().length > 0) {
          update.album_artist = vocalLead.trim();
        }
        }
        if (touchedFields.has("realComposer") && realComposer !== VARIOS_SIN_CAMBIAR) {
          update.real_composer = realComposer.trim();
        }
        if (touchedFields.has("supportCredit") && supportCredit !== VARIOS_SIN_CAMBIAR) {
          update.support_credit = supportCredit.trim();
        }
        if (touchedFields.has("isCompilation")) update.is_compilation = isCompilation;
        if (touchedFields.has("isVariousArtists")) update.is_various_artists = isVariousArtists;
        if (touchedFields.has("isSplitRelease")) update.is_split_release = isSplitRelease;
        if (touchedFields.has("isReissue")) update.is_reissue = isReissue;
        if (touchedFields.has("originalReleaseCatalog") && originalReleaseCatalog !== VARIOS_SIN_CAMBIAR) {
          update.original_release_catalog = originalReleaseCatalog.trim();
        }
        if (touchedFields.has("isMedley")) update.is_medley = isMedley;
        if (releaseFormat === "45") {
          if (touchedFields.has("is45Only")) update.is_45_only = is45Only;
          if (touchedFields.has("isIncludedInLp")) update.is_included_in_lp = isIncludedInLp;
          if (touchedFields.has("isExtractedFromLp")) update.is_extracted_from_lp = isExtractedFromLp;
          if (relatedLpCatalog.trim()) update.related_lp_catalog = relatedLpCatalog.trim();
        } else {
          if (touchedFields.has("isUnreleasedRecording")) update.is_unreleased_recording = isUnreleasedRecording;
          if (origin45Catalog.trim()) update.origin_45_catalog = origin45Catalog.trim();
        }
        if (agentNotes.trim()) update.agent_notes = agentNotes.trim();
      }

      return update;
    });

    setIsSaving(true);
    setSaveProgress({ current: 0, total: updates.length });

    try {
      const report = await ipc.tags.saveTracksMetadata(updates);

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
        <div className="w-12 h-12 rounded-md bg-slate-100 dark:bg-[#050505] border border-slate-200 dark:border-white/10 flex items-center justify-center mb-3 shadow-inner">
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
  const isDirtyTrackNumber = isSingle && current ? trackNumber !== (current.track_number ? current.track_number.toString() : "") : touchedFields.has("trackNumber") && trackNumber !== VARIOS_SIN_CAMBIAR;
  const isDirtyTotalTracks = isSingle && current ? totalTracks !== (current.total_tracks ? current.total_tracks.toString() : "") : touchedFields.has("totalTracks") && totalTracks !== VARIOS_SIN_CAMBIAR;
  const isDirtyTitle = isSingle && current ? title !== (current.title || "") : touchedFields.has("title") && title !== VARIOS_SIN_CAMBIAR;
  const isDirtyArtist = isSingle && current ? artist !== (current.artist || "") : touchedFields.has("artist") && artist !== VARIOS_SIN_CAMBIAR;
  const isDirtyAlbum = isSingle && current ? album !== (current.album || "") : touchedFields.has("album") && album !== VARIOS_SIN_CAMBIAR;
  const isDirtyAlbumArtist = isSingle && current ? albumArtist !== (current.album_artist || "") : touchedFields.has("albumArtist") && albumArtist !== VARIOS_SIN_CAMBIAR;
  const isDirtyYear = isSingle && current ? year !== (current.year ? current.year.toString() : "") : touchedFields.has("year") && year !== VARIOS_SIN_CAMBIAR;
  const isDirtyGenre = isSingle && current ? genre !== (current.genre || "") : touchedFields.has("genre") && genre !== VARIOS_SIN_CAMBIAR;
  const isDirtyComment = isSingle && current ? comment !== (current.comment || "") : touchedFields.has("comment") && comment !== VARIOS_SIN_CAMBIAR;
  const isDirtyCatalog = isSingle && current ? catalogNumber !== (current.catalog_number || "") : touchedFields.has("catalogNumber") && catalogNumber !== VARIOS_SIN_CAMBIAR;
  const isDirtyBpm = isSingle && current ? bpm !== (current.bpm ? current.bpm.toFixed(1) : "") : touchedFields.has("bpm") && bpm !== VARIOS_SIN_CAMBIAR;
  const isDirtyKey = isSingle && current ? initialKey !== (current.initial_key || "") : touchedFields.has("initialKey") && initialKey !== VARIOS_SIN_CAMBIAR;
  const isDirtyEnergy = isSingle && current ? energyLevel !== (current.energy_level ? current.energy_level.toString() : "") : touchedFields.has("energyLevel") && energyLevel !== VARIOS_SIN_CAMBIAR;
  const isDirtyRating = isSingle && current ? rating !== (current.rating ?? 0) : touchedFields.has("rating");
  const isDirtyComposer = isSingle && current ? composer !== (current.composer || "") : touchedFields.has("composer") && composer !== VARIOS_SIN_CAMBIAR;
  const isDirtyConductor = isSingle && current ? conductor !== (current.conductor || "") : touchedFields.has("conductor") && conductor !== VARIOS_SIN_CAMBIAR;
  const isDirtyPublisher = isSingle && current ? publisher !== (current.publisher || "") : touchedFields.has("publisher") && publisher !== VARIOS_SIN_CAMBIAR;
  const isDirtyLyrics = isSingle && current ? lyrics !== (current.lyrics || "") : touchedFields.has("lyrics") && lyrics !== VARIOS_SIN_CAMBIAR;

  // Estados sucios avanzados
  const isDirtyReleaseFormat = isSingle && current ? releaseFormat !== (current.release_format || "45") : touchedFields.has("releaseFormat") && releaseFormat !== VARIOS_SIN_CAMBIAR;
  const isDirtyPhysicalSide = isSingle && current ? physicalSide !== (current.physical_side || (current.track_number === 2 ? "B" : "A")) : touchedFields.has("physicalSide") && physicalSide !== VARIOS_SIN_CAMBIAR;
  const isDirtyVocalLead = isSingle && current ? vocalLead !== (current.vocal_lead || "") : touchedFields.has("vocalLead") && vocalLead !== VARIOS_SIN_CAMBIAR;
  const isDirtyRealComposer = isSingle && current ? realComposer !== (current.real_composer || current.composer || "") : touchedFields.has("realComposer") && realComposer !== VARIOS_SIN_CAMBIAR;
  const isDirtySupportCredit = isSingle && current ? supportCredit !== (current.support_credit || current.composer || "") : touchedFields.has("supportCredit") && supportCredit !== VARIOS_SIN_CAMBIAR;
  const isDirtyCompilation = isSingle && current ? isCompilation !== (!!current.is_compilation) : touchedFields.has("isCompilation");
  const isDirtyVariousArtists = isSingle && current ? isVariousArtists !== (!!current.is_various_artists) : touchedFields.has("isVariousArtists");
  const isDirtySplitRelease = isSingle && current ? isSplitRelease !== (!!current.is_split_release) : touchedFields.has("isSplitRelease");
  const isDirtyReissue = isSingle && current ? isReissue !== (!!current.is_reissue) : touchedFields.has("isReissue");
  const isDirtyOriginalCatalog = isSingle && current ? originalReleaseCatalog !== (current.original_release_catalog || "") : touchedFields.has("originalReleaseCatalog") && originalReleaseCatalog !== VARIOS_SIN_CAMBIAR;
  const isDirtyMedley = isSingle && current ? isMedley !== (!!current.is_medley) : touchedFields.has("isMedley");
  const isDirty45Only = isSingle && current ? is45Only !== (!!current.is_45_only) : touchedFields.has("is45Only");
  const isDirtyIncludedInLp = isSingle && current ? isIncludedInLp !== (!!current.is_included_in_lp) : touchedFields.has("isIncludedInLp");
  const isDirtyExtractedFromLp = isSingle && current ? isExtractedFromLp !== (!!current.is_extracted_from_lp) : touchedFields.has("isExtractedFromLp");
  const isDirtyRelatedLp = isSingle && current ? relatedLpCatalog !== (current.related_lp_catalog || "") : touchedFields.has("relatedLpCatalog") && relatedLpCatalog !== VARIOS_SIN_CAMBIAR;
  const isDirtyUnreleased = isSingle && current ? isUnreleasedRecording !== (!!current.is_unreleased_recording) : touchedFields.has("isUnreleasedRecording");
  const isDirtyOrigin45 = isSingle && current ? origin45Catalog !== (current.origin_45_catalog || "") : touchedFields.has("origin45Catalog") && origin45Catalog !== VARIOS_SIN_CAMBIAR;
  const isDirtyAgentNotes = isSingle && current ? agentNotes !== (current.agent_notes || "") : touchedFields.has("agentNotes") && agentNotes !== VARIOS_SIN_CAMBIAR;

  // Banderas de valores discrepantes / múltiples (<Varios/sin cambiar>)
  const isMultipleTitle = isMultiple && title === VARIOS_SIN_CAMBIAR;
  const isMultipleArtist = isMultiple && artist === VARIOS_SIN_CAMBIAR;
  const isMultipleAlbum = isMultiple && album === VARIOS_SIN_CAMBIAR;
  const isMultipleAlbumArtist = isMultiple && albumArtist === VARIOS_SIN_CAMBIAR;
  const isMultipleYear = isMultiple && year === VARIOS_SIN_CAMBIAR;
  const isMultipleGenre = isMultiple && genre === VARIOS_SIN_CAMBIAR;
  const isMultipleTrackNumber = isMultiple && trackNumber === VARIOS_SIN_CAMBIAR;
  const isMultipleTotalTracks = isMultiple && totalTracks === VARIOS_SIN_CAMBIAR;
  const isMultipleComment = isMultiple && comment === VARIOS_SIN_CAMBIAR;
  const isMultipleCatalog = isMultiple && catalogNumber === VARIOS_SIN_CAMBIAR;
  const isMultipleBpm = isMultiple && bpm === VARIOS_SIN_CAMBIAR;
  const isMultipleKey = isMultiple && initialKey === VARIOS_SIN_CAMBIAR;
  const isMultipleEnergy = isMultiple && energyLevel === VARIOS_SIN_CAMBIAR;
  const isMultipleRating = isMultiple && ratingMixed && !touchedFields.has("rating");
  const isMultipleComposer = isMultiple && composer === VARIOS_SIN_CAMBIAR;
  const isMultipleConductor = isMultiple && conductor === VARIOS_SIN_CAMBIAR;
  const isMultiplePublisher = isMultiple && publisher === VARIOS_SIN_CAMBIAR;
  const isMultipleLyrics = isMultiple && lyrics === VARIOS_SIN_CAMBIAR;
  const isMultipleReleaseFormat = isMultiple && releaseFormat === VARIOS_SIN_CAMBIAR;
  const isMultiplePhysicalSide = isMultiple && physicalSide === VARIOS_SIN_CAMBIAR;
  const isMultipleVocalLead = isMultiple && vocalLead === VARIOS_SIN_CAMBIAR;
  const isMultipleRealComposer = isMultiple && realComposer === VARIOS_SIN_CAMBIAR;
  const isMultipleSupportCredit = isMultiple && supportCredit === VARIOS_SIN_CAMBIAR;
  const isMultipleOriginalCatalog = isMultiple && originalReleaseCatalog === VARIOS_SIN_CAMBIAR;
  const isMultipleRelatedLp = isMultiple && relatedLpCatalog === VARIOS_SIN_CAMBIAR;
  const isMultipleOrigin45 = isMultiple && origin45Catalog === VARIOS_SIN_CAMBIAR;
  const isMultipleAgentNotes = isMultiple && agentNotes === VARIOS_SIN_CAMBIAR;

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
    isDirtyEnergy,
    isDirtyRating,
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
    isDirty45Only,
    isDirtyIncludedInLp,
    isDirtyExtractedFromLp,
    isDirtyRelatedLp,
    isDirtyUnreleased,
    isDirtyOrigin45,
    isDirtyAgentNotes,
    isCoverModified,
  ].filter(Boolean).length;

  const handleDiscardChanges = () => {
    setTouchedFields(new Set());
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
      setEnergyLevel(current.energy_level ? current.energy_level.toString() : "");
      setRating(current.rating ?? 0);
      setRatingMixed(false);
      setComposer(current.composer || "");
      setConductor(current.conductor || "");
      setPublisher(current.publisher || "");
      setLyrics(current.lyrics || "");

      // Campos fonográficos Kumbia Sound
      setReleaseFormat(current.release_format || "45");
      setPhysicalSide(current.physical_side || (current.track_number === 2 ? "B" : "A"));
      setVocalLead(current.vocal_lead || current.album_artist || current.artist || "");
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
    } else if (isMultiple) {
      setTitle(getCommonValue(selectedTracks, (t) => t.title));
      setArtist(getCommonValue(selectedTracks, (t) => t.artist));
      setAlbum(getCommonValue(selectedTracks, (t) => t.album));
      setAlbumArtist(getCommonValue(selectedTracks, (t) => t.album_artist));
      setYear(getCommonValue(selectedTracks, (t) => t.year));
      setGenre(getCommonValue(selectedTracks, (t) => t.genre));
      setTrackNumber(getCommonValue(selectedTracks, (t) => t.track_number));
      setTotalTracks(getCommonValue(selectedTracks, (t) => t.total_tracks));
      setComment(getCommonValue(selectedTracks, (t) => t.comment));
      setCatalogNumber(getCommonValue(selectedTracks, (t) => t.catalog_number));
      setBpm(getCommonValue(selectedTracks, (t) => (t.bpm ? t.bpm.toFixed(1) : "")));
      setInitialKey(getCommonValue(selectedTracks, (t) => t.initial_key));
      setEnergyLevel(getCommonValue(selectedTracks, (t) => (t.energy_level ? t.energy_level.toString() : "")));
      {
        const firstRating = selectedTracks[0]?.rating ?? 0;
        const mixedRating = selectedTracks.some(
          (t) => (t.rating ?? 0) !== firstRating
        );
        setRating(mixedRating ? 0 : firstRating);
        setRatingMixed(mixedRating);
      }
      setComposer(getCommonValue(selectedTracks, (t) => t.composer));
      setConductor(getCommonValue(selectedTracks, (t) => t.conductor));
      setPublisher(getCommonValue(selectedTracks, (t) => t.publisher));
      setLyrics(getCommonValue(selectedTracks, (t) => t.lyrics));

      setReleaseFormat(getCommonValue(selectedTracks, (t) => t.release_format) || "45");
      setPhysicalSide(getCommonValue(selectedTracks, (t) => t.physical_side));
      setVocalLead(getCommonValue(selectedTracks, (t) => t.vocal_lead || t.album_artist || t.artist));
      setRealComposer(getCommonValue(selectedTracks, (t) => t.real_composer || t.composer));
      setSupportCredit(getCommonValue(selectedTracks, (t) => t.support_credit || t.composer));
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
    }
  };

  const handleLyricsFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readTextFileWithEncodingFallback(file)
      .then((text) => {
        setLyrics(text.trim());
        markTouched("lyrics");
      })
      .catch((err) => console.error("Error cargando archivo de letra:", err));
    e.target.value = "";
  };

  const handleLyricsDrop = (e: React.DragEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      readTextFileWithEncodingFallback(file)
        .then((text) => {
          setLyrics(text.trim());
          markTouched("lyrics");
        })
        .catch((err) => console.error("Error al procesar archivo de letra arrastrado:", err));
    }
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
          onClick={() => {
            if (!isBasicOnlyFormat) setActiveInspectorTab("advanced");
          }}
          disabled={isBasicOnlyFormat}
          title={
            isBasicOnlyFormat
              ? "WMA/ASF solo admite metadatos básicos: los campos fonográficos no se guardan en este formato"
              : "Catalogación fonográfica avanzada"
          }
          className={`flex-1 py-1.5 text-xs font-semibold rounded-t-md border-b-2 transition flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed ${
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

      {isBasicOnlyFormat && (
        <div className="mx-3 mt-2 px-2.5 py-1.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1.5 flex-shrink-0">
          <span className="font-bold">WMA/ASF:</span>
          <span>soporte básico. Los campos fonográficos avanzados no se guardan en este formato.</span>
        </div>
      )}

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

            {/* Clasificación en estrellas (metadato persistente) */}
            <div className="space-y-1.5 rounded-md border border-amber-500/30 bg-amber-500/[0.04] p-2 dark:bg-amber-500/[0.06]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  <Star className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                  <label className="text-[11px] font-bold text-amber-700 dark:text-amber-300 tracking-wide">
                    Clasificación
                  </label>
                  {isMultipleRating && (
                    <span
                      className="font-mono text-[9.5px] font-semibold text-amber-600/90 dark:text-amber-400/90 italic select-none"
                      title="Los archivos seleccionados tienen clasificaciones distintas"
                    >
                      ‹varios valores›
                    </span>
                  )}
                  {isDirtyRating && (
                    <span className="font-mono text-[10px] font-bold text-amber-500 flex items-center gap-0.5 select-none">
                      <span>●</span>
                      <span>PENDIENTE</span>
                    </span>
                  )}
                </div>
                <span className="shrink-0 font-mono text-[10px] text-amber-700 dark:text-amber-300/90">
                  {rating}/5
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div
                  role="group"
                  aria-label="Clasificación de la pista"
                  className="flex items-center gap-0.5"
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => {
                        setRating(rating === star ? 0 : star);
                        setRatingMixed(false);
                        markTouched("rating");
                      }}
                      aria-label={`${star} ${star === 1 ? "estrella" : "estrellas"}`}
                      aria-pressed={rating >= star}
                      title={
                        rating === star
                          ? `Quitar clasificación (${star}★)`
                          : `Marcar ${star} ${star === 1 ? "estrella" : "estrellas"}`
                      }
                      className="rounded p-0.5 transition hover:bg-amber-500/15 active:scale-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/70"
                    >
                      <Star
                        className={`w-4 h-4 transition ${
                          rating >= star
                            ? "fill-amber-400 text-amber-400"
                            : "fill-transparent text-slate-400 dark:text-slate-500 hover:text-amber-400"
                        }`}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
                {rating > 0 || isMultipleRating ? (
                  <button
                    type="button"
                    onClick={() => {
                      setRating(0);
                      setRatingMixed(false);
                      markTouched("rating");
                    }}
                    className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold text-amber-700/80 hover:bg-amber-500/15 hover:text-amber-700 dark:text-amber-300/80 dark:hover:text-amber-200"
                    title="Quitar la clasificación"
                  >
                    Limpiar
                  </button>
                ) : (
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 select-none">
                    Sin clasificar
                  </span>
                )}
              </div>
              <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                Se guarda en el archivo como metadato (POPM en MP3/WAV/AIFF; RATING en FLAC/M4A). En MP3, Windows Explorer lo muestra como «Clasificación»; el Explorador puede filtrar por estrellas o favoritas.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider pb-1 border-b border-slate-200 dark:border-studio-border/50">
                <Tag className="w-3.5 h-3.5" />
                <span>Principal</span>
              </div>

              {/* 1. Título */}
              <Input
                label="Título"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  markTouched("title");
                }}
                onClear={() => {
                  setTitle("");
                  markTouched("title");
                }}
                isDirty={isDirtyTitle}
                isMultiple={isMultipleTitle}
                placeholder={isMultiple ? VARIOS_SIN_CAMBIAR : "Título de la pista"}
              />

              {/* 2. Cantante y Grupo */}
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Cantante"
                  value={albumArtist}
                  onChange={(e) => {
                    setAlbumArtist(e.target.value);
                    markTouched("albumArtist");
                  }}
                  onClear={() => {
                    setAlbumArtist("");
                    markTouched("albumArtist");
                  }}
                  isDirty={isDirtyAlbumArtist}
                  isMultiple={isMultipleAlbumArtist}
                  placeholder="Cantante"
                />
                <Input
                  label="Grupo"
                  value={artist}
                  onChange={(e) => {
                    setArtist(e.target.value);
                    markTouched("artist");
                  }}
                  onClear={() => {
                    setArtist("");
                    markTouched("artist");
                  }}
                  isDirty={isDirtyArtist}
                  isMultiple={isMultipleArtist}
                  placeholder="Grupo"
                />
              </div>

              {/* 3. Álbum */}
              <Input
                label="Álbum"
                value={album}
                onChange={(e) => {
                  setAlbum(e.target.value);
                  markTouched("album");
                }}
                onClear={() => {
                  setAlbum("");
                  markTouched("album");
                }}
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
                  onChange={(e) => {
                    setYear(e.target.value);
                    markTouched("year");
                  }}
                  onClear={() => {
                    setYear("");
                    markTouched("year");
                  }}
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
                      value={trackNumber}
                      onChange={(e) => {
                        setTrackNumber(e.target.value);
                        markTouched("trackNumber");
                      }}
                      onClear={() => {
                        setTrackNumber("");
                        markTouched("trackNumber");
                      }}
                      isDirty={isDirtyTrackNumber}
                      isMultiple={isMultipleTrackNumber}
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
                      onChange={(e) => {
                        setTotalTracks(e.target.value);
                        markTouched("totalTracks");
                      }}
                      onClear={() => {
                        setTotalTracks("");
                        markTouched("totalTracks");
                      }}
                      isDirty={isDirtyTotalTracks}
                      isMultiple={isMultipleTotalTracks}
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
                  onChange={(e) => {
                    setPublisher(e.target.value);
                    markTouched("publisher");
                  }}
                  onClear={() => {
                    setPublisher("");
                    markTouched("publisher");
                  }}
                  isDirty={isDirtyPublisher}
                  isMultiple={isMultiplePublisher}
                  placeholder="Infopesa, Horóscopo"
                />
                <Input
                  label="Catálogo"
                  value={catalogNumber}
                  onChange={(e) => {
                    setCatalogNumber(e.target.value);
                    markTouched("catalogNumber");
                  }}
                  onClear={() => {
                    setCatalogNumber("");
                    markTouched("catalogNumber");
                  }}
                  isDirty={isDirtyCatalog}
                  isMultiple={isMultipleCatalog}
                  placeholder="INF-1234, LP-9988"
                  className="font-mono text-amber-500 dark:text-amber-300 font-semibold"
                />
              </div>

              {/* 6. BPM, Clave Camelot y Nivel de Energía */}
              <div className="grid grid-cols-3 gap-1.5 bg-slate-50 dark:bg-[#050505] p-2 rounded-md border border-slate-200 dark:border-white/[0.08]">
                <Input
                  label="BPM"
                  type="number"
                  step="0.1"
                  value={bpm}
                  onChange={(e) => {
                    setBpm(e.target.value);
                    markTouched("bpm");
                  }}
                  onClear={() => {
                    setBpm("");
                    markTouched("bpm");
                  }}
                  isDirty={isDirtyBpm}
                  isMultiple={isMultipleBpm}
                  placeholder="128.0"
                  className="font-mono text-amber-500 dark:text-amber-400 font-bold"
                />
                <Input
                  label="Key"
                  value={initialKey}
                  onChange={(e) => {
                    setInitialKey(e.target.value);
                    markTouched("initialKey");
                  }}
                  onClear={() => {
                    setInitialKey("");
                    markTouched("initialKey");
                  }}
                  isDirty={isDirtyKey}
                  isMultiple={isMultipleKey}
                  placeholder="8A / Am"
                  className="font-mono text-sky-500 dark:text-sky-400 font-bold"
                />
                <Input
                  label="Energía"
                  type="number"
                  min={1}
                  max={10}
                  value={energyLevel}
                  onChange={(e) => {
                    setEnergyLevel(e.target.value);
                    markTouched("energyLevel");
                  }}
                  onClear={() => {
                    setEnergyLevel("");
                    markTouched("energyLevel");
                  }}
                  isDirty={isDirtyEnergy}
                  isMultiple={isMultipleEnergy}
                  placeholder="1-10"
                  className="font-mono text-emerald-600 dark:text-emerald-400 font-bold"
                />
              </div>

              {/* 7. Género (ancho completo para albergar múltiples subgéneros) */}
              <Input
                label="Género"
                value={genre}
                onChange={(e) => {
                  setGenre(e.target.value);
                  markTouched("genre");
                }}
                onClear={() => {
                  setGenre("");
                  markTouched("genre");
                }}
                isDirty={isDirtyGenre}
                isMultiple={isMultipleGenre}
                placeholder="Cumbia Norteña, Cumbia Acordeón, Chicha..."
              />

              {/* 8. Compositor y Conductor */}
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Compositor"
                  value={composer}
                  onChange={(e) => {
                    setComposer(e.target.value);
                    markTouched("composer");
                  }}
                  onClear={() => {
                    setComposer("");
                    markTouched("composer");
                  }}
                  isDirty={isDirtyComposer}
                  isMultiple={isMultipleComposer}
                  placeholder="Autor de la obra"
                />
                <Input
                  label="Director Musical"
                  value={conductor}
                  onChange={(e) => {
                    setConductor(e.target.value);
                    markTouched("conductor");
                  }}
                  onClear={() => {
                    setConductor("");
                    markTouched("conductor");
                  }}
                  isDirty={isDirtyConductor}
                  isMultiple={isMultipleConductor}
                  placeholder="Director / Conductor"
                />
              </div>

              {/* Letra de la canción */}
              <div className="space-y-1 bg-slate-50 dark:bg-[#050505] p-2 rounded-md border border-slate-200 dark:border-white/[0.08]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-bold text-teal-700 dark:text-teal-300 tracking-wide">
                      Letra de la canción
                    </label>
                    {isMultipleLyrics && (
                      <span
                        className="font-mono text-[9.5px] font-semibold text-amber-500/90 dark:text-amber-400/90 italic flex items-center gap-0.5 select-none"
                        title="Los archivos seleccionados contienen letras distintas. Puedes borrarlo para vaciarlo o escribir una nueva letra para unificarlos a todos."
                      >
                        ‹varios valores›
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    <label
                      className="text-[10px] text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-300 flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10 cursor-pointer transition active:translate-y-[1px]"
                      title="Importar archivo .txt o .lrc con la letra de la canción"
                    >
                      <UploadCloud className="w-3 h-3 text-sky-500" />
                      <span>Cargar .txt</span>
                      <input
                        type="file"
                        accept=".txt,.lrc,text/plain"
                        onChange={handleLyricsFileInput}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => setExpandedModalField("lyrics")}
                      className="text-[10px] text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10 transition active:translate-y-[1px]"
                      title="Abrir editor de letra extendido en pantalla completa al frente"
                    >
                      <Maximize2 className="w-3 h-3 text-emerald-500" />
                      <span>Expandir</span>
                    </button>

                    {isSingle && current && (
                      <button
                        type="button"
                        onClick={() => {
                          void openCalibration({
                            tracks,
                            // La cola del estudio es la carpeta visible, no la
                            // única fila seleccionada: así se puede pasar a la
                            // siguiente pista con «Siguiente» desde el Editor.
                            visiblePaths:
                              useLibraryStore.getState().orderedVisiblePaths,
                            currentPath: current.path,
                            track: current,
                            initialLyrics: lyrics,
                            mode: chooseCalibrationMode(
                              parseLrc(lyrics, current.duration_secs)
                            ),
                          });
                        }}
                        className="text-[10px] text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-300 flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10 transition active:translate-y-[1px]"
                        title="Abrir el estudio de calibración de letras a pantalla completa con esta pista"
                      >
                        <AudioLines className="w-3 h-3 text-sky-500" />
                        <span>Calibrar letra</span>
                      </button>
                    )}

                    {lyrics && (
                      <button
                        type="button"
                        onClick={() => {
                          setLyrics("");
                          markTouched("lyrics");
                        }}
                        className="text-[10px] text-slate-400 hover:text-red-400 flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-white/[0.05]"
                        title="Borrar letra en todos los archivos seleccionados"
                      >
                        <X className="w-3 h-3" />
                        <span>Limpiar</span>
                      </button>
                    )}
                    {isDirtyLyrics && (
                      <span className="font-mono text-[10.5px] font-bold text-amber-400 flex items-center gap-1 select-none">
                        <span>●</span>
                        <span>PENDIENTE</span>
                      </span>
                    )}
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={lyrics}
                  onFocus={(e) => {
                    if (isMultipleLyrics) {
                      e.target.select();
                    }
                  }}
                  onChange={(e) => {
                    setLyrics(e.target.value);
                    markTouched("lyrics");
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={handleLyricsDrop}
                  placeholder="Pega la letra aquí o arrastra un archivo .txt / .lrc..."
                  className={`w-full bg-white dark:bg-[#070a0e] ring-1 ring-slate-300 dark:ring-white/10 px-2.5 py-1.5 rounded-md text-xs font-mono text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none resize-none transition-colors ${
                    isMultipleLyrics ? "text-amber-600 dark:text-amber-400 italic bg-amber-500/[0.04] border border-amber-500/40" : ""
                  } ${
                    isDirtyLyrics
                      ? "ring-amber-400/60 bg-amber-950/10"
                      : "ring-slate-300 dark:ring-white/[0.08] focus:ring-emerald-500/50"
                  }`}
                />
              </div>

              {/* Comentario (debajo de letra con el mismo diseño y tamaño) */}
              <div className="space-y-1 bg-slate-50 dark:bg-[#050505] p-2 rounded-md border border-slate-200 dark:border-white/[0.08]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-bold text-teal-700 dark:text-teal-300 tracking-wide">
                      Comentario
                    </label>
                    {isMultipleComment && (
                      <span
                        className="font-mono text-[9.5px] font-semibold text-amber-500/90 dark:text-amber-400/90 italic flex items-center gap-0.5 select-none"
                        title="Los archivos seleccionados contienen comentarios distintos. Puedes borrarlo para vaciarlo o escribir uno nuevo para unificarlos a todos."
                      >
                        ‹varios valores›
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!isMultipleComment && comment && parseMikComment(comment).matched && (
                      <button
                        type="button"
                        onClick={() => {
                          const parsed = parseMikComment(comment);
                          if (!parsed.matched) return;
                          setComment(parsed.cleanedComment);
                          markTouched("comment");
                          if (parsed.extractedEnergy && !energyLevel.trim()) {
                            setEnergyLevel(String(parsed.extractedEnergy));
                            markTouched("energyLevel");
                          }
                          if (parsed.extractedKey && !initialKey.trim()) {
                            setInitialKey(parsed.extractedKey);
                            markTouched("initialKey");
                          }
                        }}
                        className="text-[10px] text-amber-600 dark:text-amber-300 hover:text-amber-500 flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition active:translate-y-[1px] font-semibold"
                        title="Quita el prefijo de Mixed In Key conservando tu nota y guarda la Energía en EnergyLevel"
                      >
                        <Zap className="w-3 h-3" />
                        <span>Limpiar MIK</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedModalField("comment")}
                      className="text-[10px] text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10 transition active:translate-y-[1px]"
                      title="Abrir editor de comentario extendido en pantalla completa al frente"
                    >
                      <Maximize2 className="w-3 h-3 text-emerald-500" />
                      <span>Expandir</span>
                    </button>

                    {comment && (
                      <button
                        type="button"
                        onClick={() => {
                          setComment("");
                          markTouched("comment");
                        }}
                        className="text-[10px] text-slate-400 hover:text-red-400 flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-white/[0.05]"
                        title="Borrar comentario en todos los archivos seleccionados"
                      >
                        <X className="w-3 h-3" />
                        <span>Limpiar</span>
                      </button>
                    )}
                    {isDirtyComment && (
                      <span className="font-mono text-[10.5px] font-bold text-amber-400 flex items-center gap-1 select-none">
                        <span>●</span>
                        <span>PENDIENTE</span>
                      </span>
                    )}
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={comment}
                  onFocus={(e) => {
                    if (isMultipleComment) {
                      e.target.select();
                    }
                  }}
                  onChange={(e) => {
                    setComment(e.target.value);
                    markTouched("comment");
                  }}
                  placeholder={isMultipleComment ? VARIOS_SIN_CAMBIAR : "Nota, dedicatoria o detalle de la pista..."}
                  className={`w-full bg-white dark:bg-[#070a0e] ring-1 ring-slate-300 dark:ring-white/10 px-2.5 py-1.5 rounded-md text-xs font-mono text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none resize-none transition-colors ${
                    isMultipleComment ? "text-amber-600 dark:text-amber-400 italic bg-amber-500/[0.04] border border-amber-500/40" : ""
                  } ${
                    isDirtyComment
                      ? "ring-amber-400/60 bg-amber-950/10"
                      : "ring-slate-300 dark:ring-white/[0.08] focus:ring-emerald-500/50"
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
                <span className="flex items-center gap-1.5">
                  <span>Formato de Origen (Soporte Físico)</span>
                  {isMultipleReleaseFormat && (
                    <span className="font-mono text-[9.5px] font-semibold text-amber-500/90 dark:text-amber-400/90 italic">
                      ‹varios formatos›
                    </span>
                  )}
                </span>
                <span className="text-[10px] font-mono font-bold text-emerald-500 uppercase">Obligatorio</span>
              </label>
              <div className="grid grid-cols-5 gap-1 bg-white dark:bg-[#050505] p-1 rounded-md border border-slate-200 dark:border-white/10">
                {(["45", "LP", "EP", "CASSETE", "CD"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      setReleaseFormat(fmt);
                      markTouched("releaseFormat");
                      if (fmt === "CD") {
                        setPhysicalSide("");
                        markTouched("physicalSide");
                      } else if (!physicalSide || (physicalSide !== "A" && physicalSide !== "B")) {
                        setPhysicalSide("A");
                        markTouched("physicalSide");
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
                  onChange={(e) => {
                    setAlbum(e.target.value);
                    markTouched("album");
                  }}
                  onClear={() => {
                    setAlbum("");
                    markTouched("album");
                  }}
                  isDirty={isDirtyAlbum}
                  isMultiple={isMultipleAlbum}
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
                  label="Año Prensaje"
                  type="number"
                  value={year}
                  onChange={(e) => {
                    setYear(e.target.value);
                    markTouched("year");
                  }}
                  onClear={() => {
                    setYear("");
                    markTouched("year");
                  }}
                  isDirty={isDirtyYear}
                  isMultiple={isMultipleYear}
                  placeholder="1975"
                  className="font-mono"
                />
                <Input
                  label="Número Catálogo Físico"
                  value={catalogNumber}
                  onChange={(e) => {
                    setCatalogNumber(e.target.value);
                    markTouched("catalogNumber");
                  }}
                  onClear={() => {
                    setCatalogNumber("");
                    markTouched("catalogNumber");
                  }}
                  isDirty={isDirtyCatalog}
                  isMultiple={isMultipleCatalog}
                  placeholder="LPS-2001, VIR-1024"
                  className="font-mono text-amber-500 dark:text-amber-300 font-semibold"
                />
              </div>

              <Input
                label="Sello Editor"
                value={publisher}
                onChange={(e) => {
                  setPublisher(e.target.value);
                  markTouched("publisher");
                }}
                onClear={() => {
                  setPublisher("");
                  markTouched("publisher");
                }}
                isDirty={isDirtyPublisher}
                isMultiple={isMultiplePublisher}
                placeholder="Infopesa, Virrey, Sono Radio"
              />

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
                      onChange={(e) => {
                        setIsCompilation(e.target.checked);
                        markTouched("isCompilation");
                      }}
                      className="rounded border-slate-300 text-emerald-500 focus:ring-0"
                    />
                    <span className="text-slate-700 dark:text-slate-300">Recopilatorio</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-white/[0.04]">
                    <input
                      type="checkbox"
                      checked={isVariousArtists}
                      onChange={(e) => {
                        setIsVariousArtists(e.target.checked);
                        markTouched("isVariousArtists");
                      }}
                      className="rounded border-slate-300 text-emerald-500 focus:ring-0"
                    />
                    <span className="text-slate-700 dark:text-slate-300">Varios Artistas</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-white/[0.04]">
                    <input
                      type="checkbox"
                      checked={isSplitRelease}
                      onChange={(e) => {
                        setIsSplitRelease(e.target.checked);
                        markTouched("isSplitRelease");
                      }}
                      className="rounded border-slate-300 text-emerald-500 focus:ring-0"
                    />
                    <span className="text-slate-700 dark:text-slate-300">Disco Split (Caras compartidas)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-white/[0.04]">
                    <input
                      type="checkbox"
                      checked={isReissue}
                      onChange={(e) => {
                        setIsReissue(e.target.checked);
                        markTouched("isReissue");
                      }}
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
                      onChange={(e) => {
                        setOriginalReleaseCatalog(e.target.value);
                        markTouched("originalReleaseCatalog");
                      }}
                      onClear={() => {
                        setOriginalReleaseCatalog("");
                        markTouched("originalReleaseCatalog");
                      }}
                      isDirty={isDirtyOriginalCatalog}
                      isMultiple={isMultipleOriginalCatalog}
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
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-teal-700 dark:text-teal-300 tracking-wide">
                      Lado Físico
                    </label>
                    {isMultiplePhysicalSide && (
                      <span className="font-mono text-[9.5px] font-semibold text-amber-500/90 dark:text-amber-400/90 italic">
                        ‹varios lados›
                      </span>
                    )}
                  </div>
                  {isCdFormat ? (
                    <div className="px-2 py-1.5 rounded bg-slate-200/60 dark:bg-white/[0.04] text-slate-500 text-[11px] font-mono text-center">
                      (No aplica en CD)
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1 bg-white dark:bg-[#070a0e] p-0.5 rounded border border-slate-300 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          setPhysicalSide("A");
                          markTouched("physicalSide");
                        }}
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
                        onClick={() => {
                          setPhysicalSide("B");
                          markTouched("physicalSide");
                        }}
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
                    value={trackNumber}
                    onChange={(e) => {
                      setTrackNumber(e.target.value);
                      markTouched("trackNumber");
                    }}
                    onClear={() => {
                      setTrackNumber("");
                      markTouched("trackNumber");
                    }}
                    isDirty={isDirtyTrackNumber}
                    isMultiple={isMultipleTrackNumber}
                    placeholder="1"
                    className="font-mono text-center"
                  />
                </div>
              </div>

              {/* Título & Grupo Intérprete */}
              <Input
                label="Título de la Canción"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  markTouched("title");
                }}
                onClear={() => {
                  setTitle("");
                  markTouched("title");
                }}
                isDirty={isDirtyTitle}
                isMultiple={isMultipleTitle}
                placeholder="Título de la obra"
              />

              <Input
                label="Grupo Intérprete"
                value={artist}
                onChange={(e) => {
                  setArtist(e.target.value);
                  markTouched("artist");
                }}
                onClear={() => {
                  setArtist("");
                  markTouched("artist");
                }}
                isDirty={isDirtyArtist}
                isMultiple={isMultipleArtist}
                placeholder="Agrupación que ejecuta la pista"
              />

              {/* Voz (Vocalista Principal / Instrumental) */}
              <div className="space-y-1 bg-white dark:bg-[#070a0e] p-2 rounded-md border border-slate-200 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-bold text-teal-700 dark:text-teal-300 tracking-wide flex items-center gap-1.5">
                      <Mic className="w-3.5 h-3.5 text-sky-400" />
                      <span>Voz (Cantante Principal)</span>
                    </label>
                    {isMultipleVocalLead && (
                      <span
                        className="font-mono text-[9.5px] font-semibold text-amber-500/90 dark:text-amber-400/90 italic flex items-center gap-0.5 select-none"
                        title="Los archivos seleccionados contienen cantantes distintos."
                      >
                        ‹varios valores›
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setVocalLead("Instrumental");
                        markTouched("vocalLead");
                      }}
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
                        onClick={() => {
                          setVocalLead("");
                          markTouched("vocalLead");
                        }}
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
                  onFocus={(e) => {
                    if (isMultipleVocalLead) e.target.select();
                  }}
                  onChange={(e) => {
                    setVocalLead(e.target.value);
                    markTouched("vocalLead");
                  }}
                  placeholder="Nombre del cantante, o dejar vacío si desconocido"
                  className={`w-full bg-white dark:bg-[#050505] ring-1 ring-slate-300 dark:ring-white/10 px-2 py-1 rounded text-xs text-slate-900 dark:text-slate-200 focus:outline-none ${
                    isMultipleVocalLead ? "text-amber-600 dark:text-amber-400 italic font-mono bg-amber-500/[0.04]" : ""
                  } ${
                    isDirtyVocalLead ? "ring-amber-400/60 bg-amber-950/10" : ""
                  }`}
                />
              </div>

              {/* Compositor Real y Crédito de Soporte */}
              <div className="space-y-2">
                <Input
                  label="Compositor Real (Nombre Biográfico)"
                  value={realComposer}
                  onChange={(e) => {
                    setRealComposer(e.target.value);
                    markTouched("realComposer");
                  }}
                  onClear={() => {
                    setRealComposer("");
                    markTouched("realComposer");
                  }}
                  isDirty={isDirtyRealComposer}
                  isMultiple={isMultipleRealComposer}
                  placeholder="ej. Enrique Delgado Montes"
                />
                <Input
                  label="Crédito Soporte (Impreso en Disco)"
                  value={supportCredit}
                  onChange={(e) => {
                    setSupportCredit(e.target.value);
                    markTouched("supportCredit");
                  }}
                  onClear={() => {
                    setSupportCredit("");
                    markTouched("supportCredit");
                  }}
                  isDirty={isDirtySupportCredit}
                  isMultiple={isMultipleSupportCredit}
                  placeholder="ej. Seudónimos: E. Delgado, V. Casahuamán"
                />
              </div>

              {/* Subgénero, Duración MM:SS y Clave Camelot */}
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Género / Subgénero"
                  value={genre}
                  onChange={(e) => {
                    setGenre(e.target.value);
                    markTouched("genre");
                  }}
                  onClear={() => {
                    setGenre("");
                    markTouched("genre");
                  }}
                  isDirty={isDirtyGenre}
                  isMultiple={isMultipleGenre}
                  placeholder="Cumbia Costeña, Cumbia Andina"
                />
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-teal-700 dark:text-teal-300 tracking-wide">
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
                  onChange={(e) => {
                    setBpm(e.target.value);
                    markTouched("bpm");
                  }}
                  onClear={() => {
                    setBpm("");
                    markTouched("bpm");
                  }}
                  isDirty={isDirtyBpm}
                  isMultiple={isMultipleBpm}
                  placeholder="105"
                  className="font-mono text-amber-500 font-bold text-center"
                />
                <Input
                  label="Tono Camelot"
                  value={initialKey}
                  onChange={(e) => {
                    setInitialKey(e.target.value);
                    markTouched("initialKey");
                  }}
                  onClear={() => {
                    setInitialKey("");
                    markTouched("initialKey");
                  }}
                  isDirty={isDirtyKey}
                  isMultiple={isMultipleKey}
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
                      onChange={(e) => {
                        setIsMedley(e.target.checked);
                        markTouched("isMedley");
                      }}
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
                          onChange={(e) => {
                            setIs45Only(e.target.checked);
                            markTouched("is45Only");
                          }}
                          className="rounded border-slate-300 text-amber-500 focus:ring-0"
                        />
                        <span>Solo en 45 (Jamás incluido en LP posterior)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isIncludedInLp}
                          onChange={(e) => {
                            setIsIncludedInLp(e.target.checked);
                            markTouched("isIncludedInLp");
                          }}
                          className="rounded border-slate-300 text-amber-500 focus:ring-0"
                        />
                        <span>Incluido en LP (Posteriormente formó parte de LP)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isExtractedFromLp}
                          onChange={(e) => {
                            setIsExtractedFromLp(e.target.checked);
                            markTouched("isExtractedFromLp");
                          }}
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
                          onChange={(e) => {
                            setRelatedLpCatalog(e.target.value);
                            markTouched("relatedLpCatalog");
                          }}
                          onClear={() => {
                            setRelatedLpCatalog("");
                            markTouched("relatedLpCatalog");
                          }}
                          isDirty={isDirtyRelatedLp}
                          isMultiple={isMultipleRelatedLp}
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
                        onChange={(e) => {
                          setIsUnreleasedRecording(e.target.checked);
                          markTouched("isUnreleasedRecording");
                        }}
                        className="rounded border-slate-300 text-sky-500 focus:ring-0"
                      />
                      <span>Grabación Inédita (Grabado para el álbum, no existía en 45)</span>
                    </label>

                    {!isUnreleasedRecording && (
                      <Input
                        label="Single Origen (Catálogo 45 RPM)"
                        value={origin45Catalog}
                        onChange={(e) => {
                          setOrigin45Catalog(e.target.value);
                          markTouched("origin45Catalog");
                        }}
                        onClear={() => {
                          setOrigin45Catalog("");
                          markTouched("origin45Catalog");
                        }}
                        isDirty={isDirtyOrigin45}
                        isMultiple={isMultipleOrigin45}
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
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-bold text-teal-700 dark:text-teal-300 tracking-wide">
                      Nota para el Agente de IA
                    </label>
                    {isMultipleAgentNotes && (
                      <span
                        className="font-mono text-[9.5px] font-semibold text-amber-500/90 dark:text-amber-400/90 italic flex items-center gap-0.5 select-none"
                        title="Los archivos seleccionados contienen notas distintas."
                      >
                        ‹varios valores›
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {agentNotes && (
                      <button
                        type="button"
                        onClick={() => {
                          setAgentNotes("");
                          markTouched("agentNotes");
                        }}
                        className="text-[10px] text-slate-400 hover:text-red-400 flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-white/[0.05]"
                        title="Borrar notas en todos los archivos seleccionados"
                      >
                        <X className="w-3 h-3" />
                        <span>Limpiar</span>
                      </button>
                    )}
                    {isDirtyAgentNotes && (
                      <span className="font-mono text-[10.5px] font-bold text-amber-400 flex items-center gap-1 select-none">
                        <span>●</span>
                        <span>PENDIENTE</span>
                      </span>
                    )}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={agentNotes}
                  onFocus={(e) => {
                    if (isMultipleAgentNotes) e.target.select();
                  }}
                  onChange={(e) => {
                    setAgentNotes(e.target.value);
                    markTouched("agentNotes");
                  }}
                  placeholder="ej. Desglose de mosaico: '1. Colegiala (01:10) / 2. Cariñito (00:55)', advertencias..."
                  className={`w-full bg-white dark:bg-[#070a0e] ring-1 ring-slate-300 dark:ring-white/10 px-2.5 py-1.5 rounded-md text-xs font-mono text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none transition resize-y ${
                    isMultipleAgentNotes ? "text-amber-600 dark:text-amber-400 italic bg-amber-500/[0.04] border border-amber-500/40" : ""
                  }`}
                />
              </div>

              {/* Comentarios de Investigación */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-bold text-teal-700 dark:text-teal-300 tracking-wide">
                      Comentarios y Notas Históricas
                    </label>
                    {isMultipleComment && (
                      <span
                        className="font-mono text-[9.5px] font-semibold text-amber-500/90 dark:text-amber-400/90 italic flex items-center gap-0.5 select-none"
                        title="Los archivos seleccionados contienen comentarios distintos. Puedes borrarlo para vaciarlo o escribir uno nuevo para unificarlos a todos."
                      >
                        ‹varios valores›
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {comment && (
                      <button
                        type="button"
                        onClick={() => {
                          setComment("");
                          markTouched("comment");
                        }}
                        className="text-[10px] text-slate-400 hover:text-red-400 flex items-center gap-0.5 px-1 py-0.5 rounded hover:bg-white/[0.05]"
                        title="Borrar comentarios en todos los archivos seleccionados"
                      >
                        <X className="w-3 h-3" />
                        <span>Limpiar</span>
                      </button>
                    )}
                    {isDirtyComment && (
                      <span className="font-mono text-[10.5px] font-bold text-amber-400 flex items-center gap-1 select-none">
                        <span>●</span>
                        <span>PENDIENTE</span>
                      </span>
                    )}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={comment}
                  onFocus={(e) => {
                    if (isMultipleComment) e.target.select();
                  }}
                  onChange={(e) => {
                    setComment(e.target.value);
                    markTouched("comment");
                  }}
                  placeholder="Notas de prensaje, matriz, anécdotas..."
                  className={`w-full bg-white dark:bg-[#070a0e] ring-1 ring-slate-300 dark:ring-white/10 px-2.5 py-1.5 rounded-md text-xs font-mono text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none transition resize-y ${
                    isMultipleComment ? "text-amber-600 dark:text-amber-400 italic bg-amber-500/[0.04] border border-amber-500/40" : ""
                  }`}
                />
              </div>
            </div>
          </div>
        )}

        {/* Barra de Progreso y Botón de Guardar Etiquetas */}
        <div className="pt-2 sticky bottom-0 bg-gradient-to-t from-white via-white/95 to-transparent dark:from-[#050505] dark:via-[#070a0e] dark:to-transparent pb-1.5 space-y-1.5 z-10">
          {/* Indicador de Avance Visual */}
          {isSaving && saveProgress && (
            <div className="bg-slate-50 dark:bg-[#050505] p-2 rounded-md border border-emerald-500/40 space-y-1 animate-fade-in shadow-lg">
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

      {/* Modal frontal de edición extendida para Letra o Comentario */}
      <ExpandedTextModal
        isOpen={expandedModalField !== null}
        title={expandedModalField === "lyrics" ? "Letra de la Canción" : "Comentario de la Pista"}
        value={expandedModalField === "lyrics" ? lyrics : comment}
        trackTitle={
          current
            ? `${current.title || "Sin título"} · ${current.artist || current.album_artist || "Intérprete"}`
            : isMultiple
            ? `Edición masiva (${selectedTracks.length} pistas seleccionadas)`
            : undefined
        }
        isLyrics={expandedModalField === "lyrics"}
        onSave={(newVal) => {
          if (expandedModalField === "lyrics") {
            setLyrics(newVal);
            markTouched("lyrics");
          } else if (expandedModalField === "comment") {
            setComment(newVal);
            markTouched("comment");
          }
        }}
        onClose={() => setExpandedModalField(null)}
      />
    </aside>
  );
};
