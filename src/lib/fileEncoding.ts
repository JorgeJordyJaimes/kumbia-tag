/**
 * Utilidad para lectura de archivos de texto con detección y recuperación inteligente de codificación.
 * Previene la aparición del carácter de reemplazo Unicode '\uFFFD' () cuando se cargan archivos
 * en formato ANSI / Windows-1252 / ISO-8859-1 en Windows (letras de canciones, .txt, .lrc).
 */

export async function readTextFileWithEncodingFallback(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();

  // 1. Intentar decodificación UTF-8 estricta (fatal: true rechaza secuencias inválidas)
  try {
    const utf8Decoder = new TextDecoder("utf-8", { fatal: true });
    const text = utf8Decoder.decode(buffer);
    // Si no contiene caracteres de reemplazo corruptos, es UTF-8 limpio
    if (!text.includes("\uFFFD")) {
      return text;
    }
  } catch {
    // Si UTF-8 estricto falló por bytes no conformes, continuar al fallback
  }

  // 2. Intentar decodificación Windows-1252 (ANSI / Latin-1 estándar de Windows en español)
  try {
    const win1252Decoder = new TextDecoder("windows-1252");
    const text = win1252Decoder.decode(buffer);
    // Si Windows-1252 no contiene , devolvemos el texto decodificado correctamente
    if (!text.includes("\uFFFD")) {
      return text;
    }
  } catch {
    // Continuar si falla
  }

  // 3. Fallback tolerante final en UTF-8
  const fallbackDecoder = new TextDecoder("utf-8");
  return fallbackDecoder.decode(buffer);
}
