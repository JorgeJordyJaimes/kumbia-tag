import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RatingStars } from "./RatingStars";

describe("RatingStars", () => {
  it("renderiza 10 zonas clicables (mitad y estrella completa por cada una de las 5)", () => {
    const html = renderToStaticMarkup(<RatingStars value={0} onSelect={() => {}} />);

    expect(html.match(/<button/g)).toHaveLength(10);
    expect(html).toContain("Marcar Media estrella");
    expect(html).toContain("Marcar 1 estrella");
    expect(html).toContain("Marcar 3 estrellas y media");
    expect(html).toContain("Marcar 5 estrellas");
    expect(html).not.toContain('aria-pressed="true"');
    expect(html).not.toContain("overflow-hidden");
  });

  it("rellena 3 estrellas completas y una media para 3.5", () => {
    const html = renderToStaticMarkup(<RatingStars value={3.5} onSelect={() => {}} />);

    expect(html.match(/overflow-hidden w-full/g)).toHaveLength(3);
    expect(html.match(/overflow-hidden w-1\/2/g)).toHaveLength(1);
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toContain('title="Quitar clasificación (3 estrellas y media)"');
    expect(html).toContain('aria-label="Marcar 3 estrellas y media"');
  });

  it("muestra una sola media estrella activa para 0.5", () => {
    const html = renderToStaticMarkup(<RatingStars value={0.5} onSelect={() => {}} />);

    expect(html.match(/overflow-hidden w-full/g)).toBeNull();
    expect(html.match(/overflow-hidden w-1\/2/g)).toHaveLength(1);
    expect(html).toContain('title="Quitar clasificación (Media estrella)"');
  });
});
