import { describe, expect, it } from "vitest";
import {
  clearLastLibraryPath,
  LAST_LIBRARY_STORAGE_KEY,
  normalizeLibraryPath,
  readLastLibraryPath,
  writeLastLibraryPath,
  type KeyValueStorage,
} from "./lastLibrary";

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
  values: Record<string, string>;
} {
  const values = { ...initial };
  return {
    values,
    getItem: (key) => (key in values ? values[key] : null),
    setItem: (key, value) => {
      values[key] = value;
    },
    removeItem: (key) => {
      delete values[key];
    },
  };
}

describe("normalizeLibraryPath", () => {
  it("recorta espacios y conserva la ruta", () => {
    expect(normalizeLibraryPath("  D:\\Musica\\Cumbia Peruana  ")).toBe(
      "D:\\Musica\\Cumbia Peruana"
    );
  });

  it("descarta vacíos, nulos y no cadenas", () => {
    expect(normalizeLibraryPath("")).toBeNull();
    expect(normalizeLibraryPath("   ")).toBeNull();
    expect(normalizeLibraryPath(null)).toBeNull();
    expect(normalizeLibraryPath(undefined)).toBeNull();
    expect(normalizeLibraryPath(42 as unknown as string)).toBeNull();
  });
});

describe("persistencia de la última biblioteca", () => {
  it("guarda y recupera la ruta", () => {
    const storage = memoryStorage();
    writeLastLibraryPath(storage, "D:\\Musica\\Cumbia Peruana");
    expect(storage.values[LAST_LIBRARY_STORAGE_KEY]).toBe("D:\\Musica\\Cumbia Peruana");
    expect(readLastLibraryPath(storage)).toBe("D:\\Musica\\Cumbia Peruana");
  });

  it("devuelve null cuando no hay ruta guardada", () => {
    expect(readLastLibraryPath(memoryStorage())).toBeNull();
  });

  it("no guarda rutas vacías", () => {
    const storage = memoryStorage();
    writeLastLibraryPath(storage, "   ");
    expect(storage.values[LAST_LIBRARY_STORAGE_KEY]).toBeUndefined();
  });

  it("normaliza al leer aunque el valor guardado tenga espacios", () => {
    const storage = memoryStorage({ [LAST_LIBRARY_STORAGE_KEY]: "  E:\\Musica  " });
    expect(readLastLibraryPath(storage)).toBe("E:\\Musica");
  });

  it("olvida la ruta guardada", () => {
    const storage = memoryStorage({ [LAST_LIBRARY_STORAGE_KEY]: "D:\\Musica" });
    clearLastLibraryPath(storage);
    expect(readLastLibraryPath(storage)).toBeNull();
  });

  it("sobrevive a un almacenamiento que lanza errores", () => {
    const broken: KeyValueStorage = {
      getItem: () => {
        throw new Error("sin almacenamiento");
      },
      setItem: () => {
        throw new Error("sin almacenamiento");
      },
      removeItem: () => {
        throw new Error("sin almacenamiento");
      },
    };
    expect(readLastLibraryPath(broken)).toBeNull();
    expect(() => writeLastLibraryPath(broken, "D:\\Musica")).not.toThrow();
    expect(() => clearLastLibraryPath(broken)).not.toThrow();
  });
});
