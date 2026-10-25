# 🎤 Bitácora de Auditoría Técnica: Módulo de Letras Sincronizadas (Karaoke) en KumbiaTag

> **Documento de Auditoría y Diagnóstico Técnico**  
> **Destinatario:** Ingenieros de Software, Arquitectos de Audio y Modelos de Lenguaje (LLMs) externos para evaluación, diagnóstico y recomendación de nuevas soluciones arquitectónicas.  
> **Proyecto:** KumbiaTag (Organizador y Editor de Metadatos de Audio para Cumbia, Salsa y Música Latina).  
> **Stack:** Tauri v2 (Rust backend) + React 18 + Vite + TypeScript + HTML5 Audio / Web Audio API + Zustand + Tailwind CSS.

---

## 1. 🎯 La Idea Central y Caso de Uso (Visión General)

El objetivo del módulo es proporcionar una experiencia de visualización de letras en tiempo real idéntica a la de reproductores de streaming de primer nivel (**Spotify, Apple Music, Musixmatch, Deezer**):

1. **Lectura Automática de Letras:**
   - Si el archivo de audio contiene letras incrustadas en sus metadatos (ID3v2, Vorbis Comments, átomos MP4), o si existe un archivo hermano `cancion.lrc` en el mismo directorio, la aplicación debe cargarlas de forma instantánea y local.
   - Si el archivo carece de letra, debe intentar una consulta remota automática o manual contra una base de datos abierta de letras sincronizadas (LRCLIB).
2. **Sincronización en Tiempo Real:**
   - A medida que el audio se reproduce, el sistema debe determinar con precisión de milisegundos qué estrofa o línea se está cantando.
3. **Animación Visual Fluida (Karaoke):**
   - La estrofa activa debe iluminarse (color vibrante, aumento de escala, brillo cinemático).
   - Las estrofas anteriores deben atenuarse progresivamente.
   - El contenedor debe desplazarse suavemente (*auto-scroll*) de forma automática, manteniendo la estrofa activa en el tercio superior o centro visual de la pantalla.
4. **Interactividad:**
   - Al hacer clic sobre cualquier verso, la reproducción debe saltar inmediatamente a esa posición de tiempo (*seek*).

---

## 2. 🛠️ Tecnologías y Herramientas Utilizadas

| Capa | Tecnología / Módulo | Rol en el Sistema de Letras |
| :--- | :--- | :--- |
| **Backend (Rust)** | `id3` crate (v1.17) | Lectura de marcos de letras `USLT` en archivos MP3 y WAV. |
| **Backend (Rust)** | `metaflac` crate | Lectura de comentarios Vorbis `LYRICS` en archivos FLAC. |
| **Backend (Rust)** | `mp4ameta` crate | Lectura de átomos de texto `©lyr` en archivos M4A / AAC. |
| **Backend (Rust)** | `std::fs` | Búsqueda y lectura de archivos de texto complementarios `.lrc` con el mismo nombre base. |
| **Servicio de Datos** | LRCLIB REST API (`https://lrclib.net`) | Servicio público y gratuito sin API key para obtener letras LRC y texto plano. |
| **Parser Frontend** | `src/services/lyricsService.ts` | Expresión regular para timestamps LRC (`[mm:ss.xx]`), ordenamiento cronológico e interpolación matemática para letras sin tiempo. |
| **Motor de Audio** | `HTMLAudioElement` en `src/stores/usePlayerStore.ts` | Reproducción del flujo de audio mediante blob local o protocolo de recursos de Tauri. |
| **Gestor de Estado** | `zustand` (v5) | Almacenamiento reactivo de `lyrics`, `currentTime`, `duration` y `activeLyricIndex`. |
| **Interfaz (UI/UX)** | `src/features/player/PlayerView.tsx` | Renderizado de las estrofas, `activeLyricRef`, `lyricsContainerRef`, clases Tailwind de escalado y desplazamiento con `container.scrollTo()`. |

---

## 3. 📜 Bitácora de Intentos e Iteraciones Realizadas

### Iteración 1: Implementación Básica Inicial
- **Lo que se hizo:**
  - Se configuró la lectura de marcos `USLT` en Rust (`id3_adapter.rs`).
  - Se creó la función `parseLrc` para decodificar marcas de tiempo tipo `[01:23.45]`.
  - Se conectó la API de LRCLIB con endpoints `/api/get` y `/api/search`.
  - Se utilizó `activeLyricRef.current.scrollIntoView({ behavior: "smooth", block: "center" })` en un `useEffect` que dependía de `[activeLyricIndex]`.
- **Problemas detectados:**
  - `scrollIntoView()` desplazaba la ventana completa del navegador/Tauri (*viewport jumping*), rompiendo el layout del reproductor y de la barra inferior.
  - La mayoría de archivos de audio locales no contenían letras sincronizadas, por lo que el estado quedaba en blanco.

### Iteración 2: Confinamiento de Scroll, Interpolación y Modos de Vista
- **Lo que se hizo:**
  - Se confinó el desplazamiento al contenedor interno usando `container.scrollTo({ top: targetScroll, behavior: "smooth" })` mediante cálculo de coordenadas relativas con `getBoundingClientRect()`.
  - Se implementó un algoritmo de interpolación para letras que vinieran en texto plano sin marcas de tiempo: se calculaba la duración del tema, se reservaba un 5% para intro y outro, y se distribuían las líneas linealmente en el tiempo restante.
  - Se dividió la pantalla del reproductor en dos modos: Ficha técnica (`viewMode === "info"`) y Letras Karaoke (`viewMode === "lyrics"`), con un botón de acceso *"Ver Letras con Animación Karaoke"*.
  - Se añadieron etiquetas visuales en la cabecera: *"LRC Sincronizado"* vs *"Interpolación Progresiva"*.
- **Problemas detectados:**
  - El usuario reportó: *"mientras suena la canción no se alumbran las letras que van sonando ni hay animación de ir bajando, nada... la última mejora tampoco sirvió"*.

---

## 4. 🔍 Auditoría Forense: ¿Por Qué Falló? (Causas Raíz Técnicas)

Tras un análisis exhaustivo del código fuente, se identificaron **7 fallos arquitectónicos y de implementación** que impidieron el funcionamiento del sistema:

---

### Fallo 1: La Brecha de Formato en ID3 (`USLT` vs `SYLT`)
* **Problema:** En el ecosistema MP3 existen dos marcos para letras:
  1. `USLT` (*Unsynchronised Lyrics/text transcription*): Texto plano sin marcas de tiempo, o texto LRC guardado como texto continuo.
  2. `SYLT` (*Synchronised Lyrics and Text*): Estructura binaria oficial de ID3v2 con codificación por eventos de tiempo y tipos de contenido.
* **Causa Raíz en Rust:** El backend utilizaba `tag.lyrics().next()` del crate `id3`. En la biblioteca `id3` de Rust, este método **únicamente extrae marcos `USLT`**. Si un archivo tiene letras sincronizadas grabadas por herramientas como MiniLyrics, Jaikoz o MusicBee en formato `SYLT`, el crate de Rust las ignora por completo y devuelve `None`.
* **Consecuencia:** Pistas con letras incrustadas perfectamente sincronizadas en `SYLT` eran tratadas por KumbiaTag como canciones sin letra.

---

### Fallo 2: Desconexión Crítica de UI (`viewMode === "info"` ocultaba la vista)
* **Problema:** En [`PlayerView.tsx`](file:///c:/Users/CACTU/Downloads/Proyectos/editor-etiquetas/src/features/player/PlayerView.tsx#L59), el estado inicial se configuró como:
  ```typescript
  const [viewMode, setViewMode] = useState<"info" | "lyrics">("info");
  ```
  Y el renderizado era mutuamente excluyente:
  ```tsx
  {viewMode === "info" ? (
     <div className="flex-1 flex flex-col justify-center max-w-4xl">
       {/* Cabecera, Título, Resumen de 3 temas, etc. */}
     </div>
  ) : (
     /* Solo aquí se renderizaban las letras y el contenedor de karaoke */
  )}
  ```
* **Consecuencia:** Cuando el usuario reproducía una canción y estaba en la pestaña Reproductor, **las letras ni siquiera existían en el DOM**. Para verlas, el usuario estaba obligado a descubrir y hacer clic en el botón secundario *"Ver Letras con Animación Karaoke"*. Para un usuario que espera que la letra acompañe la reproducción de forma natural (como en Spotify o Apple Music en escritorio), la pantalla parecía totalmente inerte.

---

### Fallo 3: Muestreo Lento e Irregular con `timeupdate` (HTML5 Audio)
* **Problema:** En [`usePlayerStore.ts`](file:///c:/Users/CACTU/Downloads/Proyectos/editor-etiquetas/src/stores/usePlayerStore.ts#L105):
  ```typescript
  audio.addEventListener("timeupdate", () => {
    const time = audio.currentTime;
    // Bucle de búsqueda de línea activa...
  });
  ```
* **Causa Raíz:** La especificación de HTML5 no garantiza una alta frecuencia para el evento `timeupdate`. En la práctica (y particularmente dentro del contenedor WebView2 de Windows), `timeupdate` se dispara únicamente **entre 3 y 4 veces por segundo (cada 250ms a 350ms)**, y con frecuencia se retrasa cuando la GPU o la CPU están ocupadas redibujando la interfaz.
* **Consecuencia:** La detección de la línea activa iba a tirones, saltándose estrofas cortas o activándolas con notable retraso respecto a la voz del cantante.

---

### Fallo 4: Conflicto de Scroll en Chromium (CSS `scroll-smooth` vs JS `behavior: "smooth"`)
* **Problema:** En `PlayerView.tsx`, el contenedor de letras tenía la clase Tailwind:
  ```tsx
  <div ref={lyricsContainerRef} className="flex-1 overflow-y-auto ... scroll-smooth">
  ```
  Y al mismo tiempo, el hook de scroll ejecutaba:
  ```typescript
  container.scrollTo({
    top: Math.max(0, targetScroll),
    behavior: "smooth",
  });
  ```
* **Causa Raíz:** En el motor de renderizado de Chromium (base de WebView2 en Windows), cuando un elemento tiene la directiva CSS `scroll-behavior: smooth` y se ejecuta simultáneamente `Element.scrollTo({ behavior: "smooth" })`, el motor genera una interrupción de animación (*scroll cancellation / animation lock*). Además, si `activeLyricIndex` cambia mientras la animación de scroll anterior aún no ha terminado su desplazamiento milimétrico, Chromium cancela la nueva orden de scroll de inmediato.
* **Consecuencia:** El contenedor de letras se quedaba estático y congelado, sin desplazarse jamás hacia abajo.

---

### Fallo 5: Asignación Inestable de `Refs` en el Ciclo de Render de React
* **Problema:** En el mapeo de líneas:
  ```tsx
  {lyrics.lines.map((line, idx) => {
    const isActive = idx === activeLyricIndex;
    return (
      <div
        key={`${line.time}-${idx}`}
        ref={isActive ? activeLyricRef : null}
      >
        {line.text}
      </div>
    );
  })}
  ```
* **Causa Raíz:** Al cambiar `activeLyricIndex` (por ejemplo de `1` a `2`):
  1. La línea 1 pasa de `isActive = true` a `false`. React limpia la referencia asignando `activeLyricRef.current = null`.
  2. La línea 2 pasa a `isActive = true`. React asigna `activeLyricRef.current = DOMElementLine2`.
  3. Sin embargo, en React 18, el efecto `useEffect` con dependencias `[activeLyricIndex, viewMode]` se ejecuta asíncronamente después del ciclo de layout y commit. Si el cálculo de coordenadas relativas se hace contra un elemento cuyo ref acaba de mutar o aún no ha completado el reflow de altura, `targetScroll` devuelve valores erráticos (0 o negativos).
* **Consecuencia:** La función `Math.max(0, targetScroll)` terminaba evaluando a `0`, obligando al scroll a permanecer arriba del todo.

---

### Fallo 6: Cobertura Inexistente en la API Remota (LRCLIB) para Cumbia Latina
* **Problema:** LRCLIB es una base de datos abierta colaborativa alimentada principalmente con música en inglés, pop anglosajón, K-Pop y éxitos globales de Billboard.
* **Realidad de KumbiaTag:** El catálogo del proyecto está compuesto por música tradicional peruana y latinoamericana (Chacalón y sus Ilusionistas, Grupo Guinda, Los Mirlos, Los Shapis, Rodolfo Aicardi, Cuarteto Continental).
* **Consecuencia:** El 99% de las consultas automáticas a `https://lrclib.net/api/get` o `/api/search` devolvieron respuestas vacías (`404 Not Found` o arreglos vacíos `[]`). Al no haber letra en la base de datos abierta ni archivo `.lrc` local, `lyrics` quedaba como `null`.

---

### Fallo 7: El Fracaso de la Interpolación Lineal para Letras Planas
* **Problema:** Cuando el archivo solo contenía letra en texto plano (sin marcas de tiempo), el sistema intentaba "adivinar" los tiempos dividiendo linealmente la duración del tema entre el número de líneas:
  ```typescript
  const step = vocalDuration / plainLines.length;
  line.time = intro + i * step;
  ```
* **Causa Raíz:** Las canciones de cumbia no tienen una estructura lineal predecible. Cuentan con introducciones de guitarra eléctrica de 30 a 50 segundos, solos instrumentales intermedios de teclado/guitarra de 1 minuto, coros repetitivos y secciones de animación (*"¡Y con ustedes... Grupo Guinda!"*).
* **Consecuencia:** La interpolación quedaba totalmente desfasada de la realidad desde el segundo 10. Las letras se "iluminaban" cuando el cantante aún no había empezado a cantar, o terminaban de avanzar cuando la canción iba apenas por la mitad.

---

## 5. 📂 Código Fuente Relevante Actual

Para facilitar la revisión por parte de otro modelo o desarrollador, a continuación se recopilan los archivos esenciales del sistema:

### A. Parser y Servicio LRCLIB (`src/services/lyricsService.ts`)
```typescript
export interface LyricLine {
  time: number; // segundos (-1 para no sincronizadas)
  text: string;
}

export interface LyricsResult {
  synced: boolean;
  lines: LyricLine[];
  raw: string;
}

export function parseLrc(content: string, trackDuration?: number): LyricsResult {
  if (!content || !content.trim()) {
    return { synced: false, lines: [], raw: "" };
  }

  const rawLines = content.split(/\r?\n/);
  const timedLines: LyricLine[] = [];
  const plainLines: string[] = [];
  const timeRegex = /\[(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.:,](\d{1,3}))?\]/g;
  let hasValidTimestamps = false;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const matches = Array.from(trimmed.matchAll(timeRegex));
    if (matches.length > 0) {
      hasValidTimestamps = true;
      const text = trimmed.replace(timeRegex, "").trim();

      for (const m of matches) {
        const hours = m[1] ? parseInt(m[1], 10) : 0;
        const minutes = parseInt(m[2], 10);
        const seconds = parseInt(m[3], 10);
        const millisStr = m[4] || "0";
        const millis = parseFloat(`0.${millisStr}`);
        const totalSeconds = hours * 3600 + minutes * 60 + seconds + millis;

        timedLines.push({
          time: totalSeconds,
          text: text || "♪",
        });
      }
    } else {
      if (!/^\[[a-zA-Z]{2,8}:/i.test(trimmed)) {
        plainLines.push(trimmed);
      }
    }
  }

  if (hasValidTimestamps && timedLines.length > 0) {
    timedLines.sort((a, b) => a.time - b.time);
    return { synced: true, lines: timedLines, raw: content };
  }

  // Fallback lineal (problemático)
  const dur = trackDuration && trackDuration > 0 ? trackDuration : 180;
  const intro = Math.min(8, dur * 0.05);
  const outro = Math.min(8, dur * 0.05);
  const vocalDuration = Math.max(1, dur - intro - outro);
  const step = plainLines.length > 0 ? vocalDuration / plainLines.length : 1;

  const fallbackLines: LyricLine[] = plainLines.map((text, i) => ({
    time: intro + i * step,
    text,
  }));

  return { synced: false, lines: fallbackLines, raw: content };
}
```

### B. Ciclo de Tiempo en Zustand (`src/stores/usePlayerStore.ts`)
```typescript
audio.addEventListener("timeupdate", () => {
  const time = audio.currentTime;
  const { lyrics } = get();

  let activeIdx = -1;
  if (lyrics && lyrics.lines.length > 0) {
    for (let i = 0; i < lyrics.lines.length; i++) {
      if (lyrics.lines[i].time <= time + 0.25) {
        activeIdx = i;
      } else {
        break;
      }
    }
  }

  set({
    currentTime: time,
    activeLyricIndex: activeIdx,
  });
});
```

### C. Auto-scroll en Componente (`src/features/player/PlayerView.tsx`)
```typescript
useEffect(() => {
  const container = lyricsContainerRef.current;
  const activeEl = activeLyricRef.current;
  if (container && activeEl) {
    const containerRect = container.getBoundingClientRect();
    const activeRect = activeEl.getBoundingClientRect();
    const relativeTop = activeRect.top - containerRect.top + container.scrollTop;
    const targetScroll = relativeTop - container.clientHeight / 2 + activeRect.height / 2;

    container.scrollTo({
      top: Math.max(0, targetScroll),
      behavior: "smooth",
    });
  }
}, [activeLyricIndex, viewMode]);
```

---

## 6. ❓ Preguntas de Consulta para el Próximo LLM / Arquitecto

Al presentarle este documento al siguiente modelo de lenguaje o especialista, plantearle las siguientes cuestiones clave:

1. **Sincronización y Clock de Audio:**
   - ¿Cómo sustituir el evento lento `timeupdate` de HTML5 Audio por un reloj basado en `requestAnimationFrame`, `AudioContext.currentTime` o Web Workers sin saturar el ciclo de renderizado de React?
2. **Arquitectura del Contenedor de Scroll:**
   - ¿Qué patrón de scrolling garantiza que la línea activa se desplace fluidamente en Chromium/WebView2 sin cancelaciones de animación ni tirones (por ejemplo, `translateY` en un contenedor con aceleración por hardware vs `scrollTo`)?
   - ¿Conviene utilizar librerías probadas como `react-lrc` o implementar un visualizador virtualizado basado en Canvas / WebGL?
3. **Manejo de Marcos ID3v2 en Rust:**
   - ¿Cómo extender el lector de Rust para soportar marcos binarios `SYLT` (Synchronised Lyrics) directamente desde los archivos locales MP3?
4. **Integración UI/UX con la Portada:**
   - En lugar de ocultar las letras detrás de una pestaña secundaria `viewMode === "lyrics"`, ¿cómo integrarlas en la vista principal junto a la carátula estática (por ejemplo, en un panel flotante transparente o panel derecho conmutado) manteniendo legibilidad y estilo vintage?
5. **Generación / Alineación de Letras con IA (Speech-to-Text):**
   - Dado que las APIs públicas no contienen canciones de cumbia peruana clásica, ¿es viable integrar un modelo local ligero como Whisper (vía ONNX o `whisper.cpp` en Rust) que genere las marcas de tiempo `.lrc` automáticamente a partir del audio?


---

## 7. ⚠️ Iteración 3: Implementación del Reloj Continuo (RAF) y el Problema de Rendimiento

### ¿Qué se implementó en la Iteración 3?
Siguiendo las recomendaciones del documento de arquitectura técnica (`docs/arquitectura_y_soluciones_para_karaoke_local_en_kumbiatag.md`), se llevaron a cabo los siguientes cambios:
1. **Soporte binario para tramas SYLT en Rust (`id3_adapter.rs`):** Se implementó la lectura de marcos oficiales `SYLT` en ID3v2 para convertir timestamps en milisegundos a líneas formateadas tipo LRC.
2. **Reloj de Alta Frecuencia (`startHighPrecisionClock`):** Se conectó un ciclo continuo de `requestAnimationFrame` (60 FPS a 120 FPS) que evaluaba el tiempo de reproducción con anticipación de 150ms y actualizaba una variable CSS en el elemento raíz (`--song-time`).
3. **Escenario Visual de Karaoke Acelerado (`KaraokeStage.tsx`):** Un componente dedicado con desplazamiento por GPU mediante `translateY`, escalado `scale-105`, filtros pesados de composición `backdrop-blur-xl`, sombras dinámicas de texto y modo estudio *Tap-to-Sync*.

### El Problema Crítico: Saturación de CPU, Lentitud Extrema y Congelamiento del PC
A pesar de la fluidez teórica de la animación, en el entorno real de **Tauri v2 + WebView2 sobre Windows**, esta arquitectura generó un impacto de rendimiento inaceptable:
* **Sobrecarga de CPU/GPU continua:** El bucle constante de `requestAnimationFrame` junto con la mutación periódica de estilos globales en el DOM (`document.documentElement.style.setProperty("--song-time", ...)`) y los filtros CSS de desenfoque (`backdrop-blur`) provocaron que los ventiladores del equipo se dispararan.
* **Experiencia de usuario deteriorada:** La aplicación se percibía "pesada", con tirones (*stuttering*), lenta al interactuar con otras secciones e incluso llegó a trabar el sistema operativo del usuario durante la reproducción prolongada.

### Conclusión y Decisión Definitiva
Se determinó **eliminar por completo el código, los relojes y los componentes de visualización de letras en tiempo real** de la aplicación activa. 

KumbiaTag es prioritariamente un editor de etiquetas y catalogador de audio ágil, veloz y profesional. Toda la lógica de reproducción vuelve a basarse exclusivamente en eventos estándar y ligeros del sistema operativo (0% de uso de CPU en reposo y consumo mínimo durante la reproducción).

La documentación, investigaciones previas y el archivo de arquitectura (`docs/arquitectura_y_soluciones_para_karaoke_local_en_kumbiatag.md`) quedan formalmente preservados en el repositorio para que, en caso de reintentar la funcionalidad en el futuro, se diseñe mediante un hilo independiente en Rust o mediante un lienzo desacoplado en WebGL/Canvas sin sobrecargar el hilo principal de la interfaz.
