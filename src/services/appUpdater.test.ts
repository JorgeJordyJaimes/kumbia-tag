import { describe, expect, it } from "vitest";
import { formatearNotasActualizacion, isNewerVersion } from "./appUpdater";

describe("isNewerVersion", () => {
  it("detecta un parche nuevo", () => {
    expect(isNewerVersion("0.9.1", "0.9.0")).toBe(true);
  });

  it("compara numéricamente cada componente", () => {
    expect(isNewerVersion("0.10.0", "0.9.9")).toBe(true);
    expect(isNewerVersion("1.0.0", "0.9.9")).toBe(true);
  });

  it("tolera el prefijo v y espacios", () => {
    expect(isNewerVersion(" v0.9.1 ", "0.9.0")).toBe(true);
  });

  it("devuelve false si es igual o más antigua", () => {
    expect(isNewerVersion("0.9.0", "0.9.0")).toBe(false);
    expect(isNewerVersion("0.8.9", "0.9.0")).toBe(false);
  });

  it("devuelve false ante versiones inválidas", () => {
    expect(isNewerVersion("abc", "0.9.0")).toBe(false);
    expect(isNewerVersion("0.9.1", "0.9")).toBe(false);
  });
});

describe("formatearNotasActualizacion", () => {
  const notes = `## KumbiaTag v0.11.0

### 🆕 Nuevas mejoras

- **Inspector de metadatos reorganizado:** la pestaña **General** usa un campo por fila.
- **Atajo:** pulsa \`Ctrl+S\` y revisa [la guía](https://ejemplo.test/guia).

### 🐛 Correcciones

- **Búsqueda estable:** conserva la carpeta y la selección.

---

### 🛠️ Cambios internos y compatibilidad

- **Exportación intacta:** CSV de 31 columnas.
`;

  it("convierte las notas markdown en texto plano legible", () => {
    const plain = formatearNotasActualizacion(notes);

    expect(plain).not.toContain("#");
    expect(plain).not.toContain("**");
    expect(plain).not.toContain("`");
    expect(plain).not.toContain("🆕");
    expect(plain).not.toContain("KumbiaTag v0.11.0");
    expect(plain).toContain("NUEVAS MEJORAS\n\n• Inspector de metadatos reorganizado: la pestaña General usa un campo por fila.");
    expect(plain).toContain("• Atajo: pulsa Ctrl+S y revisa la guía (https://ejemplo.test/guia).");
    expect(plain).toContain("CORRECCIONES\n\n• Búsqueda estable: conserva la carpeta y la selección.");
    expect(plain).toContain("CAMBIOS INTERNOS Y COMPATIBILIDAD");
    expect(plain).not.toContain("---");
  });

  it("maneja listas numeradas, blockquotes, tareas y enlaces sin texto", () => {
    const plain = formatearNotasActualizacion(
      "> Nota importante\n\n- [x] Tarea lista\n1. Primer paso\n![Logo](img.png)"
    );

    expect(plain).toContain("Nota importante");
    expect(plain).toContain("• Tarea lista");
    expect(plain).toContain("1. Primer paso");
    expect(plain).toContain("Logo");
    expect(plain).not.toContain("[x]");
  });

  it("devuelve cadena vacía para notas ausentes o vacías", () => {
    expect(formatearNotasActualizacion(null)).toBe("");
    expect(formatearNotasActualizacion(undefined)).toBe("");
    expect(formatearNotasActualizacion("   \n\n")).toBe("");
  });

  it("conserva texto plano sin marcas markdown sin romperlo", () => {
    expect(
      formatearNotasActualizacion(
        "Incluye mejoras de rendimiento y correcciones menores."
      )
    ).toBe("Incluye mejoras de rendimiento y correcciones menores.");
  });
});
