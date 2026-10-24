import React from "react";

export type AcousticTier = "lossless" | "lossy" | "critical";

export interface FormatColorDef {
  tier: AcousticTier;
  bg: string;
  text: string;
  border: string;
  glow: string;
  className: string;
}

/**
 * Determina el rango de fidelidad acústica según el estándar KumbiaTag MATA-001:
 * 1. Rango Master / Lossless (FLAC, WAV, AIFF, ALAC): Oro Puro / Ámbar
 * 2. Rango Estándar / Lossy (MP3 >= 128k, M4A, AAC, OGG, OPUS, WMA): Aluminio Neutro / Platino
 * 3. Rango Crítico / Baja Calidad (Cualquier archivo con bitrate < 128 kbps): Rojo Estudio
 */
export function getFormatAcousticTier(
  format?: string | null,
  bitrateKbps?: number | null
): AcousticTier {
  if (bitrateKbps !== undefined && bitrateKbps !== null && bitrateKbps > 0 && bitrateKbps < 128) {
    return "critical";
  }
  const fmt = (format || "").trim().toUpperCase();
  if (["FLAC", "WAV", "WAVE", "AIFF", "AIF", "ALAC"].includes(fmt)) {
    return "lossless";
  }
  return "lossy";
}

/**
 * Retorna las clases Tailwind y tokens cromáticos sincronizados:
 * - Lossless / Master: bg-amber-400/10 text-amber-300 border border-amber-400/30
 * - Lossy / Estándar:  bg-white/[0.04] text-slate-300 border border-white/[0.10]
 * - Crítico / Baja:    bg-red-500/15 text-red-400 border border-red-500/40
 */
export function getFormatColor(
  format?: string | null,
  bitrateKbps?: number | null
): FormatColorDef {
  const tier = getFormatAcousticTier(format, bitrateKbps);
  switch (tier) {
    case "critical":
      return {
        tier: "critical",
        bg: "rgba(239, 68, 68, 0.15)",
        text: "#F87171",
        border: "rgba(239, 68, 68, 0.40)",
        glow: "rgba(248, 113, 113, 0.35)",
        className: "bg-red-500/15 text-red-400 border border-red-500/40",
      };
    case "lossless":
      return {
        tier: "lossless",
        bg: "rgba(251, 191, 36, 0.10)",
        text: "#FCD34D",
        border: "rgba(251, 191, 36, 0.30)",
        glow: "rgba(251, 191, 36, 0.35)",
        className: "bg-amber-400/10 text-amber-300 border border-amber-400/30",
      };
    case "lossy":
    default:
      return {
        tier: "lossy",
        bg: "rgba(255, 255, 255, 0.04)",
        text: "#CBD5E1",
        border: "rgba(255, 255, 255, 0.10)",
        glow: "rgba(255, 255, 255, 0.15)",
        className: "bg-white/[0.04] text-slate-300 border border-white/[0.10]",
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
  const tierInfo = getFormatColor(fmt, bitrateKbps);

  const sizeClasses = {
    xs: "px-1.5 py-0.5 text-[10px]",
    sm: "px-2 py-0.5 text-[10.5px]",
    md: "px-2.5 py-1 text-xs",
    lg: "px-3 py-1.5 text-sm",
  }[size];

  // 1. Rango Crítico / Baja Fidelidad (< 128 kbps)
  if (tierInfo.tier === "critical") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded font-mono font-bold tracking-tight tabular-nums select-none flex-shrink-0 ${tierInfo.className} ${sizeClasses} ${className}`}
        title={`Bitrate crítico detectado: ${bitrateKbps ? `${Math.round(bitrateKbps)} kbps` : fmt}`}
      >
        <span>⚠ {fmt}</span>
        {bitsOrKbps ? (
          <span>{bitsOrKbps}</span>
        ) : bitrateKbps ? (
          <span>{Math.round(bitrateKbps)}k</span>
        ) : null}
      </span>
    );
  }

  // 2. Rango Master / Lossless (FLAC, WAV, AIFF)
  if (tierInfo.tier === "lossless") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded font-mono font-bold tracking-tight tabular-nums select-none flex-shrink-0 ${tierInfo.className} ${sizeClasses} ${className}`}
        title={`Fidelidad Master / Lossless: ${fmt}`}
      >
        <span>{fmt}</span>
        {bitsOrKbps && (
          <span className="text-amber-400/70 font-normal">{bitsOrKbps}</span>
        )}
      </span>
    );
  }

  // 3. Rango Estándar Lossy (MP3 320k, M4A, OGG, OPUS, WMA)
  return (
    <span
      className={`inline-flex items-center gap-1 rounded font-mono font-bold tracking-tight tabular-nums select-none flex-shrink-0 ${tierInfo.className} ${sizeClasses} ${className}`}
      title={`Fidelidad Estándar: ${fmt}`}
    >
      <span>{fmt}</span>
      {bitsOrKbps ? (
        <span className="text-slate-400 font-normal">{bitsOrKbps}</span>
      ) : bitrateKbps ? (
        <span className="text-slate-400 font-normal">{Math.round(bitrateKbps)}k</span>
      ) : null}
    </span>
  );
};
