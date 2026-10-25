# 🎛️ Arquitectura y Soluciones de Ingeniería: Motor de Karaoke Local para KumbiaTag

> **Rol:** Arquitecto de Software en Rust, DSP de Audio y Sistemas Multimedia  
> **Proyecto:** KumbiaTag (Tauri v2 + Rust + React 18 + TypeScript)  
> **Restricción Principal:** Ejecución $100\%$ Local / Offline (Cero dependencia de APIs en la nube)  
> **Objetivo:** Sincronización milimétrica de letras (estilo Spotify / Apple Music / After Effects) leyendo y escribiendo metadatos directamente en los archivos de audio.

---

## 1. 💡 Veredicto Técnico: ¿Es posible lograrlo 100% Local?

**Sí, es totalmente posible.** De hecho, la combinación **Tauri v2 (Rust) + WebView2 (Chromium)** es una de las mejores arquitecturas modernas para lograrlo:
1. **Spotify Desktop** y **Apple Music Web** utilizan exactamente motores basados en Chromium para renderizar sus letras mediante aceleración por GPU (CSS Shaders, transformaciones matriciales 3D y `requestAnimationFrame`).
2. **Rust** te da acceso de bajo nivel al sistema de archivos, decodificación binaria de tramas `SYLT`/`USLT`, análisis de frecuencias de audio (FFT) y ejecución local de modelos de Inteligencia Artificial o alineación forzada sin depender de internet.

Tu bitácora de auditoría es excelente: ya identificaste con precisión quirúrgica por qué el prototipo actual se queda congelado. A continuación, dividiremos la solución en **3 fases estratégicas**:
* **Fase 1:** Corrección definitiva de los 5 fallos de código (Rust + React) para que las letras sincronizadas funcionen hoy mismo a $60\text{ FPS}$ o $120\text{ FPS}$.
* **Fase 2:** Cómo lograr el efecto visual de **"Video Lyric de After Effects"** (palabra por palabra / sílaba por sílaba con formatos *Enhanced LRC*).
* **Fase 3:** Cómo resolver el **Fallo 6 y 7 (Sincronización Offline para Cumbia)** cuando el archivo solo tiene texto plano o no tiene letra, sin usar internet.

---

## 2. 🛠️ Fase 1: Solución Definitiva a los Fallos de Código (Stack Actual)

### Solución al Fallo 1: Lectura de `SYLT`, `USLT` y Vorbis en Rust con `lofty`
El crate `id3` tiene limitaciones históricas con marcos binarios complejos si solo llamas a `.lyrics()`. En el ecosistema de Rust para audio, el estándar industrial actual es el crate **`lofty`** (usado por MusicBrainz Picard y reproductores modernos en Rust). `lofty` unifica MP3 (ID3v2), FLAC (Vorbis), M4A (MP4) y WAV bajo una sola API y soporta de forma nativa el marco binario **`SYLT` (Synchronized Lyrics)**.

Si deseas mantener el crate `id3` o migrar a `lofty`, aquí tienes cómo extraer **tanto `SYLT` (binario) como `USLT` (texto/LRC)** en tu backend de Rust y normalizarlos antes de enviarlos a React:

```rust
// En Cargo.toml:
// id3 = "1.14"

use id3::{Tag, TagLike, Frame, Content};
use serde::Serialize;
use std::path::Path;

#[derive(Serialize, Clone, Debug)]
pub struct LyricLineDto {
    pub time: f64, // Tiempo en segundos (ej. 14.52)
    pub text: String,
    pub words: Option<Vec<WordTokenDto>>, // Para estilo After Effects (Enhanced LRC)
}

#[derive(Serialize, Clone, Debug)]
pub struct WordTokenDto {
    pub time: f64,
    pub text: String,
}

#[derive(Serialize, Clone, Debug)]
pub struct LyricsPayload {
    pub synced: bool,
    pub source: String, // "SYLT", "USLT_LRC", "EXTERNAL_LRC", "USLT_PLAIN"
    pub lines: Vec<LyricLineDto>,
    pub raw: String,
}

pub fn extract_lyrics_from_mp3(audio_path: &Path) -> Option<LyricsPayload> {
    // 1. Prioridad máxima: Archivo hermano .lrc local (ej. "Chacalon - Soy Provinciano.lrc")
    let lrc_path = audio_path.with_extension("lrc");
    if lrc_path.exists() {
        if let Ok(raw_lrc) = std::fs::read_to_string(&lrc_path) {
            return Some(parse_lrc_in_rust(&raw_lrc, "EXTERNAL_LRC"));
        }
    }

    let tag = Tag::read_from_path(audio_path).ok()?;

    // 2. Segunda prioridad: Marco binario oficial SYLT (Synchronised Lyrics) en ID3v2
    for frame in tag.frames() {
        if frame.id() == "SYLT" {
            if let Content::SynchronisedLyrics(sylt) = frame.content() {
                let mut lines = Vec::new();
                for (timestamp_ms, text) in &sylt.content {
                    // Convertimos milisegundos a segundos con precisión flotante
                    let time_sec = (*timestamp_ms as f64) / 1000.0;
                    let clean_text = text.trim().to_string();
                    if !clean_text.is_empty() {
                        lines.push(LyricLineDto {
                            time: time_sec,
                            text: clean_text,
                            words: None,
                        });
                    }
                }
                if !lines.is_empty() {
                    lines.sort_by(|a, b| a.time.partial_cmp(&b.time).unwrap());
                    return Some(LyricsPayload {
                        synced: true,
                        source: "SYLT".to_string(),
                        lines,
                        raw: String::new(),
                    });
                }
            }
        }
    }

    // 3. Tercera prioridad: Marco USLT (Puede contener etiquetas [mm:ss.xx] adentro o texto plano)
    if let Some(uslt) = tag.lyrics().next() {
        return Some(parse_lrc_in_rust(&uslt.text, "USLT"));
    }

    None
}

fn parse_lrc_in_rust(raw: &str, origin: &str) -> LyricsPayload {
    // Aquí puedes parsear tanto [mm:ss.xx] como <mm:ss.xx> (Enhanced LRC para palabra por palabra)
    // y devolver LyricsPayload { synced: true/false, ... }
    todo!("Implementación del parser regex en Rust o envío de raw a TS")
}
```

---

### Solución al Fallo 3: El Reloj de Audio a $60\text{ Hz}$ sin saturar React (`requestAnimationFrame` + Búsqueda Binaria)
El evento `timeupdate` se dispara cada $250\text{ ms} - 350\text{ ms}$ ($3\text{ Hz} - 4\text{ Hz}$). Para lograr un efecto tipo Spotify o After Effects, necesitas muestrear `audio.currentTime` en cada fotograma de pantalla ($60\text{ Hz}$ o $16.6\text{ ms}$).

**¡Cuidado con la trampa de React!** Si en Zustand haces `set({ currentTime: audio.currentTime })` 60 veces por segundo, **forzarás 60 re-renderizados por segundo** de toda la vista del reproductor, ahogando la CPU.
**La regla de oro:**
1. El bucle `requestAnimationFrame` corre libremente en segundo plano.
2. Usamos **Búsqueda Binaria** con complejidad $O(\log n)$ para hallar la línea activa en microsegundos.
3. **Solo llamamos a `set({ activeLyricIndex })` en Zustand cuando el índice de la estrofa cambia realmente** (lo cual ocurre apenas cada $3$ o $5$ segundos).
4. Para animaciones continuas (como barras de progreso o relleno palabra por palabra estilo karaoke), actualizamos una **Variable CSS (`--audio-time`)** directamente en el contenedor del DOM sin pasar por el ciclo de render de React.

Reemplaza la lógica de tu `src/stores/usePlayerStore.ts` con esta arquitectura:

```typescript
// src/stores/usePlayerStore.ts
let rafId: number | null = null;

// Búsqueda binaria O(log N) con compensación de anticipación visual (offset)
function findActiveLineIndex(lines: LyricLine[], currentTime: number, offsetSec = 0.15): number {
  if (!lines.length) return -1;
  const adjustedTime = currentTime + offsetSec; // 150ms de anticipación para impacto visual exacto

  let low = 0;
  let high = lines.length - 1;
  let result = -1;

  while (low <= high) {
    const mid = (low + high) >>> 1;
    if (lines[mid].time <= adjustedTime) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return result;
}

// Dentro de tu store de Zustand al iniciar reproducción (play):
const startHighPrecisionClock = () => {
  const tick = () => {
    if (!audio || audio.paused) return;

    const time = audio.currentTime;
    const { lyrics, activeLyricIndex } = get();

    // 1. Emitir tiempo exacto a CSS para efectos tipo After Effects (Cero re-renders de React)
    document.documentElement.style.setProperty("--song-time", `${time}`);

    // 2. Evaluar cambio de línea activa
    if (lyrics && lyrics.synced && lyrics.lines.length > 0) {
      const newIdx = findActiveLineIndex(lyrics.lines, time);
      
      // SOLO actualizamos Zustand si la estrofa cambió de verdad
      if (newIdx !== activeLyricIndex) {
        set({ activeLyricIndex: newIdx, currentTime: time });
      }
    }

    rafId = requestAnimationFrame(tick);
  };

  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(tick);
};
```

---

### Solución a los Fallos 4 y 5: Fin del bloqueo de Scroll en WebView2 (Arreglo de `Refs` + Transformación GPU)
En tu auditoría descubriste dos grandes enemigos:
1. Asignar `ref={isActive ? activeLyricRef : null}` destruye y recrea la referencia en pleno render.
2. Usar `scrollTo({ behavior: "smooth" })` junto con `scroll-smooth` en Chromium bloquea el desplazamiento cuando hay líneas rápidas.

**¿Cómo lo hacen Apple Music y Spotify realmente?**  
No usan `scrollTo` nativo del navegador para el auto-scroll automático, o bien eliminan por completo `scroll-smooth` del CSS y usan un **arreglo estático de referencias (`useRef<HTMLDivElement[]>([])`)** combinado con una pista desplazable por GPU (`transform: translate3d(0, -Ypx, 0)`) con curvas físicas `cubic-bezier(0.22, 1, 0.36, 1)`.

Con `translate3d`, **si una estrofa cambia antes de que termine la animación anterior, la GPU interpola suavemente desde la posición intermedia actual hacia la nueva sin cancelar ni congelar nada.**

Aquí tienes el componente `KaraokeStage.tsx` listo para reemplazar esa sección en tu `PlayerView.tsx`:

```tsx
// src/features/player/KaraokeStage.tsx
import React, { useEffect, useRef, useState } from "react";
import { LyricLine } from "../../services/lyricsService";

interface KaraokeStageProps {
  lines: LyricLine[];
  activeIndex: number;
  synced: boolean;
  onSeek: (time: number) => void;
}

export const KaraokeStage: React.FC<KaraokeStageProps> = ({
  lines,
  activeIndex,
  synced,
  onSeek,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  // Arreglo persistente de referencias: NUNCA se vuelve null al cambiar de línea
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [translateY, setTranslateY] = useState<number>(0);
  const [userScrolling, setUserScrolling] = useState<boolean>(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  // Recalcular desplazamiento exacto en píxeles cuando cambia activeIndex
  useEffect(() => {
    if (!synced || activeIndex < 0 || userScrolling) return;

    const viewport = viewportRef.current;
    const activeEl = lineRefs.current[activeIndex];

    if (viewport && activeEl) {
      const viewportHeight = viewport.clientHeight;
      // offsetTop es inmune a las transformaciones de escala (scale-105) y es instantáneo
      const lineTop = activeEl.offsetTop;
      const lineHeight = activeEl.offsetHeight;

      // Posicionar la línea activa en el 38% superior de la pantalla (punto áureo visual)
      const targetOffset = lineTop - viewportHeight * 0.38 + lineHeight / 2;
      setTranslateY(-Math.max(0, targetOffset));
    }
  }, [activeIndex, synced, userScrolling, lines]);

  // Permitir que el usuario use la rueda del ratón temporalmente para explorar la letra
  const handleWheel = (e: React.WheelEvent) => {
    setUserScrolling(true);
    setTranslateY((prev) => Math.min(0, prev - e.deltaY));

    if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = window.setTimeout(() => {
      setUserScrolling(false); // Retoma el control automático tras 2.5s de inactividad
    }, 2500);
  };

  return (
    <div
      ref={viewportRef}
      onWheel={handleWheel}
      className="relative flex-1 w-full h-full overflow-hidden select-none mask-gradient-vertical"
      style={{
        // Máscara de difuminado superior e inferior estilo Spotify/Apple Music
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0%, black 15%, black 82%, transparent 100%)",
      }}
    >
      {/* Riel acelerado por GPU (Hardware Accelerated Track) */}
      <div
        className="w-full px-8 py-32 will-change-transform"
        style={{
          transform: `translate3d(0, ${translateY}px, 0)`,
          transition: userScrolling
            ? "none"
            : "transform 650ms cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {lines.map((line, idx) => {
          const isActive = synced && idx === activeIndex;
          const isPast = synced && idx < activeIndex;
          const distance = Math.abs(idx - activeIndex);

          return (
            <div
              key={`${idx}-${line.time}`}
              ref={(el) => {
                lineRefs.current[idx] = el;
              }}
              onClick={() => synced && line.time >= 0 && onSeek(line.time)}
              className={`
                group cursor-pointer my-6 origin-left transition-all duration-500 ease-out
                ${
                  isActive
                    ? "scale-[1.06] text-white font-extrabold opacity-100 drop-shadow-[0_0_25px_rgba(250,204,21,0.55)]"
                    : isPast
                    ? "scale-95 text-amber-100/30 font-semibold"
                    : "scale-100 text-white/45 font-semibold hover:text-white/80"
                }
              `}
              style={{
                // Desenfoque progresivo cinemático según qué tan lejos está de la línea actual
                filter:
                  synced && !isActive
                    ? `blur(${Math.min(distance * 0.7, 3.5)}px)`
                    : "blur(0px)",
              }}
            >
              <p className="text-2xl md:text-4xl leading-tight tracking-tight">
                {line.text}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
```

---

### Solución al Fallo 2: Integración UI/UX sin Ocultar el DOM
Para evitar que el usuario entre a `PlayerView.tsx` y no vea nada porque `viewMode === "info"`, cambia la arquitectura visual a un **Diseño Híbrido de Doble Columna (Split-Stage)**, tal como hace **Apple Music en macOS / iPadOS**:
* **Columna Izquierda ($40\%$ del ancho):** Carátula del disco (con sombra proyectada o vinilo giratorio), título de la canción, agrupación (ej. *Los Mirlos*), etiquetas técnicas de audio (FLAC $16\text{-bit} / 44.1\text{ kHz}$) y controles.
* **Columna Derecha ($60\%$ del ancho):** El componente `<KaraokeStage />` siempre montado y visible en vivo. Si deseas mantener una vista de ficha técnica profunda, conviértela en un *Drawer* o modal superpuesto, nunca desmontando el escenario de letras cuando hay una canción con letra activa.

---

## 3. ✨ Fase 2: Estilo "Video Lyric de After Effects" (Opciones Avanzadas de Renderizado)

Mencionaste que te interesa lograr ese acabado de **After Effects** o **Karaoke profesional** donde no solo salta el renglón entero, sino que **cada palabra o sílaba se va iluminando, elevando o llenando de color a medida que el cantante la pronuncia**, con partículas o fondos reactivos al ritmo de la cumbia.

Aquí tienes **3 opciones arquitectónicas** ordenadas de menor a mayor impacto visual:

### Opción 1: Formato *Enhanced LRC (A2)* + Variables CSS Reactivas (En tu stack actual)
El estándar `.lrc` tiene una extensión oficial llamada **Enhanced LRC** que soporta marcas de tiempo por palabra usando corchetes angulares `<mm:ss.xx>`:
```text
[00:18.50] <00:18.50>Soy <00:19.10>muchacho <00:19.85>provinciano <00:21.00>me <00:21.30>levanto <00:22.00>muy <00:22.40>temprano
```
Si cada palabra tiene su propio tiempo de inicio $t_{\text{start}}$ y fin $t_{\text{end}}$, el porcentaje de llenado de la palabra en el instante $t$ (leído desde `--song-time`) es:
$$\text{Progreso} = \text{clamp}\left(0, \frac{t - t_{\text{start}}}{t_{\text{end}} - t_{\text{start}}}, 1\right) \times 100\%$$
Usando `background: linear-gradient(90deg, #FACC15 var(--word-progress), rgba(255,255,255,0.3) var(--word-progress))` con `-webkit-background-clip: text`, cada sílaba se llena de color dorado de izquierda a derecha exactamente a la velocidad de la voz del cantante y se eleva ligeramente (`translateY(-3px)`).

### Opción 2: Motor Gráfico 2D/WebGL con `PixiJS` o `Motion Canvas`
Si quieres que las letras **roten en 3D, exploten en partículas al ritmo del timbal, tengan destellos de neón chicha/psicodélicos y tipografía cinética** igual que en After Effects:
* **Por qué el DOM de HTML no basta:** El DOM está diseñado para documentos, no para animar 300 letras independientes con física de partículas a $120\text{ FPS}$.
* **La Solución:** Incrustar un `<canvas>` controlado por **PixiJS** (motor WebGL 2D ultrarrápido en TypeScript).
* **Ventaja adicional en KumbiaTag:** Conectas tu elemento de audio a un `AnalyserNode` de Web Audio API (`createAnalyser()`), extraes en cada fotograma la energía de las frecuencias bajas ($40\text{ Hz} - 120\text{ Hz}$, donde golpea el bajo y la conga de la cumbia) y haces que el brillo de la letra activa y el fondo pulsen automáticamente al compás del bajo.

### Opción 3: Plantillas Reales de After Effects en Tiempo Real con `Lottie` / `Rive`
Si literalmente diseñas animaciones en After Effects:
* Puedes exportar animaciones vectoriales desde After Effects usando **Bodymovin / Lottie** o **Rive** con *Dynamic Text Replacement*.
* Tu aplicación Tauri le inyecta la frase actual de la canción al archivo Lottie/Rive en memoria y controla el cabezal de reproducción de la animación según la duración del verso.

---

## 4. 🧠 Fase 3: El Reto de la Cumbia Offline (¿Cómo obtener los tiempos sin Internet?)

Como bien señalaste en los **Fallos 6 y 7**:
1. Tu aplicación es **$100\%$ Offline** (y aunque se conectara, LRCLIB no tiene cumbia peruana, chicha, ni salsa clásica).
2. La **interpolación lineal matemática fracasa siempre** porque una canción de *Los Mirlos* o *Chacalón* tiene $45\text{ segundos}$ de solo de guitarra al inicio, saludos hablados en medio y un solo de órgano de $1\text{ minuto}$.

Entonces, **si el usuario tiene el archivo MP3/FLAC local (con letra en texto plano sin tiempos, o sin letra alguna), ¿cómo conseguimos las marcas de tiempo `[mm:ss.xx]` de forma $100\%$ local?**

Te propongo **3 soluciones reales y probadas** que puedes implementar e incluso combinar en **KumbiaTag**:

---

### Ruta A: El "Modo Estudio / Tap-to-Sync" Integrado (100% Infalible, Peso Cero, Ideal para Coleccionistas)
Quienes usan organizadores de metadatos especializados como **KumbiaTag** aman curar su biblioteca musical. Los reproductores legendarios como *MiniLyrics* o *MusicBee* resolvieron esto con un **"Sincronizador al Toque" (Tap-to-Sync)**:

1. Cuando una canción solo tiene letra en texto plano (`USLT` sin tiempos), muestras un botón prominente: **"⚡ Sincronizar Letra al Ritmo (Modo Karaoke)"**.
2. Comienza a sonar la canción (durante la introducción de guitarra eléctrica, el usuario simplemente disfruta la música).
3. En cuanto el cantante va a pronunciar el primer verso, el usuario **presiona la `Barra Espaciadora` (o tecla `Abajo`)**.
4. Cada vez que presiona `Espacio`, KumbiaTag captura el `audio.currentTime` exacto al milisegundo, se lo asigna a esa línea e ilumina la siguiente.
5. **El toque maestro en Rust:** Al terminar la canción (o al darle "Guardar"), Rust guarda las marcas de tiempo **directamente dentro del archivo MP3/FLAC** (tanto en formato `SYLT` binario como en `USLT` con etiquetas `[mm:ss.xx]`, y opcionalmente crea el archivo `.lrc`).
6. **Resultado:** ¡De por vida, esa canción queda sincronizada con precisión humana perfecta y portable a cualquier otro reproductor!

```rust
// Ejemplo en Rust: Guardar la letra sincronizada permanentemente en el MP3 (SYLT + USLT)
use id3::{Tag, TagLike, Frame, Content};
use id3::frame::{Lyrics, SynchronisedLyrics, SynchronisedLyricsType, TimestampFormat};

pub fn save_synced_lyrics_to_mp3(path: &std::path::Path, lrc_text: &str, lines: &[(u32, String)]) -> Result<(), Box<dyn std::error::Error>> {
    let mut tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::new());

    // 1. Guardar como USLT con formato LRC (compatible con reproductores modernos)
    tag.add_frame(Lyrics {
        lang: "spa".to_string(),
        description: "KumbiaTag Synced".to_string(),
        text: lrc_text.to_string(),
    });

    // 2. Guardar como SYLT binario oficial de ID3v2
    let sylt_frame = Frame::with_content("SYLT", Content::SynchronisedLyrics(SynchronisedLyrics {
        lang: "spa".to_string(),
        timestamp_format: TimestampFormat::Ms,
        content_type: SynchronisedLyricsType::Lyrics,
        description: "KumbiaTag Karaoke".to_string(),
        content: lines.to_vec(), // Vec<(u32 milisegundos, String texto)>
    }));
    tag.add_frame(sylt_frame);

    tag.write_to_path(path, id3::Version::Id3v24)?;
    Ok(())
}
```

---

### Ruta B: Inteligencia Artificial Nativa en Rust con `whisper-rs` (`whisper.cpp` Local)
Si la canción no tiene tiempos (o ni siquiera tiene letra escrita), puedes integrar **`whisper-rs`** directamente en el backend de Rust de Tauri. `whisper-rs` son los bindings oficiales en Rust de `whisper.cpp`, que corre en la CPU o GPU local del usuario sin internet ni Python.

* **¿Cómo funciona para Karaoke?**
  `whisper.cpp` tiene un parámetro llamado **`token_timestamps: true`** y segmentación por DTW (*Dynamic Time Warping*). Al pasarle el audio de la canción (decodificado a $16\text{ kHz}$ mono usando el crate de Rust **`symphonia`**), el modelo `whisper-small` o `whisper-medium` detecta exactamente en qué milisegundo empieza y termina cada verso cantado, ignorando los $40\text{ segundos}$ de introducción de guitarra.
* **Truco crucial para Cumbia (`initial_prompt`):**
  Si el archivo ya tiene la letra en texto plano guardada en `USLT`, **le pasas esa letra plana en el parámetro `initial_prompt` de Whisper**. Esto guía al modelo para que no "alucine" palabras por culpa de los timbales o el eco clásico de la cumbia peruana, forzándolo a encontrar los tiempos de la letra real.

**Flujo en el Backend de Rust:**
1. **`symphonia` (Crate de Rust):** Decodifica el MP3/FLAC en memoria a muestras PCM `f32` a $16\text{ kHz}$ en menos de $0.5\text{ segundos}$.
2. **`whisper-rs` (Crate de Rust):** Procesa el buffer de audio en un hilo secundario (`tokio::task::spawn_blocking`) y emite eventos a Tauri (`app.emit("karaoke-sync-progress", percentage)`).
3. Al finalizar ($10\text{ a }20\text{ segundos}$ por canción con aceleración GPU/AVX2), escribe el `.lrc` / `SYLT` en el disco y actualiza la vista en vivo.

---

### Ruta C: El Estándar de Oro — "Alineación Forzada" (Forced Alignment) vía Sidecar en Python/C++
Mencionaste: *"no importa si hay que sumar un lenguaje de programación o frameworks nuevos, me interesa que se logre ese tipo karaoke"*.

En la industria musical (asi es como Musixmatch y Apple Music generan letras palabra por palabra automáticamente), **no se usa transcripción libre**, sino una técnica llamada **Alineación Forzada Fonética (Phoneme Forced Alignment)** precedida de **Separación de Fuentes (Source Separation)**.

Si sumas un **Sidecar de Tauri** (un ejecutable compilado de Python/C++ con PyInstaller/Nuitka u ONNX Runtime que Tauri invoca por línea de comandos de forma invisible y 100% local), puedes montar este pipeline infalible:

1. **Paso 1: Aislamiento de la Voz (`Demucs` en C++/ONNX o `sherpa-onnx`):**
   * En la cumbia y la salsa, la percusión (güiro, conga, cencerro) y las trompetas confunden a los algoritmos simples.
   * Un modelo ligero de separación vocal extrae **únicamente la pista de la voz del cantante** (*acapella* en memoria) y silencia por completo guitarras, bajos y timbales.
2. **Paso 2: Alineación Forzada (`stable-ts` / `ctc-forced-aligner` / `Montreal Forced Aligner`):**
   * Toma dos entradas: **El audio de la voz aislada** + **El texto plano de la canción**.
   * Transforma el texto en fonemas del español (`s-o-y m-u-ch-a-ch-o p-r-o-v-i-n-c-i-a-n-o`) y los alinea matemáticamente contra el espectrograma de la voz usando el algoritmo de Viterbi.
   * **Precisión:** $\pm 20\text{ milisegundos}$ por sílaba/palabra. Si hay un solo instrumental de 2 minutos en medio de la canción, el alineador espera pacientemente en silencio hasta que vuelve a entrar la voz y retoma en el milisegundo exacto.

---

## 5. 📊 Matriz Comparativa de Opciones (¿Por dónde empezar?)

| Característica / Enfoque | Complejidad | Peso Extra en el Instalador | Precisión en Cumbia / Salsa | Recomendación para KumbiaTag |
| :--- | :---: | :---: | :---: | :--- |
| **1. Refactor de Reloj (`rAF`) + Scroll GPU (`translate3d`) + Lectura `SYLT` en Rust** | Baja ($1-2\text{ días}$) | $0\text{ MB}$ | **$100\%$** (en archivos con `.lrc` o `SYLT`) | **Obligatorio (Hacer Hoy Mismo).** Resuelve los Fallos 1, 2, 3, 4 y 5 de raíz. |
| **2. Herramienta "Tap-to-Sync" (Barra Espaciadora) + Guardado ID3 en Rust** | Baja ($1\text{ día}$) | $0\text{ MB}$ | **$100\%$** (Precisión humana al milisegundo) | **Altamente Recomendado.** Convierte a KumbiaTag en un estudio creador de karaokes único en su tipo. |
| **3. Motor Visual Palabra por Palabra (Enhanced LRC + CSS Variables / PixiJS)** | Media ($2-3\text{ días}$) | $\sim 1\text{ MB}$ | **Nivel After Effects / Apple Music** | **Muy Recomendado** para dar el salto estético de "texto que sube" a "video lyric vivo". |
| **4. IA Nativa en Rust (`symphonia` + `whisper-rs`)** | Media-Alta ($3-5\text{ días}$) | $\sim 150\text{ MB} - 460\text{ MB}$ (Modelo GGUF local) | **$80\% - 90\%$** (Bueno si se inyecta la letra plana en el prompt) | **Excelente como módulo opcional descargable** dentro de la app para sincronización desatendida. |
| **5. Sidecar Python/ONNX (`Demucs` + `Forced Aligner`)** | Alta ($1\text{ semana}$) | $\sim 600\text{ MB} - 1.2\text{ GB}$ | **$99\%$** (Precisión quirúrgica por sílaba aún con mucha percusión) | **La opción nuclear** si quieres automatizar miles de canciones sin tocar el teclado. |

---

## 6. 🚀 Plan de Acción Paso a Paso Recomendado

Para que veas resultados inmediatos en tu proyecto sin frustrarte:

1. **Hoy (Frontend):**
   * Elimina la clase `scroll-smooth` de tu contenedor en `PlayerView.tsx`.
   * Reemplaza el `useEffect` con `scrollTo` y la referencia única `activeLyricRef` por el componente **`KaraokeStage.tsx`** basado en `lineRefs.current[idx]` y `transform: translate3d(...)` que te dejé arriba.
   * Sustituye el listener `timeupdate` en `usePlayerStore.ts` por el bucle **`requestAnimationFrame` + Búsqueda Binaria** que solo dispara `set()` cuando `newIdx !== activeLyricIndex`.
2. **Mañana (Backend en Rust):**
   * Añade el lector de tramas `SYLT` y el escritor de `SYLT`/`USLT` en tu adaptador de Rust para que KumbiaTag lea y escriba letras sincronizadas estándar.
3. **Fin de Semana (Diferenciador Estrella Offline):**
   * Agrega el botón **"Sincronizar con Barra Espaciadora"** para canciones con letra plana, y si quieres automatización total por IA, integra el pipeline de **Alineación Forzada** (vía `whisper-rs` o un Sidecar con `stable-ts`) para que genere los tiempos `.lrc` en segundo plano.