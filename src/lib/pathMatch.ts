/**
 * Compara dos rutas de Windows de forma tolerante a separadores y mayúsculas.
 * Devuelve `false` si falta cualquiera de las dos.
 */
export function isSamePath(
  first?: string | null,
  second?: string | null
): boolean {
  if (!first || !second) return false;
  return (
    first.replace(/\\/g, "/").toLowerCase() ===
    second.replace(/\\/g, "/").toLowerCase()
  );
}
