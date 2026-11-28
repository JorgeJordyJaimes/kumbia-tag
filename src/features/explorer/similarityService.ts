import { AudioMetadata } from "../../types";
import { splitMultiValue } from "../../lib/multiValue";

export interface SimilarArtist {
  artistName: string;
  affinityScore: number; // 0 to 100
  sharedGenres: string[];
  sharedPublishers: string[];
  eraRange?: string;
  trackCount: number;
}

interface ArtistProfile {
  artist: string;
  genres: Set<string>;
  publishers: Set<string>;
  years: number[];
  bpms: number[];
  albums: Set<string>;
  trackCount: number;
}

/**
 * Calculates similar artists based on local audio metadata only (100% offline).
 * Uses a weighted multi-factor affinity vector:
 * - Genre/Subgenre overlap: 35%
 * - Era / Temporal proximity: 25%
 * - Publisher / Record label overlap: 20%
 * - Compilation / Album co-occurrence: 15%
 * - BPM / Tempo range compatibility: 5%
 */
export function calculateSimilarArtists(
  targetArtist: string,
  allTracks: AudioMetadata[],
  limit = 8,
  preferredField: "album_artist" | "artist" = "album_artist"
): SimilarArtist[] {
  if (!targetArtist || allTracks.length === 0) return [];

  const cleanTarget = targetArtist.trim().toLowerCase();

  // 1. Build profile for each artist in library
  const profiles = new Map<string, ArtistProfile>();

  for (const track of allTracks) {
    const rawVal =
      preferredField === "album_artist"
        ? track.album_artist || track.artist
        : track.artist || track.album_artist;
    const artistValues = splitMultiValue(rawVal);
    if (artistValues.length === 0) continue;

    for (const artistRaw of artistValues) {
      if (!profiles.has(artistRaw)) {
        profiles.set(artistRaw, {
          artist: artistRaw,
          genres: new Set(),
          publishers: new Set(),
          years: [],
          bpms: [],
          albums: new Set(),
          trackCount: 0,
        });
      }

      const prof = profiles.get(artistRaw)!;
      prof.trackCount++;

      for (const genre of splitMultiValue(track.genre)) {
        prof.genres.add(genre.toLowerCase());
      }
      for (const publisher of splitMultiValue(track.publisher)) {
        prof.publishers.add(publisher.toLowerCase());
      }
      if (track.year && track.year > 1900 && track.year < 2100) {
        prof.years.push(track.year);
      }
      if (track.bpm && track.bpm > 40 && track.bpm < 220) {
        prof.bpms.push(track.bpm);
      }
      if (track.album && track.album.trim()) {
        prof.albums.add(track.album.trim().toLowerCase());
      }
    }
  }

  // Find target artist profile
  let targetProfile: ArtistProfile | null = null;
  for (const [name, prof] of profiles.entries()) {
    if (name.toLowerCase() === cleanTarget) {
      targetProfile = prof;
      break;
    }
  }

  if (!targetProfile) return [];

  const targetAvgYear =
    targetProfile.years.length > 0
      ? targetProfile.years.reduce((a, b) => a + b, 0) / targetProfile.years.length
      : null;

  const targetAvgBpm =
    targetProfile.bpms.length > 0
      ? targetProfile.bpms.reduce((a, b) => a + b, 0) / targetProfile.bpms.length
      : null;

  const results: SimilarArtist[] = [];

  for (const [name, candidate] of profiles.entries()) {
    if (name.toLowerCase() === cleanTarget) continue;

    // 1. Genre Score (0 - 1)
    let genreScore = 0;
    const sharedGenres: string[] = [];
    if (targetProfile.genres.size > 0 && candidate.genres.size > 0) {
      for (const g of targetProfile.genres) {
        if (candidate.genres.has(g)) {
          sharedGenres.push(g);
        }
      }
      genreScore = Math.min(1, (sharedGenres.length * 2) / (targetProfile.genres.size + candidate.genres.size));
    }

    // 2. Era / Year Proximity Score (0 - 1)
    let eraScore = 0.5; // neutral default
    let eraLabel = "";
    if (targetAvgYear !== null && candidate.years.length > 0) {
      const candAvgYear = candidate.years.reduce((a, b) => a + b, 0) / candidate.years.length;
      const yearDiff = Math.abs(targetAvgYear - candAvgYear);
      // Gaussian decay: sigma ~ 5 years
      eraScore = Math.exp(-(yearDiff * yearDiff) / 50);
      eraLabel = `${Math.round(candAvgYear)}s`;
    }

    // 3. Publisher / Sello Score (0 - 1)
    let pubScore = 0;
    const sharedPublishers: string[] = [];
    if (targetProfile.publishers.size > 0 && candidate.publishers.size > 0) {
      for (const p of targetProfile.publishers) {
        if (candidate.publishers.has(p)) {
          sharedPublishers.push(p);
        }
      }
      pubScore = sharedPublishers.length > 0 ? 1 : 0;
    }

    // 4. Shared Compilations / Albums (0 - 1)
    let albumScore = 0;
    if (targetProfile.albums.size > 0 && candidate.albums.size > 0) {
      for (const alb of targetProfile.albums) {
        if (candidate.albums.has(alb)) {
          albumScore = 1;
          break;
        }
      }
    }

    // 5. BPM Proximity Score (0 - 1)
    let bpmScore = 0.5;
    if (targetAvgBpm !== null && candidate.bpms.length > 0) {
      const candAvgBpm = candidate.bpms.reduce((a, b) => a + b, 0) / candidate.bpms.length;
      const bpmDiff = Math.abs(targetAvgBpm - candAvgBpm);
      bpmScore = Math.max(0, 1 - bpmDiff / 30);
    }

    // Weighted sum
    const totalAffinity =
      genreScore * 0.35 +
      eraScore * 0.25 +
      pubScore * 0.20 +
      albumScore * 0.15 +
      bpmScore * 0.05;

    // Convert to percentage (scaled nicely between 50% and 98%)
    const percentage = Math.round(50 + totalAffinity * 48);

    results.push({
      artistName: candidate.artist,
      affinityScore: Math.min(99, Math.max(50, percentage)),
      sharedGenres,
      sharedPublishers,
      eraRange: eraLabel,
      trackCount: candidate.trackCount,
    });
  }

  // Sort by affinity descending
  results.sort((a, b) => b.affinityScore - a.affinityScore);

  return results.slice(0, limit);
}
