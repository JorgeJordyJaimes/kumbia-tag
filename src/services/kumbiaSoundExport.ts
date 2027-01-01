import { AudioMetadata } from "../types";

export const KUMBIA_SOUND_HEADERS = [
  "FORMATO",
  "NUMERO_CATALOGO",
  "SELLO_DISCOGRAFICO",
  "ANO_PUBLICACION",
  "NOMBRE_ALBUM",
  "LADO_FISICO",
  "PISTA_NUMERO",
  "TITULO_CANCION",
  "GRUPO_INTERPRETE",
  "VOZ",
  "COMPOSITOR_REAL",
  "CREDITO_SOPORTE",
  "GENERO_MUSICAL",
  "DURACION_MMSS",
  "BPM",
  "TONO_CAMELOT",
  "ES_MOSAICO",
  "ES_DISCO_SPLIT",
  "ES_RECOPILATORIO",
  "ES_VARIOS_ARTISTAS",
  "ES_REEDICION",
  "ALBUM_ORIGINAL_CATALOGO",
  "SOLO_EN_45",
  "INCLUIDO_EN_LP",
  "EXTRAIDO_DE_LP",
  "LP_RELACIONADO",
  "ES_GRABACION_INEDITA",
  "SINGLE_ORIGEN_CATALOGO",
  "LETRA_TEMA",
  "NOTA_PARA_EL_AGENTE",
  "COMENTARIOS",
] as const;

export type KumbiaSoundHeader = typeof KUMBIA_SOUND_HEADERS[number];

export interface ExportOptions {
  delimiter: "," | ";";
  withBom: boolean;
  tracks: AudioMetadata[];
}

const MUSICAL_TO_CAMELOT: Record<string, string> = {
  // Minor (A)
  "ABM": "1A", "G#M": "1A",
  "EBM": "2A", "D#M": "2A",
  "BBM": "3A", "A#M": "3A",
  "FM": "4A",
  "CM": "5A",
  "GM": "6A",
  "DM": "7A",
  "AM": "8A",
  "EM": "9A",
  "BM": "10A",
  "F#M": "11A", "GBM": "11A",
  "C#M": "12A", "DBM": "12A",
  // Major (B)
  "B": "1B", "CB": "1B",
  "F#": "2B", "GB": "2B",
  "DB": "3B", "C#": "3B",
  "AB": "4B", "G#": "4B",
  "EB": "5B", "D#": "5B",
  "BB": "6B", "A#": "6B",
  "F": "7B",
  "C": "8B",
  "G": "9B",
  "D": "10B",
  "A": "11B",
  "E": "12B",
};

export function sanitizeCamelotKey(rawKey?: string | null): string {
  if (!rawKey) return "";
  const clean = rawKey.trim().toUpperCase();
  const camelotMatch = clean.match(/^(1[0-2]|[1-9])([AB])$/);
  if (camelotMatch) {
    return `${camelotMatch[1]}${camelotMatch[2]}`;
  }
  // If provided in musical notation (e.g. "Am", "C", "F#m")
  if (MUSICAL_TO_CAMELOT[clean]) {
    return MUSICAL_TO_CAMELOT[clean];
  }
  return clean;
}

export function formatDurationMMSS(secs?: number | null): string {
  if (!secs || isNaN(secs) || secs <= 0) return "00:00";
  const total = Math.round(secs);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function escapeCsvField(val: string | number | undefined | null, delimiter: string): string {
  if (val === undefined || val === null) return "";
  let str = String(val);

  // Sanitización de inyección de fórmulas CSV (CWE-1236)
  // Si el valor inicia con caracteres de fórmula (=, +, -, @, \t, \r), anteponer apóstrofe para forzar modo texto en hojas de cálculo
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  const needsEscaping =
    str.includes(delimiter) ||
    str.includes('"') ||
    str.includes("\n") ||
    str.includes("\r");

  if (!needsEscaping) {
    return str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Genera el contenido CSV compatible con el sistema de ingesta de Kumbia Sound.
 */
export function generateKumbiaSoundCsv(options: ExportOptions): string {
  const { delimiter, withBom, tracks } = options;

  // 1. Detección de títulos de Lado A y Lado B para autogeneración de singles en 45 RPM
  const trackSideA = tracks.find(
    (t) => (t.physical_side?.toUpperCase() === "A" || t.track_number === 1) && t.title
  );
  const trackSideB = tracks.find(
    (t) => (t.physical_side?.toUpperCase() === "B" || t.track_number === 2) && t.title && t !== trackSideA
  );

  const fallback45Album =
    trackSideA && trackSideB
      ? `${trackSideA.title} / ${trackSideB.title}`
      : trackSideA
      ? `${trackSideA.title} / Lado B`
      : "";

  // 2. Fila 1: Encabezados exactos
  const rows: string[] = [];
  rows.push(KUMBIA_SOUND_HEADERS.join(delimiter));

  // 3. Filas de datos
  for (const track of tracks) {
    const formatUpper = (track.release_format || "").trim().toUpperCase();

    // Regla FORMATO: '45', 'LP', 'EP', 'CASSETE', 'CD'
    const formato = track.release_format || "45";

    // Regla NOMBRE_ALBUM: Si formato es 45 y está en blanco, autogenerar "Lado A / Lado B"
    let albumName = track.album || "";
    if (formatUpper === "45" && !albumName.trim() && fallback45Album) {
      albumName = fallback45Album;
    }

    // Regla GRUPO_INTERPRETE: Agrupación musical (artist)
    const grupoInterprete = track.artist || "";

    // Regla LADO_FISICO: 'A' o 'B' para vinilos y casetes; vacío para CD
    let ladoFisico = (track.physical_side || "").trim().toUpperCase();
    if (formatUpper === "CD") {
      ladoFisico = "";
    } else if (ladoFisico !== "A" && ladoFisico !== "B") {
      ladoFisico = track.track_number === 2 ? "B" : "A";
    }

    // Regla PISTA_NUMERO
    let pistaNumero: string | number = "";
    if (track.track_number !== undefined && track.track_number !== null) {
      pistaNumero = track.track_number;
    } else if (formatUpper === "45") {
      pistaNumero = ladoFisico === "B" ? 2 : 1;
    }

    // Regla VOZ: el Cantante (album_artist) es la voz; si faltara, se conserva
    // el vocal_lead legado. El valor "Instrumental" se normaliza.
    const vozRaw =
      (track.album_artist && track.album_artist.trim()) ||
      (track.vocal_lead && track.vocal_lead.trim()) ||
      "";
    let voz = vozRaw;
    if (voz.toLowerCase() === "instrumental") {
      voz = "Instrumental";
    }

    // Regla DURACION_MMSS
    const duracionMMSS = formatDurationMMSS(track.duration_secs);

    // Regla BPM: número entero
    const bpm = track.bpm ? Math.round(track.bpm).toString() : "";

    // Regla TONO_CAMELOT
    const tonoCamelot = sanitizeCamelotKey(track.initial_key);

    // Regla Booleanos: 'SI' si activo, '' si inactivo (NUNCA 'NO' ni 'FALSE')
    const esMosaico = track.is_medley ? "SI" : "";
    const esDiscoSplit = track.is_split_release ? "SI" : "";
    const esRecopilatorio = track.is_compilation ? "SI" : "";
    const esVariosArtistas = track.is_various_artists ? "SI" : "";
    const esReedicion = track.is_reissue ? "SI" : "";
    const soloEn45 = track.is_45_only ? "SI" : "";
    const incluidoEnLp = track.is_included_in_lp ? "SI" : "";
    const extraidoDeLp = track.is_extracted_from_lp ? "SI" : "";
    const esGrabacionInedita = track.is_unreleased_recording ? "SI" : "";

    const rowData: Record<KumbiaSoundHeader, string | number> = {
      FORMATO: formato,
      NUMERO_CATALOGO: track.catalog_number || "",
      SELLO_DISCOGRAFICO: track.publisher || "",
      ANO_PUBLICACION: track.year ? String(track.year) : "",
      NOMBRE_ALBUM: albumName,
      LADO_FISICO: ladoFisico,
      PISTA_NUMERO: pistaNumero,
      TITULO_CANCION: track.title || "",
      GRUPO_INTERPRETE: grupoInterprete,
      VOZ: voz,
      COMPOSITOR_REAL: track.real_composer || track.composer || "",
      CREDITO_SOPORTE: track.support_credit || track.composer || "",
      GENERO_MUSICAL: track.genre || "",
      DURACION_MMSS: duracionMMSS,
      BPM: bpm,
      TONO_CAMELOT: tonoCamelot,
      ES_MOSAICO: esMosaico,
      ES_DISCO_SPLIT: esDiscoSplit,
      ES_RECOPILATORIO: esRecopilatorio,
      ES_VARIOS_ARTISTAS: esVariosArtistas,
      ES_REEDICION: esReedicion,
      ALBUM_ORIGINAL_CATALOGO: track.original_release_catalog || "",
      SOLO_EN_45: soloEn45,
      INCLUIDO_EN_LP: incluidoEnLp,
      EXTRAIDO_DE_LP: extraidoDeLp,
      LP_RELACIONADO: track.related_lp_catalog || "",
      ES_GRABACION_INEDITA: esGrabacionInedita,
      SINGLE_ORIGEN_CATALOGO: track.origin_45_catalog || "",
      LETRA_TEMA: track.lyrics || "",
      NOTA_PARA_EL_AGENTE: track.agent_notes || "",
      COMENTARIOS: track.comment || "",
    };

    const rowFormatted = KUMBIA_SOUND_HEADERS.map((h) => escapeCsvField(rowData[h], delimiter)).join(delimiter);
    rows.push(rowFormatted);
  }

  const csvBody = rows.join("\r\n");
  return withBom ? `\uFEFF${csvBody}` : csvBody;
}
