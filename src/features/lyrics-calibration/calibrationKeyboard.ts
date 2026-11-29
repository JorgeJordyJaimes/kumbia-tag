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

/** `true` si la tecla es Espacio, mirando también el `code` por si cambia el layout. */
function isSpace(event: CalibrationKeyEvent): boolean {
  return event.key === " " || event.key === "Spacebar" || event.code === "Space";
}

/** `true` si la tecla es Enter (incluye el teclado numérico). */
function isEnter(event: CalibrationKeyEvent): boolean {
  return event.key === "Enter" || event.code === "Enter" || event.code === "NumpadEnter";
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

/** Tecla L del ajuste fino, tolerante a mayúsculas y a layouts no latinos. */
function isLoopKey(event: CalibrationKeyEvent): boolean {
  return event.key.toLowerCase() === "l" || event.code === "KeyL";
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

  // Con Alt se dejan pasar los atajos del sistema y del navegador.
  if (event.altKey) return null;

  if (isTextInputTarget(event.target ?? null)) {
    if (isF2(event) || (mod && isSpace(event))) return "stampOverwrite";
    if (isEnter(event)) return "commitAndAdvance";
    if (isEscape(event)) return "close";
    // El resto queda para la edición nativa del campo (Espacio, Ctrl+Z, flechas…).
    return null;
  }

  if (isF2(event) || (mod && isSpace(event))) return "stampOverwrite";

  if (isEnter(event)) return mod ? "save" : "commitAndAdvance";
  if (isSpace(event)) return "playPause";

  if (mod && (event.key.toLowerCase() === "s" || event.code === "KeyS")) return "save";
  if (mod && (event.key.toLowerCase() === "z" || event.code === "KeyZ")) return shift ? "redo" : "undo";
  if (mod && (event.key.toLowerCase() === "y" || event.code === "KeyY")) return "redo";

  const bracket = bracketSide(event);
  if (bracket === "left") return shift ? "nudgeBack200" : "nudgeBack50";
  if (bracket === "right") return shift ? "nudgeForward200" : "nudgeForward50";

  if (!mod && !shift && isLoopKey(event)) return "toggleLoop";

  if (isEscape(event)) return "close";

  return null;
}
