import { Star } from "lucide-react";

interface FolderRatingSummaryProps {
  /** Promedio de estrellas (0.5–5) o `null` si ninguna pista tiene valoración. */
  average: number | null;
  /** Cantidad de pistas con valoración usadas en el promedio. */
  ratedCount: number;
}

/**
 * Indicador compacto del promedio de estrellas de una carpeta de grupo o álbum.
 * Usa 5 estrellas pequeñas con relleno proporcional y el valor numérico.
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
      <span className="inline-flex items-center" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => {
          const fillPercent =
            Math.round(Math.max(0, Math.min(1, average - (star - 1))) * 10000) / 100;
          return (
            <span key={star} className="relative block h-3 w-3">
              <Star
                className="absolute inset-0 h-3 w-3 fill-transparent text-slate-400 dark:text-slate-500"
                strokeWidth={1.8}
              />
              {fillPercent > 0 && (
                <span
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${fillPercent}%` }}
                >
                  <Star
                    className="h-3 w-3 fill-amber-400 text-amber-400"
                    strokeWidth={1.8}
                  />
                </span>
              )}
            </span>
          );
        })}
      </span>
      <span className="tabular-nums text-amber-700 dark:text-amber-300">
        {average.toFixed(1)}
      </span>
    </span>
  );
}
