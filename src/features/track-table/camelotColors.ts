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
const CAMELOT_PALETTE_DARK: Record<number, CamelotColorInfo> = {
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
  // 11 (11A: Fa# menor / F#m | 11B: La mayor / A) -> Cian / Azul Hielo (como 11A/11B en Virtual DJ)
  11: {
    text: "#38BDF8",
    bg: "rgba(56, 189, 248, 0.16)",
    border: "rgba(56, 189, 248, 0.45)",
    glow: "rgba(56, 189, 248, 0.3)",
  },
  // 12 (12A: Do# menor / C#m | 12B: Mi mayor / E) -> Turquesa Intenso (como 12A en Virtual DJ)
  12: {
    text: "#2DD4BF",
    bg: "rgba(45, 212, 191, 0.16)",
    border: "rgba(45, 212, 191, 0.45)",
    glow: "rgba(45, 212, 191, 0.3)",
  },
};

const CAMELOT_PALETTE_LIGHT: Record<number, CamelotColorInfo> = {
  1: { text: "#0f766e", bg: "rgba(20, 184, 166, 0.18)", border: "#0d9488", glow: "rgba(20, 184, 166, 0.15)" },
  2: { text: "#15803d", bg: "rgba(74, 222, 128, 0.22)", border: "#16a34a", glow: "rgba(74, 222, 128, 0.15)" },
  3: { text: "#4d7c0f", bg: "rgba(163, 230, 53, 0.22)", border: "#65a30d", glow: "rgba(163, 230, 53, 0.15)" },
  4: { text: "#a16207", bg: "rgba(250, 204, 21, 0.25)", border: "#ca8a04", glow: "rgba(250, 204, 21, 0.15)" },
  5: { text: "#c2410c", bg: "rgba(251, 146, 60, 0.22)", border: "#ea580c", glow: "rgba(251, 146, 60, 0.15)" },
  6: { text: "#b91c1c", bg: "rgba(248, 113, 113, 0.22)", border: "#dc2626", glow: "rgba(248, 113, 113, 0.15)" },
  7: { text: "#b91c1c", bg: "rgba(239, 68, 68, 0.22)", border: "#ef4444", glow: "rgba(239, 68, 68, 0.15)" },
  8: { text: "#a21caf", bg: "rgba(232, 121, 249, 0.22)", border: "#c026d3", glow: "rgba(232, 121, 249, 0.15)" },
  9: { text: "#6d28d9", bg: "rgba(167, 139, 250, 0.22)", border: "#7c3aed", glow: "rgba(167, 139, 250, 0.15)" },
  10: { text: "#1d4ed8", bg: "rgba(96, 165, 250, 0.22)", border: "#2563eb", glow: "rgba(96, 165, 250, 0.15)" },
  11: { text: "#0369a1", bg: "rgba(56, 189, 248, 0.22)", border: "#0284c7", glow: "rgba(56, 189, 248, 0.15)" },
  12: { text: "#0f766e", bg: "rgba(45, 212, 191, 0.22)", border: "#0d9488", glow: "rgba(45, 212, 191, 0.15)" },
};

/**
 * Obtiene la configuración de color para una clave armónica dada.
 * Soporta formatos:
 * - "8A", "08A", "8B", "08B"
 * - Claves numéricas: "8"
 * - Nombres musicales estándar (C, Am, F#m, etc.) mapeados a Camelot
 */
export function getCamelotColor(key?: string | null): CamelotColorInfo | null {
  if (!key) return null;
  const raw = key.trim().toUpperCase();
  if (!raw) return null;

  const isLight = typeof document !== "undefined" && document.documentElement.classList.contains("light");
  const palette = isLight ? CAMELOT_PALETTE_LIGHT : CAMELOT_PALETTE_DARK;

  // 1. Extraer número de formato Camelot (ej. "08A" -> 8, "4B" -> 4, "12A" -> 12)
  const camelotMatch = raw.match(/^0?([1-9]|1[0-2])[AB]?$/);
  if (camelotMatch) {
    const num = parseInt(camelotMatch[1], 10);
    return palette[num] || null;
  }

  // 2. Mapeo para nombres de tonalidades musicales tradicionales a Camelot
  const KEY_TO_CAMELOT_NUM: Record<string, number> = {
    // 1A / 1B
    "ABM": 1, "G#M": 1, "B": 1, "B MAJ": 1, "B MAJOR": 1,
    // 2A / 2B
    "EBM": 2, "D#M": 2, "F#": 2, "GB": 2, "F# MAJ": 2,
    // 3A / 3B
    "BBM": 3, "A#M": 3, "DB": 3, "C#": 3, "DB MAJ": 3,
    // 4A / 4B
    "FM": 4, "AB": 4, "G#": 4, "AB MAJ": 4,
    // 5A / 5B
    "CM": 5, "EB": 5, "D#": 5, "EB MAJ": 5,
    // 6A / 6B
    "GM": 6, "BB": 6, "A#": 6, "BB MAJ": 6,
    // 7A / 7B
    "DM": 7, "F": 7, "F MAJ": 7,
    // 8A / 8B
    "AM": 8, "C": 8, "C MAJ": 8, "C MAJOR": 8,
    // 9A / 9B
    "EM": 9, "G": 9, "G MAJ": 9, "G MAJOR": 9,
    // 10A / 10B
    "BM": 10, "D": 10, "D MAJ": 10, "D MAJOR": 10,
    // 11A / 11B
    "F#M": 11, "GBM": 11, "A": 11, "A MAJ": 11, "A MAJOR": 11,
    // 12A / 12B
    "C#M": 12, "DBM": 12, "E": 12, "E MAJ": 12, "E MAJOR": 12,
  };

  const normalizedKey = raw.replace(/\s*(MINOR|MIN)\b/, "M").replace(/\s+/g, " ");
  const mappedNum = KEY_TO_CAMELOT_NUM[normalizedKey] || KEY_TO_CAMELOT_NUM[raw];
  if (mappedNum) {
    return palette[mappedNum] || null;
  }

  return null;
}
