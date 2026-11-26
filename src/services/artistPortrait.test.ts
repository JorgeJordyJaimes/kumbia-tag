import { describe, expect, it, vi } from "vitest";
import {
  getCachedArtistPortrait,
  invalidateArtistPortrait,
  subscribeArtistPortrait,
} from "./artistPortrait";

describe("artistPortrait", () => {
  it("devuelve null para artistas no cacheados", () => {
    invalidateArtistPortrait("Inexistente");
    expect(getCachedArtistPortrait("Inexistente")).toBeNull();
  });

  it("permite suscribirse y desuscribirse de cambios de retrato", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeArtistPortrait(listener);
    expect(typeof unsubscribe).toBe("function");

    unsubscribe();
    expect(listener).not.toHaveBeenCalled();
  });
});
