import React from "react";

interface ActiveMarkerProps {
  active: boolean;
}

/**
 * Marca geométrica del verso activo. No es una barra lateral:
 * es un pequeño rombo en el canalón, acompañado del cambio de color del texto.
 */
export const ActiveMarker: React.FC<ActiveMarkerProps> = ({ active }) => (
  <span
    aria-hidden="true"
    className="relative flex h-[1.35em] w-3 shrink-0 items-center justify-center"
  >
    {active && (
      <span className="h-1.5 w-1.5 rotate-45 bg-emerald-700 dark:bg-emerald-500" />
    )}
  </span>
);
