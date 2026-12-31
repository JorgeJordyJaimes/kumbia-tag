import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { FolderRatingSummary } from "./FolderRatingSummary";

describe("FolderRatingSummary", () => {
  it("muestra Sin valoraciones cuando no hay pistas clasificadas", () => {
    const html = renderToStaticMarkup(<FolderRatingSummary average={null} ratedCount={0} />);

    expect(html).toContain("Sin valoraciones");
    expect(html).toContain('aria-label="Sin valoraciones"');
    expect(html).not.toContain("overflow-hidden");
  });

  it("muestra 5 estrellas con relleno proporcional y el promedio numérico", () => {
    const html = renderToStaticMarkup(<FolderRatingSummary average={4.3} ratedCount={10} />);

    expect(html).toContain("Promedio: 4.3 de 5 estrellas (10 pistas valoradas)");
    expect(html).toContain("4.3");
    expect(html.match(/overflow-hidden/g)).toHaveLength(5);
    expect(html).toContain("width:30%");
  });

  it("usa singular en la descripción cuando solo hay una pista valorada", () => {
    const html = renderToStaticMarkup(<FolderRatingSummary average={5} ratedCount={1} />);

    expect(html).toContain("Promedio: 5.0 de 5 estrellas (1 pista valorada)");
    expect(html.match(/overflow-hidden/g)).toHaveLength(5);
    expect(html).toContain("width:100%");
  });
});
