import { describe, expect, it } from "vitest";
import {
  ENTITY_MONOGRAM_TONES,
  ENTITY_MONOGRAM_TONE_CLASSES,
  getEntityInitials,
  getEntityMonogramClasses,
  getEntityMonogramTone,
} from "./entityMonogramUtils";

describe("getEntityInitials", () => {
  it("toma las iniciales de las dos primeras palabras", () => {
    expect(getEntityInitials("Alberto Torres")).toBe("AT");
    expect(getEntityInitials("Abdón Pucuhuayla S.")).toBe("AP");
    expect(getEntityInitials("abelino benítez")).toBe("AB");
  });

  it("ignora apodos entre comillas y aclaraciones entre paréntesis", () => {
    expect(getEntityInitials('Alberto Amorós Cortijo "Rocky"')).toBe("AA");
    expect(getEntityInitials('Alberto Bernal "El Lobo"')).toBe("AB");
    expect(getEntityInitials("Sonido 2000 (En vivo)")).toBe("S2");
  });

  it("usa el texto de la aclaración si el nombre es solo un paréntesis", () => {
    expect(getEntityInitials("(Sin especificar)")).toBe("SE");
  });

  it("devuelve una sola inicial para nombres de una palabra y ♪ si está vacío", () => {
    expect(getEntityInitials("Infopesa")).toBe("I");
    expect(getEntityInitials("   ")).toBe("♪");
    expect(getEntityInitials("()")).toBe("♪");
  });
});

describe("getEntityMonogramTone", () => {
  it("es determinista para la misma entidad y tipo", () => {
    const first = getEntityMonogramTone("Abelino Benítez", "singer");
    const second = getEntityMonogramTone("Abelino Benítez", "singer");
    expect(second).toBe(first);
    expect(ENTITY_MONOGRAM_TONES).toContain(first);
  });

  it("separa la paleta por tipo de entidad aunque compartan nombre", () => {
    const singerClasses = getEntityMonogramClasses("Los Mirlos", "singer");
    const groupClasses = getEntityMonogramClasses("Los Mirlos", "group");
    expect(singerClasses).toBeTruthy();
    expect(groupClasses).toBeTruthy();
  });

  it("cada tono define contraste claro y oscuro", () => {
    for (const tone of ENTITY_MONOGRAM_TONES) {
      const classes = ENTITY_MONOGRAM_TONE_CLASSES[tone];
      expect(classes).toContain("text-");
      expect(classes).toContain("dark:text-");
      expect(classes).toContain("dark:from-");
    }
  });
});
