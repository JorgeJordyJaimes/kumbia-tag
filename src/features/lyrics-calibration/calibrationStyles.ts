/**
 * Acento visual del estudio de calibración. El lima se reserva para los
 * títulos de sección y la fila que se está sincronizando, de modo que el foco
 * de trabajo se localice de un vistazo sobre el fondo oscuro.
 */
export const SECTION_TITLE =
  "text-[10px] font-bold uppercase tracking-[0.18em] text-lime-700 dark:text-lime-300";

/** Texto/icono de acento lima, para controles que no son títulos de sección. */
export const LIME_TEXT = "text-lime-700 dark:text-lime-300";

/** Botón compacto de las cabeceras de sección. */
export const SECTION_ACTION =
  "inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-white";

/** Fila de timestamp que tiene el foco de sincronización. */
export const ACTIVE_TIMESTAMP_ROW =
  "border-lime-500/60 bg-lime-400/10 shadow-[inset_3px_0_0_0_#84cc16] dark:border-lime-400/70 dark:bg-lime-400/[0.10] dark:shadow-[inset_3px_0_0_0_#bef264]";

/** Pista actual dentro de la cola de calibración. */
export const ACTIVE_QUEUE_ITEM =
  "bg-lime-400/15 text-lime-800 dark:bg-lime-400/[0.12] dark:text-lime-200";
