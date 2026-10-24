import React from "react";

export interface FormatColorDef {
  bg: string;
  text: string;
  border: string;
  glow: string;
}

/**
 * Paleta de colores universales por formato de audio según especificación:
 * - FLAC: #428769 (Verde Esmeralda Salvia)
 * - MP3:  #bf4f4f (Rojo Coral Ladrillo)
 * - WAV:  #828e5d (Verde Oliva Técnico)
 * - WMA:  #9f5f97 (Púrpura Malva / Violeta)
 * Formatos adicionales armónicos:
 * - AAC / M4A: #3b82a6 (Azul Acero)
 * - OGG / OPUS: #d97736 (Ámbar / Naranja)
 * - AIFF: #7c6f96 (Índigo Pizarra)
 */
export function getFormatColor(format?: string | null): FormatColorDef {
  const fmt = (format || "").trim().toUpperCase();
  switch (fmt) {
    case "FLAC":
      return { bg: "#428769", text: "#ffffff", border: "#55a784", glow: "rgba(66,135,105,0.4)" };
    case "MP3":
      return { bg: "#bf4f4f", text: "#ffffff", border: "#db6262", glow: "rgba(191,79,79,0.4)" };
    case "WAV":
    case "WAVE":
      return { bg: "#828e5d", text: "#ffffff", border: "#9fb073", glow: "rgba(130,142,93,0.4)" };
    case "WMA":
      return { bg: "#9f5f97", text: "#ffffff", border: "#bf74b5", glow: "rgba(159,95,151,0.4)" };
    case "AAC":
    case "M4A":
      return { bg: "#3b82a6", text: "#ffffff", border: "#51a3cc", glow: "rgba(59,130,166,0.4)" };
    case "OGG":
    case "OPUS":
      return { bg: "#d97736", text: "#ffffff", border: "#f08d4b", glow: "rgba(217,119,54,0.4)" };
    case "AIFF":
    case "AIF":
      return { bg: "#7c6f96", text: "#ffffff", border: "#9789b3", glow: "rgba(124,111,150,0.4)" };
    default:
      return { bg: "#475569", text: "#ffffff", border: "#64748b", glow: "rgba(71,85,105,0.3)" };
  }
}

export const FormatBadge: React.FC<{
  format?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}> = ({ format, size = "xs", className = "" }) => {
  if (!format) return null;
  const fmt = format.trim().toUpperCase();
  const colors = getFormatColor(fmt);

  const sizeClasses = {
    xs: "px-1.5 py-0.5 text-[9px] font-bold rounded-md tracking-wider",
    sm: "px-2 py-0.5 text-[10px] font-bold rounded-md tracking-wider",
    md: "px-2.5 py-1 text-xs font-bold rounded-lg tracking-wider",
    lg: "px-3 py-1.5 text-sm font-black rounded-lg tracking-wider",
  }[size];

  return (
    <span
      style={{
        backgroundColor: colors.bg,
        color: colors.text,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22), 0 1px 3px rgba(0,0,0,0.5)",
      }}
      className={`inline-flex items-center justify-center font-mono uppercase select-none flex-shrink-0 transition-transform ${sizeClasses} ${className}`}
      title={`Formato de audio: ${fmt}`}
    >
      {fmt}
    </span>
  );
};
