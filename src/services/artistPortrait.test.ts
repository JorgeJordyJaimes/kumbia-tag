import { describe, expect, it, vi } from "vitest";
import {
  getCachedArtistPortrait,
  invalidateArtistPortrait,
  legacyPortraitName,
  portraitStorageKey,
  subscribeArtistPortrait,
} from "./artistPortrait";

describe("artistPortrait", () => {
  it("devuelve null para artistas no cacheados", () => {
    invalidateArtistPortrait("Inexistente");
    expect(getCachedArtistPortrait("Inexistente")).toBeNull();
  });

  it("separa la clave de almacenamiento por tipo de entidad", () => {
    // Vocalista y grupo son entidades distintas: ni siquiera con el mismo
    // nombre pueden compartir clave (y por tanto foto).
    expect(portraitStorageKey("singer", "Los Mirlos")).toBe("singer:Los Mirlos");
    expect(portraitStorageKey("group", "Los Mirlos")).toBe("group:Los Mirlos");
    expect(portraitStorageKey("singer", "Los Mirlos")).not.toBe(
      portraitStorageKey("group", "Los Mirlos")
    );
    expect(portraitStorageKey(undefined, "Los Mirlos")).toBe("Los Mirlos");
  });

  it("extrae el nombre heredado solo de prefijos conocidos", () => {
    expect(legacyPortraitName("singer:Los Mirlos")).toBe("Los Mirlos");
    expect(legacyPortraitName("group:Los Mirlos")).toBe("Los Mirlos");
    expect(legacyPortraitName("publisher:Infopesa")).toBe("Infopesa");
    expect(legacyPortraitName("Los Mirlos")).toBe("Los Mirlos");
    expect(legacyPortraitName("Otro:Nombre")).toBe("Otro:Nombre");
  });

  it("permite suscribirse y desuscribirse de cambios de retrato", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeArtistPortrait(listener);
    expect(typeof unsubscribe).toBe("function");

    unsubscribe();
    expect(listener).not.toHaveBeenCalled();
  });
});
