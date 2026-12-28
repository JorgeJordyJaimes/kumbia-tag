import type { AudioMetadata } from "../../types";
import { splitMultiValue } from "../../lib/multiValue";
import { getTrackGroupValues, type GroupByField } from "./grouping";

type AffinityFactor =
  | "genre"
  | "singers"
  | "groups"
  | "publishers"
  | "era"
  | "bpm"
  | "albums";

export interface EntityProfile {
  kind: GroupByField;
  key: string;
  displayKey: string;
  trackCount: number;
  genreCounts: Map<string, number>;
  singers: Set<string>;
  groups: Set<string>;
  publishers: Set<string>;
  albums: Set<string>;
  years: number[];
  bpms: number[];
  displayValues: Map<string, string>;
}

export interface EntityAffinityResult {
  key: string;
  normalizedKey: string;
  score: number;
  trackCount: number;
  sharedGenres: string[];
  sharedPublishers: string[];
  sharedArtists: string[];
  sharedSingers: string[];
  sharedGroups: string[];
  sharedAlbums: string[];
  targetAverageYear: number | null;
  candidateAverageYear: number | null;
  targetAverageBpm: number | null;
  candidateAverageBpm: number | null;
}

export interface AffinityFactorInfo {
  factor: string;
  label: string;
  weight: number;
  detail: string;
}

const FACTOR_META: Record<
  AffinityFactor,
  { label: string; detail: string }
> = {
  genre: {
    label: "Géneros",
    detail: "Distribución de géneros en común (similitud coseno)",
  },
  singers: {
    label: "Cantante",
    detail: "Mismo cantante / voz líder en las pistas",
  },
  groups: {
    label: "Grupo",
    detail: "Mismo grupo musical en las pistas",
  },
  publishers: {
    label: "Sello",
    detail: "Misma discográfica o sello compartido",
  },
  era: {
    label: "Época",
    detail: "Años promedio cercanos (diferencia <= 10 años)",
  },
  bpm: {
    label: "BPM",
    detail: "Tempo promedio cercano (diferencia <= 30 BPM)",
  },
  albums: {
    label: "Álbumes",
    detail: "Álbumes compartidos entre las entidades",
  },
};

/** Pesos explicados de cada tipo de entidad, para la definición de la UI. */
export function getAffinityWeights(kind: GroupByField): AffinityFactorInfo[] {
  const weights = WEIGHTS[kind];
  return (Object.keys(weights) as AffinityFactor[])
    .filter((factor) => (weights[factor] ?? 0) > 0)
    .map((factor) => ({
      factor,
      label: FACTOR_META[factor].label,
      weight: weights[factor] ?? 0,
      detail: FACTOR_META[factor].detail,
    }));
}

const WEIGHTS: Record<
  GroupByField,
  Partial<Record<AffinityFactor, number>>
> = {
  album: {
    genre: 40,
    singers: 20,
    groups: 10,
    publishers: 10,
    era: 15,
    bpm: 5,
  },
  album_artist: {
    genre: 35,
    singers: 10,
    groups: 10,
    publishers: 20,
    era: 15,
    bpm: 5,
    albums: 5,
  },
  artist: {
    genre: 35,
    singers: 10,
    groups: 10,
    publishers: 20,
    era: 15,
    bpm: 5,
    albums: 5,
  },
  genre: {
    genre: 20,
    singers: 25,
    groups: 10,
    publishers: 20,
    era: 15,
    bpm: 10,
  },
  year: {
    genre: 40,
    singers: 25,
    groups: 10,
    publishers: 15,
    bpm: 10,
  },
  publisher: {
    genre: 35,
    singers: 25,
    groups: 10,
    era: 20,
    bpm: 10,
  },
  bpm: {
    genre: 35,
    singers: 15,
    groups: 10,
    publishers: 10,
    era: 10,
    bpm: 20,
  },
  key: {
    genre: 30,
    singers: 15,
    groups: 10,
    publishers: 10,
    era: 10,
    bpm: 20,
    albums: 5,
  },
  energy: {
    genre: 40,
    singers: 10,
    groups: 10,
    publishers: 10,
    era: 10,
    bpm: 20,
  },
};

/** Clave de comparación: minúsculas, sin diacríticos y con espacios normalizados. */
export function normalizeAffinityKey(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

function emptyProfile(
  kind: GroupByField,
  key: string,
  displayKey: string
): EntityProfile {
  return {
    kind,
    key,
    displayKey,
    trackCount: 0,
    genreCounts: new Map(),
    singers: new Set(),
    groups: new Set(),
    publishers: new Set(),
    albums: new Set(),
    years: [],
    bpms: [],
    displayValues: new Map(),
  };
}

function addDisplayValue(
  profile: EntityProfile,
  rawValue: string
): string | null {
  const key = normalizeAffinityKey(rawValue);
  if (!key) return null;
  if (!profile.displayValues.has(key)) {
    profile.displayValues.set(key, rawValue.trim());
  }
  return key;
}

function addTrack(profile: EntityProfile, track: AudioMetadata): void {
  profile.trackCount += 1;

  for (const genre of splitMultiValue(track.genre)) {
    const key = addDisplayValue(profile, genre);
    if (!key) continue;
    profile.genreCounts.set(key, (profile.genreCounts.get(key) || 0) + 1);
  }
  for (const singer of splitMultiValue(track.album_artist)) {
    const key = addDisplayValue(profile, singer);
    if (key) profile.singers.add(key);
  }
  for (const group of splitMultiValue(track.artist)) {
    const key = addDisplayValue(profile, group);
    if (key) profile.groups.add(key);
  }
  for (const publisher of splitMultiValue(track.publisher)) {
    const key = addDisplayValue(profile, publisher);
    if (key) profile.publishers.add(key);
  }
  for (const album of splitMultiValue(track.album)) {
    const key = addDisplayValue(profile, album);
    if (key) profile.albums.add(key);
  }

  if (
    typeof track.year === "number" &&
    track.year >= 1900 &&
    track.year <= 2100
  ) {
    profile.years.push(track.year);
  }
  if (
    typeof track.bpm === "number" &&
    track.bpm >= 40 &&
    track.bpm <= 220
  ) {
    profile.bpms.push(track.bpm);
  }
}

function groupProfile(
  kind: GroupByField,
  key: string,
  displayKey: string,
  tracks: AudioMetadata[]
): EntityProfile {
  const profile = emptyProfile(kind, key, displayKey);
  for (const track of tracks) addTrack(profile, track);
  return profile;
}

/** Perfiles de todas las entidades del tipo indicado. */
export function buildEntityProfiles(
  tracks: AudioMetadata[],
  kind: GroupByField
): EntityProfile[] {
  const profiles = new Map<string, EntityProfile>();

  for (const track of tracks) {
    for (const displayKey of getTrackGroupValues(track, kind)) {
      const key = normalizeAffinityKey(displayKey);
      if (!key) continue;

      let profile = profiles.get(key);
      if (!profile) {
        profile = emptyProfile(kind, key, displayKey);
        profiles.set(key, profile);
      }
      addTrack(profile, track);
    }
  }

  return Array.from(profiles.values());
}

function cosine(
  first: Map<string, number>,
  second: Map<string, number>
): number | null {
  if (first.size === 0 || second.size === 0) return null;

  let dot = 0;
  let firstNorm = 0;
  let secondNorm = 0;

  for (const [key, value] of first) {
    firstNorm += value * value;
    const other = second.get(key);
    if (other) dot += value * other;
  }
  for (const value of second.values()) {
    secondNorm += value * value;
  }

  if (firstNorm === 0 || secondNorm === 0) return null;
  return dot / Math.sqrt(firstNorm * secondNorm);
}

function jaccard(
  first: Set<string>,
  second: Set<string>
): number | null {
  if (first.size === 0 || second.size === 0) return null;

  let intersection = 0;
  for (const value of first) {
    if (second.has(value)) intersection += 1;
  }
  const union = first.size + second.size - intersection;
  return union === 0 ? null : intersection / union;
}

function setIntersection(
  first: Set<string>,
  second: Set<string>,
  display?: Map<string, string>
): string[] {
  return Array.from(first)
    .filter((value) => second.has(value))
    .map((value) => display?.get(value) ?? value)
    .sort((a, b) => a.localeCompare(b));
}

function mapIntersection(
  first: Map<string, number>,
  second: Map<string, number>,
  display?: Map<string, string>
): string[] {
  return Array.from(first.keys())
    .filter((value) => second.has(value))
    .map((value) => display?.get(value) ?? value)
    .sort((a, b) => a.localeCompare(b));
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function proximity(first: number | null, second: number | null, span: number): number | null {
  if (first === null || second === null) return null;
  return 1 - Math.min(1, Math.abs(first - second) / span);
}

function factorValue(
  factor: AffinityFactor,
  target: EntityProfile,
  candidate: EntityProfile
): number | null {
  switch (factor) {
    case "genre":
      return cosine(target.genreCounts, candidate.genreCounts);
    case "singers":
      return jaccard(target.singers, candidate.singers);
    case "groups":
      return jaccard(target.groups, candidate.groups);
    case "publishers":
      return jaccard(target.publishers, candidate.publishers);
    case "albums":
      return jaccard(target.albums, candidate.albums);
    case "era":
      return proximity(average(target.years), average(candidate.years), 10);
    case "bpm":
      return proximity(average(target.bpms), average(candidate.bpms), 30);
  }
}

function scoreCandidate(
  kind: GroupByField,
  target: EntityProfile,
  candidate: EntityProfile
): number {
  const weights = WEIGHTS[kind];
  let weighted = 0;
  let availableWeight = 0;

  for (const factor of Object.keys(weights) as AffinityFactor[]) {
    const weight = weights[factor] ?? 0;
    if (weight <= 0) continue;

    const value = factorValue(factor, target, candidate);
    if (value === null) continue;

    weighted += value * weight;
    availableWeight += weight;
  }

  if (availableWeight === 0) return 0;
  return Math.round((weighted / availableWeight) * 1000) / 10;
}

/**
 * Afinidad entre una entidad objetivo y las demás entidades de su mismo tipo.
 * Los candidatos salen de `allTracks`; el objetivo puede recibir sus pistas
 * completas en `targetTracks` para no depender de las facetas activas.
 */
export function calculateEntityAffinity(
  kind: GroupByField,
  targetKey: string,
  allTracks: AudioMetadata[],
  targetTracks?: AudioMetadata[],
  limit = 8
): EntityAffinityResult[] {
  const profiles = buildEntityProfiles(allTracks, kind);
  const normalizedTarget = normalizeAffinityKey(targetKey);
  const libraryTarget = profiles.find(
    (profile) => profile.key === normalizedTarget
  );
  const target =
    libraryTarget ??
    (targetTracks && targetTracks.length > 0
      ? groupProfile(kind, normalizedTarget, targetKey, targetTracks)
      : undefined);

  if (!target) return [];

  const results: EntityAffinityResult[] = [];
  for (const candidate of profiles) {
    if (candidate.key === target.key) continue;

    const score = scoreCandidate(kind, target, candidate);
    if (score <= 0) continue;

    const sharedSingers = setIntersection(
      target.singers,
      candidate.singers,
      candidate.displayValues
    );
    const sharedGroups = setIntersection(
      target.groups,
      candidate.groups,
      candidate.displayValues
    );

    results.push({
      key: candidate.displayKey,
      normalizedKey: candidate.key,
      score,
      trackCount: candidate.trackCount,
      sharedGenres: mapIntersection(
        target.genreCounts,
        candidate.genreCounts,
        candidate.displayValues
      ),
      sharedPublishers: setIntersection(
        target.publishers,
        candidate.publishers,
        candidate.displayValues
      ),
      sharedArtists: Array.from(new Set([...sharedSingers, ...sharedGroups])).sort(
        (a, b) => a.localeCompare(b)
      ),
      sharedSingers,
      sharedGroups,
      sharedAlbums: setIntersection(
        target.albums,
        candidate.albums,
        candidate.displayValues
      ),
      targetAverageYear: average(target.years),
      candidateAverageYear: average(candidate.years),
      targetAverageBpm: average(target.bpms),
      candidateAverageBpm: average(candidate.bpms),
    });
  }

  return results
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.trackCount - a.trackCount ||
        a.key.localeCompare(b.key)
    )
    .slice(0, Math.max(0, limit));
}
