/**
 * Criterios de agrupación del Explorador. Los tres últimos permiten navegar
 * desde la barra de reproducción usando los valores técnicos de la pista.
 */
export type GroupByField =
  | "album_artist" // Cantantes
  | "artist" // Grupos / Bandas
  | "album"
  | "genre"
  | "year"
  | "publisher"
  | "bpm"
  | "key"
  | "energy";
