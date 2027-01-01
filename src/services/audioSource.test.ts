import { describe, expect, it } from "vitest";
import { getAudioMimeType, isWmaPath } from "./audioSource";

describe("getAudioMimeType", () => {
  it("mapea las extensiones soportadas", () => {
    expect(getAudioMimeType("a.wav")).toBe("audio/wav");
    expect(getAudioMimeType("a.MP3")).toBe("audio/mpeg");
    expect(getAudioMimeType("a.flac")).toBe("audio/flac");
    expect(getAudioMimeType("a.m4a")).toBe("audio/mp4");
    expect(getAudioMimeType("a.ogg")).toBe("audio/ogg");
    expect(getAudioMimeType("a.opus")).toBe("audio/opus");
    expect(getAudioMimeType("a.wma")).toBe("audio/x-ms-wma");
  });
});

describe("isWmaPath", () => {
  it("reconoce WMA y ASF sin distinguir mayúsculas", () => {
    expect(isWmaPath("C:/Musica/tema.wma")).toBe(true);
    expect(isWmaPath("C:/Musica/TEMA.WMA")).toBe(true);
    expect(isWmaPath("C:/Musica/tema.asf")).toBe(true);
    expect(isWmaPath("C:/Musica/tema.mp3")).toBe(false);
    expect(isWmaPath("C:/Musica/tema.flac")).toBe(false);
  });
});
