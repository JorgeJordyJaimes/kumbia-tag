export interface ByteLruEntry<T> {
  value: T;
  bytes: number;
}

/**
 * Caché LRU con presupuesto de memoria medido en bytes (no en número de
 * entradas). Al superar el presupuesto se descarta la entrada más antigua.
 *
 * El tamaño se declara al insertar porque el llamador conoce mejor el peso
 * real del valor (por ejemplo, la longitud de una cadena base64).
 */
export class ByteLruCache<T> {
  private readonly map = new Map<string, ByteLruEntry<T>>();
  private totalBytes = 0;

  constructor(private readonly maxBytes: number) {}

  get size(): number {
    return this.map.size;
  }

  get bytes(): number {
    return this.totalBytes;
  }

  get maxSizeBytes(): number {
    return this.maxBytes;
  }

  has(key: string): boolean {
    return this.map.has(key);
  }

  get(key: string): T | undefined {
    const entry = this.map.get(key);
    if (!entry) return undefined;
    // Mover al final: pasa a ser la entrada más reciente.
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, bytes: number): void {
    this.delete(key);
    const safeBytes = Number.isFinite(bytes) ? Math.max(0, bytes) : 0;
    this.map.set(key, { value, bytes: safeBytes });
    this.totalBytes += safeBytes;
    this.evict();
  }

  delete(key: string): boolean {
    const entry = this.map.get(key);
    if (!entry) return false;
    this.map.delete(key);
    this.totalBytes -= entry.bytes;
    if (this.totalBytes < 0) this.totalBytes = 0;
    return true;
  }

  clear(): void {
    this.map.clear();
    this.totalBytes = 0;
  }

  private evict(): void {
    // Se conserva al menos la entrada más reciente, aunque ella sola supere
    // el presupuesto: así una carátula enorme puede mostrarse una vez.
    while (this.totalBytes > this.maxBytes && this.map.size > 1) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey === undefined) break;
      this.delete(oldestKey);
    }
  }
}
