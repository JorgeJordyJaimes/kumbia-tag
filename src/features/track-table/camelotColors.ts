export interface CamelotColorInfo {
  text: string;
  bg: string;
  border: string;
  glow: string;
}

/**
 * Paleta oficial de la rueda armónica Camelot utilizada por Virtual DJ y Mixed In Key.
 * Cada número (1 al 12) representa una posición en el círculo de quintas cromático.
 */
const CAMELOT_PALETTE: Record<number, { text: string; bg: string; border: string; glow: string }> = {
  // 1 (1A: Sol# menor / Abm | 1B: Si mayor / B) -> Aqua / Menta
  1: {
    text: "#14B8A6",
    bg: "rgba(20, 184, 166, 0.16)",
    border: "rgba(20, 184, 166, 0.45)",
    glow: "rgba(20, 184, 166, 0.3)",
  },
  // 2 (2A: Re# menor / Ebm | 2B: Fa# mayor / F#) -> Verde Esmeralda (como 02B en Virtual DJ)
  2: {
    text: "#4ADE80",
    bg: "rgba(74, 222, 128, 0.16)",
    border: "rgba(74, 222, 128, 0.45)",
    glow: "rgba(74, 222, 128, 0.3)",
  },
  // 3 (3A: Si# menor / Bbm | 3B: Re mayor / Db) -> Lima / Verde Claro
  3: {
    text: "#A3E635",
    bg: "rgba(163, 230, 53, 0.16)",
    border: "rgba(163, 230, 53, 0.45)",
    glow: "rgba(163, 230, 53, 0.3)",
  },
  // 4 (4A: Fa menor / Fm | 4B: La mayor / Ab) -> Amarillo / Oro (04A mostaza, 04B amarillo brillante)
  4: {
    text: "#FACC15",
    bg: "rgba(250, 204, 21, 0.18)",
    border: "rgba(250, 204, 21, 0.48)",
    glow: "rgba(250, 204, 21, 0.35)",
  },
  // 5 (5A: Do menor / Cm | 5B: Mi mayor / Eb) -> Naranja
  5: {
    text: "#FB923C",
    bg: "rgba(251, 146, 60, 0.16)",
    border: "rgba(251, 146, 60, 0.45)",
    glow: "rgba(251, 146, 60, 0.3)",
  },
  // 6 (6A: Sol menor / Gm | 6B: Si mayor / Bb) -> Rojo-Naranja / Coral
  6: {
    text: "#F87171",
    bg: "rgba(248, 113, 113, 0.16)",
    border: "rgba(248, 113, 113, 0.45)",
    glow: "rgba(248, 113, 113, 0.3)",
  },
  // 7 (7A: Re menor / Dm | 7B: Fa mayor / F) -> Rojo Brillante
  7: {
    text: "#EF4444",
    bg: "rgba(239, 68, 68, 0.16)",
    border: "rgba(239, 68, 68, 0.45)",
    glow: "rgba(239, 68, 68, 0.3)",
  },
  // 8 (8A: La menor / Am | 8B: Do mayor / C) -> Rosa / Magenta (como 08A en Virtual DJ)
  8: {
    text: "#E879F9",
    bg: "rgba(232, 121, 249, 0.16)",
    border: "rgba(232, 121, 249, 0.45)",
    glow: "rgba(232, 121, 249, 0.3)",
  },
  // 9 (9A: Mi menor / Em | 9B: Sol mayor / G) -> Lavanda / Violeta (como 09A en Virtual DJ)
  9: {
    text: "#A78BFA",
    bg: "rgba(167, 139, 250, 0.16)",
    border: "rgba(167, 139, 250, 0.45)",
    glow: "rgba(167, 139, 250, 0.3)",
  },
  // 10 (10A: Si menor / Bm | 10B: Re mayor / D) -> Azul Real / Periwinkle (como 10A/10B en Virtual DJ)
  10: {
    text: "#60A5FA",
    bg: "rgba(96, 165, 250, 0.16)",
    border: "rgba(96, 165, 250, 0.45)",
    glow: "rgba(96, 165, 250, 0.3)",
  },
  // 11 (11A: Fa# menor / F#m | 11B: La mayor / A) -> Cian / Celeste (como 11A/11B en Virtual DJ)
  11: {
    text: "#38BDF8",
    bg: "rgba(56, 189, 248, 0.16)",
    border: "rgba(56, 189, 248, 0.45)",
    glow: "rgba(56, 189, 248, 0.3)",
  },
  // 12 (12A: Do# menor / Dbm | 12B: Mi mayor / E) -> Turquesa / Aqua (como 12A en Virtual DJ)
  12: {
    text: "#2DD4BF",
    bg: "rgba(45, 212, 191, 0.16)",
    border: "rgba(45, 212, 191, 0.45)",
    glow: "rgba(45, 212, 191, 0.3)",
  },
};

/**
 * Obtiene los estilos CSS de color Camelot estilo Virtual DJ a partir de un valor de tonalidad.
 * Soporta formatos como "8A", "08A", "11B", "4A", etc.
 */
export function getCamelotColor(keyStr?: string | null): CamelotColorInfo | null {
  if (!keyStr) return null;
  const match = keyStr.trim().match(/^(\d{1,2})\s*([abAB]?)$/);
  if (!match) return null;

  const num = parseInt(match[1], 10);
  if (num >= 1 && num <= 12) {
    const base = CAMELOT_PALETTE[num];
    if (!base) return null;

    // Si es 4A (menor), hacer un matiz ligeramente mostaza/oro más oscuro como en Virtual DJ
    if (num === 4 && match[2].toUpperCase() === "A") {
      return {
        text: "#EAB308",
        bg: "rgba(234, 179, 8, 0.18)",
        border: "rgba(234, 179, 8, 0.45)",
        glow: "rgba(234, 179, 8, 0.3)",
      };
    }

    return base;
  }
  return null;
}
