import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { YearRangeFilter } from "./YearRangeFilter";

const noop = () => {};

describe("YearRangeFilter", () => {
  it("muestra límites de la biblioteca, campos y dos deslizadores cuando no hay filtro", () => {
    const html = renderToStaticMarkup(
      <YearRangeFilter
        bounds={{ min: 1968, max: 2024 }}
        yearMin={null}
        yearMax={null}
        onChange={noop}
        onClear={noop}
      />
    );

    expect(html).toContain("Año / intervalo");
    expect(html).toContain('value="1968"');
    expect(html).toContain('value="2024"');
    expect(html.match(/type="range"/g)).toHaveLength(2);
    expect(html).toContain(">Todos<");
    expect(html).not.toContain("Quitar filtro de año");
  });

  it("muestra el año exacto y el botón Limpiar cuando el filtro está activo", () => {
    const html = renderToStaticMarkup(
      <YearRangeFilter
        bounds={{ min: 1968, max: 2024 }}
        yearMin={1972}
        yearMax={1972}
        onChange={noop}
        onClear={noop}
      />
    );

    expect(html).toContain("Año 1972");
    expect(html).toContain("Quitar filtro de año");
    expect(html).toContain("Limpiar");
    // Ambos campos reflejan el año exacto seleccionado
    expect(html.match(/value="1972"/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it("informa cuando la biblioteca no tiene años registrados", () => {
    const html = renderToStaticMarkup(
      <YearRangeFilter
        bounds={null}
        yearMin={null}
        yearMax={null}
        onChange={noop}
        onClear={noop}
      />
    );

    expect(html).toContain("Sin años registrados en las pistas.");
    expect(html).not.toContain('type="range"');
  });
});
