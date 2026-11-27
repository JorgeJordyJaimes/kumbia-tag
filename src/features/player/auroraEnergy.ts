export interface AuroraEnergy {
  /** Energía de graves, 0..1. */
  bass: number;
  /** Energía de medios, 0..1. */
  mid: number;
  /** Energía de agudos, 0..1. */
  high: number;
}

function averageRange(data: Uint8Array, start: number, end: number): number {
  const from = Math.max(0, start);
  const to = Math.min(data.length, end);
  if (to <= from) return 0;
  let sum = 0;
  for (let i = from; i < to; i++) {
    sum += data[i];
  }
  return sum / ((to - from) * 255);
}

/**
 * Traduce el espectro FFT (0..255 por bin) en tres energías normalizadas.
 * Las bandas son aproximadas: los primeros bins son graves, los siguientes
 * medios y el resto agudos. Es pura y no depende del reloj.
 */
export function computeAuroraEnergy(
  data: Uint8Array | null | undefined
): AuroraEnergy {
  if (!data || data.length === 0) {
    return { bass: 0, mid: 0, high: 0 };
  }
  return {
    bass: averageRange(data, 0, 10),
    mid: averageRange(data, 10, 48),
    high: averageRange(data, 48, 128),
  };
}

/** Escala del fondo: 1.0 en silencio, hasta 1.07 con graves fuertes. */
export function getAuroraPulse(energy: AuroraEnergy): number {
  return 1 + energy.bass * 0.07;
}

/** Opacidad del fondo: 0.86 en reposo, hasta 1.0 con música intensa. */
export function getAuroraGlow(energy: AuroraEnergy): number {
  return Math.min(1, 0.86 + energy.bass * 0.18 + energy.mid * 0.1);
}
