import { Star } from "lucide-react";

interface FolderRatingSummaryProps {
  /** Promedio de estrellas (0.5–5) o `null` si ninguna pista tiene valoración. */
  average: number | null;
  /** Cantidad de pistas con valoración usadas en el promedio. */
  ratedCount: number;
}

/**
 * Indicador compacto del promedio de estrellas de una carpeta de grupo o álbum.
 * Usa una sola estrella ámbar seguida del valor numérico.
 */
export function FolderRatingSummary({ average, ratedCount }: FolderRatingSummaryProps) {
  if (average === null) {
    return (
      <span
        title="Ninguna pista de esta carpeta tiene clasificación"
        aria-label="Sin valoraciones"
        className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400"
      >
        <Star
          className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500"
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <span>Sin valoraciones</span>
      </span>
    );
  }

  const label = `Promedio: ${average.toFixed(1)} de 5 estrellas (${ratedCount} ${
    ratedCount === 1 ? "pista valorada" : "pistas valoradas"
  })`;

  return (
    <span
      title={label}
      aria-label={label}
      className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold"
    >
      <Star
        className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
        strokeWidth={1.8}
        aria-hidden="true"
      />
      <span className="tabular-nums text-amber-700 dark:text-amber-300">
        {average.toFixed(1)}
      </span>
    </span>
  );
}
