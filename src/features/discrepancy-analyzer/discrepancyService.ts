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
  field: TargetField | "mik_cleanup";
  fieldLabel: string;
  timestamp: Date;
  previousValues: Array<{
    path: string;
    previousValue: string;
    previousEnergy?: number;
    previousKey?: string;
  }>;
  newValue: string;
  affectedCount: number;
  /**
   * Referencias de elementos que se ocultaron como resueltos al aplicar esta
   * acción; al deshacerla vuelven a mostrarse en el analizador.
   */
  resolvedRefs?: Array<{ kind: "cluster" | "mik"; id: string }>;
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

export interface EncodingIssue {
  id: string;
  trackPath: string;
  trackTitle: string;
  trackArtist: string;
  trackAlbum: string;
  field: "title" | "artist" | "album" | "album_artist" | "genre" | "publisher" | "composer" | "conductor" | "lyrics";
  fieldLabel: string;
  originalValue: string;
  corruptSnippet: string;
  issueDescription: string;
  suggestedFix: string;
}

const MOJIBAKE_MAP: Array<[RegExp, string]> = [
  [/Ã¡/g, "á"],
  [/Ã©/g, "é"],
  [/Ã­/g, "í"],
  [/Ã³/g, "ó"],
  [/Ãº/g, "ú"],
  [/Ã±/g, "ñ"],
  [/Ã/g, "Á"],
  [/Ã/g, "É"],
  [/Ã/g, "Í"],
  [/Ã/g, "Ó"],
  [/Ã/g, "Ú"],
  [/Ã/g, "Ñ"],
  [/Â¿/g, "¿"],
  [/Â¡/g, "¡"],
  [/â€”/g, "—"],
  [/â€“/g, "–"],
  [/â€™/g, "’"],
  [/â€˜/g, "‘"],
  [/â€œ/g, "“"],
  [/â€/g, "”"],
  [/Â°/g, "°"],
];

const SPANISH_REPLACEMENT_DICTIONARY: Array<[RegExp, string]> = [
  // Monosílabos y pronombres
  [/\b(t)\uFFFD\b/gi, "tú"],
  [/\b(m)\uFFFD\b/gi, "mí"],
  [/\b(s)\uFFFD\b/gi, "sé"],
  [/\b(l)\uFFFD\b/gi, "él"],
  [/\b(d)\uFFFD\b/gi, "dé"],
  [/\b(qu)\uFFFD\b/gi, "qué"],
  [/\b(m)\uFFFD(s)\b/gi, "más"],
  [/\b(est)\uFFFD(s)\b/gi, "estás"],
  [/\b(est)\uFFFD\b/gi, "está"],
  [/\b(est)\uFFFD(n)\b/gi, "están"],
  [/\b(aqu)\uFFFD\b/gi, "aquí"],
  [/\b(all)\uFFFD\b/gi, "allí"],
  [/\b(as)\uFFFD\b/gi, "así"],
  [/\b(c)\uFFFD(mo)\b/gi, "cómo"],
  [/\b(d)\uFFFD(nde)\b/gi, "dónde"],
  [/\b(cu)\uFFFD(ndo)\b/gi, "cuándo"],
  [/\b(qui)\uFFFD(n)\b/gi, "quién"],
  [/\b(qui)\uFFFD(nes)\b/gi, "quiénes"],
  [/\b(tambi)\uFFFD(n)\b/gi, "también"],
  [/\b(despu)\uFFFD(s)\b/gi, "después"],
  [/\b(adi)\uFFFD(s)\b/gi, "adiós"],
  [/\b(jam)\uFFFD(s)\b/gi, "jamás"],
  [/\b(quiz)\uFFFD(s)\b/gi, "quizás"],
  [/\b(adem)\uFFFD(s)\b/gi, "además"],
  [/\b(a)\uFFFD(o)\b/gi, "año"],
  [/\b(a)\uFFFD(os)\b/gi, "años"],
  [/\b(se)\uFFFD(or)\b/gi, "señor"],
  [/\b(se)\uFFFD(ora)\b/gi, "señora"],
  [/\b(se)\uFFFD(orita)\b/gi, "señorita"],
  [/\b(so)\uFFFD(ando)\b/gi, "soñando"],
  [/\b(sue)\uFFFD(o)\b/gi, "sueño"],
  [/\b(sue)\uFFFD(os)\b/gi, "sueños"],
  [/\b(coraz)\uFFFD(n)\b/gi, "corazón"],
  [/\b(cancin|canci)\uFFFD(n)\b/gi, "canción"],
  [/\b(ilusin|ilusi)\uFFFD(n)\b/gi, "ilusión"],
  [/\b(pasin|pasi)\uFFFD(n)\b/gi, "pasión"],
  [/\b(traicin|traici)\uFFFD(n)\b/gi, "traición"],
  [/\b(perd)\uFFFD\b/gi, "perdí"],
  [/\b(llor)\uFFFD\b/gi, "lloró"],
  [/\b(volvi)\uFFFD\b/gi, "volvió"],
  [/\b(muri)\uFFFD\b/gi, "murió"],
  [/\b(sent)\uFFFD\b/gi, "sentí"],
  [/\b(am)\uFFFD\b/gi, "amó"],
  [/\b(dej)\uFFFD\b/gi, "dejó"],
  [/\b(lleg)\uFFFD\b/gi, "llegó"],
  [/\b(cant)\uFFFD\b/gi, "cantó"],
  [/\b(bail)\uFFFD\b/gi, "bailó"],
  [/\b(olvid)\uFFFD\b/gi, "olvidó"],
  [/\b(record)\uFFFD\b/gi, "recordó"],
  [/\b(agrupaci)\uFFFD(n)\b/gi, "agrupación"],
  [/\b(producci)\uFFFD(n)\b/gi, "producción"],
  [/\b(grabaci)\uFFFD(n)\b/gi, "grabación"],
  [/\b(edici)\uFFFD(n)\b/gi, "edición"],
  // Terminaciones regulares en -ción y -sión con 
  [/(\w+)ci\uFFFDn\b/gi, "$1ción"],
  [/(\w+)si\uFFFDn\b/gi, "$1sión"],
];

export function hasEncodingIssue(text: string): boolean {
  if (!text) return false;
  if (text.includes("\uFFFD")) return true;
  return MOJIBAKE_MAP.some(([regex]) => regex.test(text));
}

export function autoFixEncoding(text: string): string {
  if (!text) return "";
  let fixed = text;

  // 1. Corregir Mojibake
  for (const [pattern, repl] of MOJIBAKE_MAP) {
    fixed = fixed.replace(pattern, repl);
  }

  // 2. Corregir caracteres de reemplazo conocidos del español
  if (fixed.includes("\uFFFD")) {
    for (const [pattern, repl] of SPANISH_REPLACEMENT_DICTIONARY) {
      fixed = fixed.replace(pattern, (match) => {
        if (match === match.toUpperCase()) return repl.toUpperCase();
        if (match[0] === match[0].toUpperCase()) {
          return repl.charAt(0).toUpperCase() + repl.slice(1);
        }
        return repl;
      });
    }
  }

  return fixed;
}

export function findEncodingIssues(tracks: AudioMetadata[]): EncodingIssue[] {
  const issues: EncodingIssue[] = [];
  const fieldsToCheck: Array<{
    key: "title" | "artist" | "album" | "album_artist" | "genre" | "publisher" | "composer" | "conductor" | "lyrics";
    label: string;
  }> = [
    { key: "title", label: "Título" },
    { key: "artist", label: "Grupo" },
    { key: "album", label: "Álbum" },
    { key: "album_artist", label: "Cantante" },
    { key: "genre", label: "Género" },
    { key: "publisher", label: "Sello" },
    { key: "composer", label: "Compositor" },
    { key: "conductor", label: "Director" },
    { key: "lyrics", label: "Letra / Karaoke" },
  ];

  for (const track of tracks) {
    for (const field of fieldsToCheck) {
      const val = track[field.key];
      if (typeof val === "string" && hasEncodingIssue(val)) {
        let snippet = val;
        if (field.key === "lyrics") {
          const lines = val.split("\n").filter((l) => hasEncodingIssue(l));
          snippet = lines.slice(0, 3).map((l) => l.trim()).join(" // ");
        }

        const isReplacement = val.includes("\uFFFD");
        const issueDescription = isReplacement
          ? "Carácter de reemplazo Unicode (\uFFFD / )"
          : "Secuencia Mojibake UTF-8 corrupta";

        const suggestedFix = autoFixEncoding(val);

        issues.push({
          id: `enc-${track.path}-${field.key}`,
          trackPath: track.path,
          trackTitle: track.title || track.filename,
          trackArtist: track.artist || "Desconocido",
          trackAlbum: track.album || "",
          field: field.key,
          fieldLabel: field.label,
          originalValue: val,
          corruptSnippet: snippet,
          issueDescription,
          suggestedFix,
        });
      }
    }
  }

  return issues;
}

function analyzePairDiscrepancy(a: string, b: string): string[] | null {
  if (a === b) return null;

  const reasons: string[] = [];

  const aCleanSpaces = normalizeWhitespace(a);
  const bCleanSpaces = normalizeWhitespace(b);

  // 0. Detección de caracteres corruptos o errores de codificación ( / mojibake)
  if (hasEncodingIssue(a) || hasEncodingIssue(b)) {
    const aFixed = autoFixEncoding(a);
    const bFixed = autoFixEncoding(b);
    if (
      aFixed.toLowerCase() === bFixed.toLowerCase() ||
      removeDiacritics(aFixed.toLowerCase()) === removeDiacritics(bFixed.toLowerCase())
    ) {
      reasons.push("Error de codificación (carácter corrupto  o mojibake)");
      return reasons;
    }
  }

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
 * Construye un identificador estable para un grupo de discrepancias a partir
 * del campo y del conjunto ordenado de variantes. Así el grupo conserva su
 * identidad aunque cambie el orden de las pistas o el número de resultados.
 */
export function buildDiscrepancyClusterId(field: TargetField, variantValues: string[]): string {
  const uniqueSorted = Array.from(new Set(variantValues)).sort((a, b) =>
    a.localeCompare(b, "es")
  );
  return `cluster:${field}:${JSON.stringify(uniqueSorted)}`;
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
        id: buildDiscrepancyClusterId(field, variants.map((v) => v.value)),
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
