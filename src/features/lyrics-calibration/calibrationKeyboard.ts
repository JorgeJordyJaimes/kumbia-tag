/** Acción semántica que dispara una tecla en el estudio de calibración. */
export type CalibrationKeyAction =
  | "playPause"
  | "stampOverwrite"
  | "commitAndAdvance"
  | "save"
  | "undo"
  | "redo"
  | "nudgeBack50"
  | "nudgeForward50"
  | "nudgeBack200"
  | "nudgeForward200"
  | "toggleLoop"
  | "close";

/** Evento de teclado mínimo que necesita el mapa; compatible con `KeyboardEvent`. */
export interface CalibrationKeyEvent {
  key: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  target?: EventTarget | null;
}

/** `true` si el foco está en un campo donde el usuario escribe texto. */
export function isTextInputTarget(target: EventTarget | null): boolean {
  if (!target) return false;

  const element = target as { tagName?: unknown; isContentEditable?: unknown };
  const tagName = typeof element.tagName === "string" ? element.tagName.toUpperCase() : "";

  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") return true;
  return element.isContentEditable === true;
}

/** `true` si la tecla es Espacio. */
function isSpace(event: CalibrationKeyEvent): boolean {
  return event.key === " ";
}

/** `true` si la tecla es Enter. */
function isEnter(event: CalibrationKeyEvent): boolean {
  return event.key === "Enter";
}

/** `true` si la tecla es F2. */
function isF2(event: CalibrationKeyEvent): boolean {
  return event.key === "F2";
}

/** `true` si la tecla es Escape. */
function isEscape(event: CalibrationKeyEvent): boolean {
  return event.key === "Escape" || event.key === "Esc";
}

/** Lado del corchete, usando `code` cuando el layout cambia el carácter. */
function bracketSide(event: CalibrationKeyEvent): "left" | "right" | null {
  if (event.key === "[" || event.key === "{") return "left";
  if (event.key === "]" || event.key === "}") return "right";
  if (event.code === "BracketLeft") return "left";
  if (event.code === "BracketRight") return "right";
  return null;
}

/**
 * Los corchetes se aceptan solos o con AltGr. En Windows AltGr llega como
 * `ctrlKey && altKey`, y en los layouts español/latinoamericanos `[` y `]`
 * solo existen como combinaciones de AltGr.
 */
function isBracketChordAllowed(event: CalibrationKeyEvent): boolean {
  const altGr = Boolean(event.ctrlKey && event.altKey && !event.metaKey);
  const plain = !event.ctrlKey && !event.metaKey && !event.altKey;
  return plain || altGr;
}

/** Tecla L: alterna el bucle del transporte, sin distinguir mayúsculas. */
function isLoopKey(event: CalibrationKeyEvent): boolean {
  return event.key.toLowerCase() === "l";
}

/**
 * Traduce una tecla a la acción del estudio.
 *
 * Es una función pura: no llama a `preventDefault`, no reproduce audio ni
 * muta estado. El componente decide qué hacer con la acción resuelta.
 */
export function resolveCalibrationKey(event: CalibrationKeyEvent): CalibrationKeyAction | null {
  const mod = Boolean(event.ctrlKey || event.metaKey);
  const shift = Boolean(event.shiftKey);

  if (isTextInputTarget(event.target ?? null)) {
    // Guardar es global del estudio: también con el cursor en una fila, para
    // que Ctrl+S/Ctrl+Enter no lleguen al editor de metadatos de fondo.
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") return "save";
    if (event.ctrlKey && isEnter(event)) return "save";

    if (isF2(event) || (event.ctrlKey && isSpace(event))) return "stampOverwrite";
    // Solo Enter pelado confirma: Shift+Enter lo resuelve la fila (insertar) y
    // Meta/Alt+Enter quedan para la edición nativa.
    if (isEnter(event) && !mod && !shift) return "commitAndAdvance";
    if (isEscape(event)) return "close";
    // El resto queda para la edición nativa del campo (Espacio, Ctrl+Z, corchetes…).
    return null;
  }

  // Los ajustes se resuelven antes del filtro de Alt para no perder AltGr.
  if (isBracketChordAllowed(event)) {
    const bracket = bracketSide(event);
    if (bracket === "left") return shift ? "nudgeBack200" : "nudgeBack50";
    if (bracket === "right") return shift ? "nudgeForward200" : "nudgeForward50";
  }

  // Fuera de los corchetes, con Alt se dejan pasar los atajos del sistema.
  if (event.altKey) return null;

  if (isF2(event) || (event.ctrlKey && isSpace(event))) return "stampOverwrite";

  if (isEnter(event)) return mod ? "save" : "commitAndAdvance";
  if (isSpace(event)) return "playPause";

  if (mod && event.key.toLowerCase() === "s") return "save";
  if (mod && event.key.toLowerCase() === "z") return shift ? "redo" : "undo";
  if (mod && event.key.toLowerCase() === "y") return "redo";

  if (!mod && !shift && isLoopKey(event)) return "toggleLoop";

  if (isEscape(event)) return "close";

  return null;
}
