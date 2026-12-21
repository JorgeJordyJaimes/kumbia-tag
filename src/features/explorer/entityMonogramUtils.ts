import type { EntityImageType } from "../../services/entityImages";

/** Tonos disponibles para el monograma de una entidad sin fotografía. */
export const ENTITY_MONOGRAM_TONES = [
  "emerald",
  "sky",
  "violet",
  "amber",
  "rose",
  "teal",
  "indigo",
  "orange",
  "cyan",
  "fuchsia",
] as const;

export type EntityMonogramTone = (typeof ENTITY_MONOGRAM_TONES)[number];

export type EntityMonogramKind = EntityImageType | "album" | string;

/**
 * Clases de fondo y texto por tono. Cada tono tiene variante clara y oscura
 * con contraste alto (texto 900/100 sobre fondos muy claros/oscurizados).
 */
export const ENTITY_MONOGRAM_TONE_CLASSES: Record<EntityMonogramTone, string> = {
  emerald:
    "bg-gradient-to-br from-emerald-100 via-emerald-50 to-teal-100 text-emerald-900 dark:from-emerald-500/25 dark:via-emerald-500/10 dark:to-teal-500/15 dark:text-emerald-100",
  sky:
    "bg-gradient-to-br from-sky-100 via-sky-50 to-cyan-100 text-sky-900 dark:from-sky-500/25 dark:via-sky-500/10 dark:to-cyan-500/15 dark:text-sky-100",
  violet:
    "bg-gradient-to-br from-violet-100 via-violet-50 to-fuchsia-100 text-violet-900 dark:from-violet-500/25 dark:via-violet-500/10 dark:to-fuchsia-500/15 dark:text-violet-100",
  amber:
    "bg-gradient-to-br from-amber-100 via-amber-50 to-orange-100 text-amber-900 dark:from-amber-500/25 dark:via-amber-500/10 dark:to-orange-500/15 dark:text-amber-100",
  rose:
    "bg-gradient-to-br from-rose-100 via-rose-50 to-pink-100 text-rose-900 dark:from-rose-500/25 dark:via-rose-500/10 dark:to-pink-500/15 dark:text-rose-100",
  teal:
    "bg-gradient-to-br from-teal-100 via-teal-50 to-emerald-100 text-teal-900 dark:from-teal-500/25 dark:via-teal-500/10 dark:to-emerald-500/15 dark:text-teal-100",
  indigo:
    "bg-gradient-to-br from-indigo-100 via-indigo-50 to-blue-100 text-indigo-900 dark:from-indigo-500/25 dark:via-indigo-500/10 dark:to-blue-500/15 dark:text-indigo-100",
  orange:
    "bg-gradient-to-br from-orange-100 via-orange-50 to-amber-100 text-orange-900 dark:from-orange-500/25 dark:via-orange-500/10 dark:to-amber-500/15 dark:text-orange-100",
  cyan:
    "bg-gradient-to-br from-cyan-100 via-cyan-50 to-sky-100 text-cyan-900 dark:from-cyan-500/25 dark:via-cyan-500/10 dark:to-sky-500/15 dark:text-cyan-100",
  fuchsia:
    "bg-gradient-to-br from-fuchsia-100 via-fuchsia-50 to-purple-100 text-fuchsia-900 dark:from-fuchsia-500/25 dark:via-fuchsia-500/10 dark:to-purple-500/15 dark:text-fuchsia-100",
};

/** Primera letra o dígito de una palabra (admite acentos y ñ). */
function firstGlyph(word: string): string {
  const match = word.match(/[\p{L}\p{N}]/u);
  return match ? match[0] : "";
}

/**
 * Iniciales legibles a partir del nombre de una entidad.
 *
 * - Toma la primera letra de las dos primeras palabras con contenido.
 * - Ignora apodos entre comillas y aclaraciones entre paréntesis, para que
 *   `Alberto Amorós Cortijo "Rocky"` quede en `AA` y no en `AE`.
 * - Si el nombre es solo una aclaración (`(Sin especificar)`), usa sus
 *   palabras reales (`SE`).
 * - Si no hay ningún carácter aprovechable, devuelve `♪`.
 */
export function getEntityInitials(name: string): string {
  const raw = (name ?? "").trim();
  if (!raw) return "♪";

  const withoutDecorations = raw
    .replace(/["“”«»][^"“”«»]*["“”«»]/g, " ")
    .replace(/'[^']*'/g, " ")
    .replace(/\([^)]*\)/g, " ");

  const pickInitials = (source: string): string =>
    source
      .split(/[\s._/\\-]+/)
      .map(firstGlyph)
      .filter(Boolean)
      .slice(0, 2)
      .join("");

  const initials = pickInitials(withoutDecorations);
  if (initials) return initials.toLocaleUpperCase();

  const fallback = pickInitials(raw.replace(/[()[\]]/g, " "));
  return fallback ? fallback.toLocaleUpperCase() : "♪";
}

/** Hash FNV-1a de 32 bits: estable entre sesiones y equipos. */
function stableHash(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Elige un tono estable para la entidad. La misma entidad (tipo + nombre)
 * recibe siempre el mismo color, sin depender del orden de la lista ni de la
 * sesión; dos entidades distintas pueden compartir tono.
 */
export function getEntityMonogramTone(
  name: string,
  kind: EntityMonogramKind = "entity"
): EntityMonogramTone {
  const normalizedName = (name ?? "").trim().toLocaleLowerCase();
  const normalizedKind = String(kind || "entity").toLocaleLowerCase();
  const index =
    stableHash(`${normalizedKind}:${normalizedName}`) % ENTITY_MONOGRAM_TONES.length;
  return ENTITY_MONOGRAM_TONES[index];
}

/** Clases completas de fondo y texto del monograma. */
export function getEntityMonogramClasses(
  name: string,
  kind: EntityMonogramKind = "entity"
): string {
  return ENTITY_MONOGRAM_TONE_CLASSES[getEntityMonogramTone(name, kind)];
}
