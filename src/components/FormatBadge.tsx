import React from "react";

export interface FormatColorDef {
  bg: string;
  text: string;
  border: string;
  glow: string;
  isCustomColor: boolean;
}

/**
 * Paleta de colores canónica para los 4 formatos de audio físicos reconocidos:
 * - FLAC: #428769 (Verde Esmeralda Salvia)
 * - MP3:  #bf4f4f (Rojo Coral Ladrillo)
 * - WAV:  #828e5d (Verde Oliva Técnico)
 * - WMA:  #9f5f97 (Púrpura Malva / Violeta)
 * 
 * Cualquier otro formato (AAC, M4A, OGG, OPUS, AIFF, etc.) queda en blanco
 * (estilo neutro aluminio/platino translúcido: bg-white/[0.04] text-white).
 */
export function getFormatColor(format?: string | null): FormatColorDef {
  const fmt = (format || "").trim().toUpperCase();
  switch (fmt) {
    case "FLAC":
      return {
        bg: "#428769",
        text: "#ffffff",
        border: "#55a784",
        glow: "rgba(66,135,105,0.45)",
        isCustomColor: true,
      };
    case "MP3":
      return {
        bg: "#bf4f4f",
        text: "#ffffff",
        border: "#db6262",
        glow: "rgba(191,79,79,0.45)",
        isCustomColor: true,
      };
    case "WAV":
    case "WAVE":
      return {
        bg: "#828e5d",
        text: "#ffffff",
        border: "#9fb073",
        glow: "rgba(130,142,93,0.45)",
        isCustomColor: true,
      };
    case "WMA":
      return {
        bg: "#9f5f97",
        text: "#ffffff",
        border: "#bf74b5",
        glow: "rgba(159,95,151,0.45)",
        isCustomColor: true,
      };
    default:
      // Formatos no incluidos en la imagen canónica: quedan en blanco
      return {
        bg: "rgba(255, 255, 255, 0.04)",
        text: "#ffffff",
        border: "rgba(255, 255, 255, 0.12)",
        glow: "rgba(255, 255, 255, 0.15)",
        isCustomColor: false,
      };
  }
}

export const FormatBadge: React.FC<{
  format?: string | null;
  bitrateKbps?: number | null;
  bitsOrKbps?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}> = ({ format, bitrateKbps, bitsOrKbps, size = "xs", className = "" }) => {
  if (!format) return null;
  const fmt = format.trim().toUpperCase();
  const colorDef = getFormatColor(fmt);

  const sizeClasses = {
    xs: "px-1.5 py-0.5 text-[10px]",
    sm: "px-2 py-0.5 text-[10.5px]",
    md: "px-2.5 py-1 text-xs",
    lg: "px-3 py-1.5 text-sm",
  }[size];

  // 1. Formatos con color canónico propio (FLAC, MP3, WAV, WMA)
  if (colorDef.isCustomColor) {
    return (
      <span
        style={{
          backgroundColor: colorDef.bg,
          color: colorDef.text,
          borderColor: colorDef.border,
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), 0 1px 4px ${colorDef.glow}`,
        }}
        className={`inline-flex items-center justify-center font-mono font-bold uppercase select-none flex-shrink-0 tracking-wider rounded-md border ${sizeClasses} ${className}`}
        title={`Formato de audio: ${fmt}`}
      >
        <span>{fmt}</span>
        {bitsOrKbps && (
          <span className="text-white/85 font-normal ml-0.5">{bitsOrKbps}</span>
        )}
      </span>
    );
  }

  // 2. Formatos que no salen en la imagen: quedan en blanco
  return (
    <span
      className={`inline-flex items-center justify-center font-mono font-bold uppercase select-none flex-shrink-0 tracking-wider rounded-md bg-white/[0.04] text-white border border-white/[0.12] shadow-sm ${sizeClasses} ${className}`}
      title={`Formato de audio: ${fmt}`}
    >
      <span>{fmt}</span>
      {bitsOrKbps ? (
        <span className="text-slate-400 font-normal ml-0.5">{bitsOrKbps}</span>
      ) : bitrateKbps ? (
        <span className="text-slate-400 font-normal ml-0.5">{Math.round(bitrateKbps)}k</span>
      ) : null}
    </span>
  );
};
