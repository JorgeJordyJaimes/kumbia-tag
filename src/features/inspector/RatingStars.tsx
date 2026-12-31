import { Star } from "lucide-react";
import { formatRatingText, normalizeRating } from "../../lib/rating";

interface RatingStarsProps {
  /** Calificación actual en estrellas (0.5–5 en pasos de 0.5; 0 sin nota). */
  value: number;
  /** Se invoca con la media estrella o estrella completa elegida. */
  onSelect: (value: number) => void;
}

/**
 * Selector de clasificación con medias estrellas: cada estrella se divide en
 * dos mitades clicables (izquierda media estrella, derecha estrella completa).
 */
export function RatingStars({ value, onSelect }: RatingStarsProps) {
  const normalized = normalizeRating(value);

  return (
    <div
      role="group"
      aria-label="Clasificación de la pista"
      className="flex items-center"
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const halfValue = star - 0.5;
        const fill: "full" | "half" | "empty" =
          normalized >= star ? "full" : normalized >= halfValue ? "half" : "empty";
        return (
          <div
            key={star}
            className="relative flex h-6 w-5 items-center justify-center"
          >
            <span
              className="pointer-events-none relative block h-4 w-4"
              aria-hidden="true"
            >
              <Star
                className="absolute inset-0 h-4 w-4 fill-transparent text-slate-400 dark:text-slate-500"
                strokeWidth={1.8}
              />
              {fill !== "empty" && (
                <span
                  className={`absolute inset-y-0 left-0 overflow-hidden ${
                    fill === "half" ? "w-1/2" : "w-full"
                  }`}
                >
                  <Star
                    className="h-4 w-4 fill-amber-400 text-amber-400"
                    strokeWidth={1.8}
                  />
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={() => onSelect(halfValue)}
              aria-label={`Marcar ${formatRatingText(halfValue)}`}
              aria-pressed={normalized === halfValue}
              title={
                normalized === halfValue
                  ? `Quitar clasificación (${formatRatingText(halfValue)})`
                  : `Marcar ${formatRatingText(halfValue)}`
              }
              className="absolute inset-y-0 left-0 z-10 w-1/2 rounded-l-md transition hover:bg-amber-500/15 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80"
            />
            <button
              type="button"
              onClick={() => onSelect(star)}
              aria-label={`Marcar ${formatRatingText(star)}`}
              aria-pressed={normalized === star}
              title={
                normalized === star
                  ? `Quitar clasificación (${formatRatingText(star)})`
                  : `Marcar ${formatRatingText(star)}`
              }
              className="absolute inset-y-0 right-0 z-10 w-1/2 rounded-r-md transition hover:bg-amber-500/15 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80"
            />
          </div>
        );
      })}
    </div>
  );
}
