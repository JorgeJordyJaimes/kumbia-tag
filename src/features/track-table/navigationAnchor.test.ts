import { describe, expect, it } from "vitest";
import type { AudioMetadata } from "../../types";
import type { VirtualTableItem } from "./grouping";
import {
  captureNavigationAnchor,
  computeAnchorScrollTop,
} from "./navigationAnchor";

function mother(id: string): VirtualTableItem {
  return {
    type: "mother_header",
    id,
    motherPath: id,
    displayName: id,
    subfolderCount: 0,
    audioCount: 1,
    imageCount: 0,
    lyricsCount: 0,
    isCollapsed: false,
    allTrackPaths: [],
  };
}

function sub(id: string): VirtualTableItem {
  return {
    type: "sub_header",
    id,
    motherPath: "m",
    subPath: id,
    displayName: id,
    audioCount: 1,
    imageCount: 0,
    lyricsCount: 0,
    isCollapsed: false,
    trackPaths: [],
  };
}

function track(id: string): VirtualTableItem {
  return {
    type: "track",
    id,
    track: { path: id, filename: id } as AudioMetadata,
    index: 0,
    isIndented: true,
  };
}

const items: VirtualTableItem[] = [
  mother("m1"), // 0..38
  sub("s1"), // 38..70
  track("t1"), // 70..106
  track("t2"), // 106..142
  mother("m2"), // 142..180
];

describe("navigationAnchor", () => {
  it("captura el elemento y el desplazamiento interno visibles arriba", () => {
    expect(captureNavigationAnchor(items, 0)).toEqual({
      itemId: "m1",
      offsetPx: 0,
    });
    expect(captureNavigationAnchor(items, 50)).toEqual({
      itemId: "s1",
      offsetPx: 12,
    });
    expect(captureNavigationAnchor(items, 120)).toEqual({
      itemId: "t2",
      offsetPx: 14,
    });
  });

  it("recalcula el scrollTop exacto cuando el ancla sigue presente", () => {
    const anchor = { itemId: "t2", offsetPx: 14 };
    expect(computeAnchorScrollTop(items, anchor)).toBe(120);
  });

  it("devuelve null si el ancla desapareció de la lista", () => {
    expect(
      computeAnchorScrollTop(items, { itemId: "inexistente", offsetPx: 0 })
    ).toBeNull();
    expect(computeAnchorScrollTop([], { itemId: "t1", offsetPx: 0 })).toBeNull();
    expect(computeAnchorScrollTop(items, null)).toBeNull();
  });

  it("acota el desplazamiento al tamaño de la fila", () => {
    expect(
      computeAnchorScrollTop(items, { itemId: "t1", offsetPx: 999 })
    ).toBe(70 + 35);
  });

  it("tolera scrollTop negativo o fuera del total", () => {
    expect(captureNavigationAnchor(items, -10)).toEqual({
      itemId: "m1",
      offsetPx: 0,
    });
    expect(captureNavigationAnchor(items, 9999)).toEqual({
      itemId: "m2",
      offsetPx: 37,
    });
    expect(captureNavigationAnchor([], 100)).toBeNull();
  });
});
