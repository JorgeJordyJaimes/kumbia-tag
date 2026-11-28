/**
 * Convención de KumbiaTag: un campo de metadatos puede contener varios
 * valores separados por punto y coma (`;` o `；`).
 *
 * `splitMultiValue` separa, recorta y elimina vacíos. También elimina
 * duplicados dentro del mismo campo (sin distinguir mayúsculas) para que una
 * pista no se cuente dos veces en la misma faceta o grupo.
 */
export function splitMultiValue(value?: string | null): string[] {
  if (!value) return [];

  const result: string[] = [];
  const seen = new Set<string>();

  for (const part of value.split(/[;；]/)) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }

  return result;
}

/** Une los valores separados por `;` con un separador visual compacto. */
export function formatMultiValue(
  value?: string | null,
  separator = " · "
): string {
  return splitMultiValue(value).join(separator);
}
