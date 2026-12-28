import type { EntityAffinityResult } from "./entityAffinity";
import { getAffinityWeights } from "./entityAffinity";
import type { GroupByField } from "./grouping";

export interface AffinityMatchRow {
  label: string;
  value: string;
  title?: string;
}

function summarizeValues(
  values: readonly string[],
  maxVisible = 4
): { value: string; title?: string } {
  const shown = values.slice(0, maxVisible).join(" · ");
  if (values.length <= maxVisible) return { value: shown };
  return {
    value: `${shown} +${values.length - maxVisible}`,
    title: values.join(" · "),
  };
}

/**
 * Filas legibles con los rasgos que comparten la entidad activa y una
 * candidata, limitadas a los factores que realmente pesan en su tipo.
 */
export function buildAffinityMatches(
  result: EntityAffinityResult,
  kind: GroupByField
): AffinityMatchRow[] {
  const weighted = new Set(
    getAffinityWeights(kind).map((info) => info.factor)
  );
  const rows: AffinityMatchRow[] = [];

  const addList = (factor: string, label: string, values: readonly string[]) => {
    if (!weighted.has(factor) || values.length === 0) return;
    const summary = summarizeValues(values);
    rows.push({ label, value: summary.value, title: summary.title });
  };

  addList("genre", "Géneros", result.sharedGenres);
  addList("singers", "Cantante", result.sharedSingers);
  addList("groups", "Grupo", result.sharedGroups);
  addList("publishers", "Sello", result.sharedPublishers);
  addList("albums", "Álbumes", result.sharedAlbums);

  if (
    weighted.has("era") &&
    result.targetAverageYear !== null &&
    result.candidateAverageYear !== null
  ) {
    const targetYear = Math.round(result.targetAverageYear);
    const candidateYear = Math.round(result.candidateAverageYear);
    const gap = Math.abs(targetYear - candidateYear);
    rows.push({
      label: "Época",
      value: `${targetYear} ≈ ${candidateYear} (Δ ${gap} ${gap === 1 ? "año" : "años"})`,
    });
  }

  if (
    weighted.has("bpm") &&
    result.targetAverageBpm !== null &&
    result.candidateAverageBpm !== null
  ) {
    const targetBpm = result.targetAverageBpm;
    const candidateBpm = result.candidateAverageBpm;
    const gap = Math.abs(targetBpm - candidateBpm);
    rows.push({
      label: "BPM",
      value: `${targetBpm.toFixed(1)} ≈ ${candidateBpm.toFixed(1)} (Δ ${gap.toFixed(1)})`,
    });
  }

  return rows;
}
