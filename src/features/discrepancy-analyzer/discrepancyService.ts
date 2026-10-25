import { AudioMetadata } from "../../types";

export type TargetField =
  | "album_artist"
  | "artist"
  | "album"
  | "genre"
  | "publisher"
  | "composer"
  | "conductor";

export interface FieldDefinition {
  key: TargetField;
  label: string;
  description: string;
}

export const TARGET_FIELDS: FieldDefinition[] = [
  { key: "album_artist", label: "Cantante", description: "Voz principal / Solista (album_artist)" },
  { key: "artist", label: "Grupo", description: "Nombre de la agrupación / Banda (artist)" },
  { key: "album", label: "Álbum", description: "Nombre del disco / Producción (album)" },
  { key: "genre", label: "Género", description: "Estilo musical (ej. Cumbia Sanjuanera, Chicha)" },
  { key: "publisher", label: "Editor / Sello Discográfico", description: "Sello discográfico (ej. Infopesa, Horóscopo)" },
  { key: "composer", label: "Compositor", description: "Autor de la letra y música" },
  { key: "conductor", label: "Conductor / Director", description: "Director de la orquesta / agrupación" },
];

export interface VariantItem {
  value: string;
  count: number;
  sampleTitles: string[];
  trackPaths: string[];
}

export interface DiscrepancyCluster {
  id: string;
  field: TargetField;
  fieldLabel: string;
  variants: VariantItem[];
  reasons: string[];
  totalAffectedTracks: number;
  suggestedCanonical: string;
}

export interface UndoAction {
  id: string;
  field: TargetField;
  fieldLabel: string;
  timestamp: Date;
  previousValues: Array<{ path: string; previousValue: string }>;
  newValue: string;
  affectedCount: number;
}

/**
 * Normaliza una cadena eliminando diacríticos (tildes/acentos).
 */
export function removeDiacritics(str: string): string {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/**
 * Normaliza espacios: reemplaza secuencias de 2 o más espacios por 1 y elimina espacios iniciales/finales.
 */
export function normalizeWhitespace(str: string): string {
  return str.replace(/\s+/g, " ").trim();
}

/**
 * Distancia de Levenshtein entre dos cadenas para detectar erratas tipográficas.
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1, // eliminación
        dp[i][j - 1] + 1, // inserción
        dp[i - 1][j - 1] + cost // sustitución
      );
    }
  }

  return dp[m][n];
}

/**
 * Compara dos variantes y determina si existe una discrepancia susceptible de corrección.
 * Retorna las razones detectadas o null si no se consideran discrepantes.
 */
function analyzePairDiscrepancy(a: string, b: string): string[] | null {
  if (a === b) return null;

  const reasons: string[] = [];

  const aCleanSpaces = normalizeWhitespace(a);
  const bCleanSpaces = normalizeWhitespace(b);

  // 1. Doble espacio o espacios en blanco residuales
  if (aCleanSpaces === bCleanSpaces && a !== b) {
    reasons.push("Espacios múltiples redundantes o espacios iniciales/finales");
    return reasons;
  }

  const aLower = aCleanSpaces.toLowerCase();
  const bLower = bCleanSpaces.toLowerCase();

  // 2. Mayúsculas y minúsculas
  if (aLower === bLower && aCleanSpaces !== bCleanSpaces) {
    reasons.push("Diferencia de mayúsculas/minúsculas (capitalización)");
    return reasons;
  }

  // 3. Tildes y acentos ortográficos
  const aNoDiacritics = removeDiacritics(aLower);
  const bNoDiacritics = removeDiacritics(bLower);

  if (aNoDiacritics === bNoDiacritics && aLower !== bLower) {
    reasons.push("Diferencia ortográfica en acentos o tildes (ej: 'Óscar' vs 'Oscar')");
    return reasons;
  }

  // 4. Puntuación o signos superfluos
  const aNoPunct = aNoDiacritics.replace(/[.,\-_/\\()]/g, "");
  const bNoPunct = bNoDiacritics.replace(/[.,\-_/\\()]/g, "");
  if (aNoPunct === bNoPunct && aNoPunct.length > 2) {
    reasons.push("Diferencia por puntuación o signos especiales adicionales");
    return reasons;
  }

  // 5. Similitud tipográfica (Levenshtein) para erratas leves (ej: "Cumbia Fuzz" vs "Cumbia Fuzzz")
  const maxLen = Math.max(aNoDiacritics.length, bNoDiacritics.length);
  if (maxLen >= 4) {
    const dist = levenshteinDistance(aNoDiacritics, bNoDiacritics);
    // Erratas de 1 o 2 caracteres siempre que no exceda el 25% de la longitud
    if (dist > 0 && dist <= 2 && dist / maxLen <= 0.25) {
      if (dist === 1) {
        reasons.push("Posible error tipográfico (1 letra de diferencia)");
      } else {
        reasons.push("Posible error tipográfico leve (2 letras de diferencia)");
      }
      return reasons;
    }
  }

  return null;
}

/**
 * Escanea la biblioteca completa para el campo seleccionado y agrupa las discrepancias en clusters.
 */
export function findDiscrepancies(
  tracks: AudioMetadata[],
  field: TargetField
): DiscrepancyCluster[] {
  const fieldDef = TARGET_FIELDS.find((f) => f.key === field);
  const fieldLabel = fieldDef ? fieldDef.label : field;

  // 1. Recolectar valores únicos con sus pistas asociadas
  const variantMap = new Map<string, { count: number; sampleTitles: string[]; trackPaths: string[] }>();

  for (const track of tracks) {
    const val = track[field];
    if (typeof val === "string" && val.trim().length > 0) {
      const existing = variantMap.get(val);
      const title = track.title || track.filename;
      if (existing) {
        existing.count++;
        existing.trackPaths.push(track.path);
        if (existing.sampleTitles.length < 3 && !existing.sampleTitles.includes(title)) {
          existing.sampleTitles.push(title);
        }
      } else {
        variantMap.set(val, {
          count: 1,
          sampleTitles: [title],
          trackPaths: [track.path],
        });
      }
    }
  }

  const uniqueValues = Array.from(variantMap.keys());
  if (uniqueValues.length <= 1) return [];

  // 2. Grafo de adyacencia para componentes conectados (Disjoint-Set / Clustering)
  const adj = new Map<string, Array<{ neighbor: string; reasons: string[] }>>();
  for (const val of uniqueValues) {
    adj.set(val, []);
  }

  for (let i = 0; i < uniqueValues.length; i++) {
    for (let j = i + 1; j < uniqueValues.length; j++) {
      const valA = uniqueValues[i];
      const valB = uniqueValues[j];
      const reasons = analyzePairDiscrepancy(valA, valB);
      if (reasons && reasons.length > 0) {
        adj.get(valA)!.push({ neighbor: valB, reasons });
        adj.get(valB)!.push({ neighbor: valA, reasons });
      }
    }
  }

  // 3. Extraer componentes conectados (Clusters con >= 2 variantes)
  const visited = new Set<string>();
  const clusters: DiscrepancyCluster[] = [];

  for (const val of uniqueValues) {
    if (visited.has(val)) continue;

    const component: string[] = [];
    const clusterReasons = new Set<string>();
    const queue: string[] = [val];
    visited.add(val);

    while (queue.length > 0) {
      const current = queue.shift()!;
      component.push(current);

      const neighbors = adj.get(current) || [];
      for (const edge of neighbors) {
        edge.reasons.forEach((r) => clusterReasons.add(r));
        if (!visited.has(edge.neighbor)) {
          visited.add(edge.neighbor);
          queue.push(edge.neighbor);
        }
      }
    }

    if (component.length >= 2) {
      // Ordenar las variantes del cluster por mayor cantidad de pistas (la más común primero)
      const variants: VariantItem[] = component
        .map((v) => {
          const data = variantMap.get(v)!;
          return {
            value: v,
            count: data.count,
            sampleTitles: data.sampleTitles,
            trackPaths: data.trackPaths,
          };
        })
        .sort((a, b) => b.count - a.count);

      const totalAffectedTracks = variants.reduce((sum, v) => sum + v.count, 0);

      // La variante recomendada es la que tiene mayor cantidad de pistas y el formato más limpio
      const suggestedCanonical = variants[0].value;

      clusters.push({
        id: `cluster-${field}-${clusters.length + 1}`,
        field,
        fieldLabel,
        variants,
        reasons: Array.from(clusterReasons),
        totalAffectedTracks,
        suggestedCanonical,
      });
    }
  }

  // Ordenar clusters por cantidad de pistas afectadas (los más urgentes primero)
  return clusters.sort((a, b) => b.totalAffectedTracks - a.totalAffectedTracks);
}
