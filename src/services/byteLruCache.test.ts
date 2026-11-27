import { describe, expect, it } from "vitest";
import { ByteLruCache } from "./byteLruCache";

describe("ByteLruCache", () => {
  it("guarda y recupera valores con su peso", () => {
    const cache = new ByteLruCache<string>(100);
    cache.set("a", "uno", 10);
    expect(cache.get("a")).toBe("uno");
    expect(cache.bytes).toBe(10);
    expect(cache.size).toBe(1);
  });

  it("descarta la entrada más antigua al superar el presupuesto", () => {
    const cache = new ByteLruCache<string>(25);
    cache.set("a", "uno", 10);
    cache.set("b", "dos", 10);
    cache.set("c", "tres", 10); // 30 > 25 → sale "a"
    expect(cache.has("a")).toBe(false);
    expect(cache.has("b")).toBe(true);
    expect(cache.has("c")).toBe(true);
    expect(cache.bytes).toBe(20);
  });

  it("get renueva la entrada y evita que se descarte", () => {
    const cache = new ByteLruCache<string>(25);
    cache.set("a", "uno", 10);
    cache.set("b", "dos", 10);
    cache.get("a"); // "a" pasa a ser la más reciente
    cache.set("c", "tres", 10); // sale "b", no "a"
    expect(cache.has("a")).toBe(true);
    expect(cache.has("b")).toBe(false);
    expect(cache.has("c")).toBe(true);
  });

  it("admite valores nulos sin ocupar presupuesto", () => {
    const cache = new ByteLruCache<string | null>(10);
    cache.set("sin-portada", null, 0);
    expect(cache.has("sin-portada")).toBe(true);
    expect(cache.get("sin-portada")).toBeNull();
    expect(cache.bytes).toBe(0);
  });

  it("conserva una única entrada que supera el presupuesto", () => {
    const cache = new ByteLruCache<string>(10);
    cache.set("grande", "x", 50);
    expect(cache.has("grande")).toBe(true);

    cache.set("otra", "y", 5);
    expect(cache.has("grande")).toBe(false);
    expect(cache.has("otra")).toBe(true);
  });

  it("clear vacía la caché y reinicia el contador", () => {
    const cache = new ByteLruCache<string>(100);
    cache.set("a", "uno", 10);
    cache.clear();
    expect(cache.size).toBe(0);
    expect(cache.bytes).toBe(0);
  });
});
