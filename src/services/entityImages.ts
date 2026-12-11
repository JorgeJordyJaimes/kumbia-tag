import manifest from "../assets/entity-images/manifest.json";

/**
 * Tipos de entidad con imagen precargada. Vocalista (`singer`) y grupo
 * (`group`) son entidades distintas con su propia foto, aunque el cantante
 * pertenezca al grupo o ambos compartan nombre.
 */
export type EntityImageType = "publisher" | "singer" | "group" | "genre";

interface ManifestEntry {
  key: string;
  type: string;
  file: string;
  sha256?: string;
  bytes?: number;
  source?: string;
  license?: string;
}

/**
 * URLs de las WebP precargadas, resueltas por Vite (dev y build).
 * Las claves del glob son rutas relativas a este módulo.
 */
const imageFiles = import.meta.glob<string>(
  "../assets/entity-images/**/*.webp",
  { eager: true, query: "?url", import: "default" }
);

function urlForFile(file: string): string | null {
  const suffix = `/${file}`;
  for (const [path, url] of Object.entries(imageFiles)) {
    if (path.endsWith(suffix)) return url;
  }
  return null;
}

/** Normaliza para comparar sin acentos, mayúsculas ni espacios repetidos. */
function normalizeKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const exactIndex = new Map<string, string>();
const normalizedIndex = new Map<string, string>();
const compactIndex = new Map<string, string>();

for (const entry of (manifest as { images: ManifestEntry[] }).images) {
  const url = urlForFile(entry.file);
  if (!url) continue;
  const id = `${entry.type}:${entry.key}`;
  exactIndex.set(id, url);
  normalizedIndex.set(`${entry.type}:${normalizeKey(entry.key)}`, url);
  compactIndex.set(
    `${entry.type}:${normalizeKey(entry.key).replace(/ /g, "")}`,
    url
  );
}

/**
 * Imagen precargada de una entidad (sello, artista o género), o `null` si el
 * lote actual no la incluye. La búsqueda es exacta primero y luego tolerante
 * a acentos, mayúsculas y espacios (`Sonoradio` ≡ `Sono Radio`).
 */
export function getPreloadedEntityImage(
  type: EntityImageType,
  name: string
): string | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  return (
    exactIndex.get(`${type}:${trimmed}`) ??
    normalizedIndex.get(`${type}:${normalizeKey(trimmed)}`) ??
    compactIndex.get(`${type}:${normalizeKey(trimmed).replace(/ /g, "")}`) ??
    null
  );
}
