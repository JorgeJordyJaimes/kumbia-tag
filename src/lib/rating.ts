/** Límite superior de la clasificación en estrellas. */
export const MAX_RATING = 5;

/**
 * Convierte una calificación a unidades de media estrella (`0` = sin nota,
 * `1` = 0.5★ … `10` = 5★). Redondea al medio más cercano y acota el rango.
 */
export function ratingToHalfUnits(value?: number | null): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.min(10, Math.max(1, Math.round(value * 2)));
}

/** Normaliza una calificación a 0 (sin nota) o a un múltiplo de 0.5 entre 0.5 y 5. */
export function normalizeRating(value?: number | null): number {
  return ratingToHalfUnits(value) / 2;
}

/**
 * Nuevo valor tras hacer clic en una nota: repetir exactamente el valor activo
 * quita la clasificación (0); cualquier otro valor se normaliza y se fija.
 */
export function toggleRatingSelection(previous: number, clicked: number): number {
  const normalized = normalizeRating(clicked);
  return normalizeRating(previous) === normalized ? 0 : normalized;
}

/** Texto numérico compacto: `""`, `"4"`, `"3.5"`, `"5"`. */
export function formatRatingValue(value?: number | null): string {
  const units = ratingToHalfUnits(value);
  if (units === 0) return "";
  return units % 2 === 0 ? `${units / 2}` : `${(units / 2).toFixed(1)}`;
}

/**
 * Descripción legible en español: `"Media estrella"`, `"1 estrella"`,
 * `"2 estrellas y media"`, etc.
 */
export function formatRatingText(value?: number | null): string {
  const units = ratingToHalfUnits(value);
  if (units === 0) return "Sin clasificación";
  const whole = Math.floor(units / 2);
  const hasHalf = units % 2 === 1;
  if (whole === 0) return "Media estrella";
  const base = `${whole} ${whole === 1 ? "estrella" : "estrellas"}`;
  return hasHalf ? `${base} y media` : base;
}

/** Clave de faceta (`"4.5"`, `"4"` o `"unrated"`). */
export function ratingToFilterValue(value?: number | null): string {
  return formatRatingValue(value) || "unrated";
}
