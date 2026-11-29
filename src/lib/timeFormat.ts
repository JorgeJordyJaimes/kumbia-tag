/**
 * Descompone segundos en minutos, segundos y centésimas redondeando el total
 * (no truncando) para que el valor mostrado sea el más cercano al guardado.
 */
export function splitCentiseconds(time: number): {
  minutes: number;
  seconds: number;
  hundredths: number;
} {
  const totalHundredths = Math.round(time * 100);
  return {
    minutes: Math.floor(totalHundredths / 6000),
    seconds: Math.floor(totalHundredths / 100) % 60,
    hundredths: totalHundredths % 100,
  };
}

/**
 * Formatea segundos no negativos como `MM:SS.cc`. El redondeo incluye acarreo,
 * así que `59.999` se presenta como `01:00.00` y no como `00:60.00`.
 */
export function formatTimeMmSsCc(time: number): string {
  const { minutes, seconds, hundredths } = splitCentiseconds(time);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(minutes)}:${pad(seconds)}.${pad(hundredths)}`;
}
