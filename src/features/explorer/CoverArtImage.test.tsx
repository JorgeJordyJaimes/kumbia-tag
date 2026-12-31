import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { AudioMetadata } from "../../types";
import { CoverArtImage } from "./CoverArtImage";

function track(overrides: Partial<AudioMetadata> = {}): AudioMetadata {
  return {
    path: "C:/musica/tema.mp3",
    filename: "tema.mp3",
    title: "Tema",
    ...overrides,
  } as AudioMetadata;
}

describe("CoverArtImage", () => {
  it("conserva el respaldo histórico por defecto (LP y 45) fuera de Producciones Discográficas", () => {
    const albumHtml = renderToStaticMarkup(
      <CoverArtImage track={track()} isSingle={false} title="Álbum sin portada" />
    );
    expect(albumHtml).toContain("💽");
    expect(albumHtml).not.toContain("Kumbia Sound");

    const singleHtml = renderToStaticMarkup(
      <CoverArtImage track={track()} isSingle title="Single sin portada" />
    );
    expect(singleHtml).toContain(">45<");
    expect(singleHtml).toContain("RPM");
    expect(singleHtml).not.toContain("Kumbia Sound");
  });

  it("usa el logotipo circular de Kumbia Sound como respaldo de marca para cualquier formato sin portada", () => {
    for (const isSingle of [false, true]) {
      const html = renderToStaticMarkup(
        <CoverArtImage
          track={track()}
          isSingle={isSingle}
          title="Producción sin portada"
          fallback="kumbia-sound"
        />
      );
      expect(html).toContain('alt="Kumbia Sound"');
      expect(html).toContain("kumbia-sound-logo-circular");
      expect(html).not.toContain("💽");
      expect(html).not.toContain("RPM");
    }

    const withoutTrack = renderToStaticMarkup(
      <CoverArtImage isSingle={false} title="Sin pista" fallback="kumbia-sound" />
    );
    expect(withoutTrack).toContain('alt="Kumbia Sound"');
  });

  it("sigue mostrando la portada incrustada cuando existe, aunque el respaldo sea de marca", () => {
    const html = renderToStaticMarkup(
      <CoverArtImage
        track={track({ cover_base64: "data:image/png;base64,AAAA", has_cover: true })}
        isSingle={false}
        title="Producción con portada"
        fallback="kumbia-sound"
      />
    );
    expect(html).toContain('src="data:image/png;base64,AAAA"');
    expect(html).toContain('alt="Producción con portada"');
    expect(html).not.toContain("Kumbia Sound");
  });
});
