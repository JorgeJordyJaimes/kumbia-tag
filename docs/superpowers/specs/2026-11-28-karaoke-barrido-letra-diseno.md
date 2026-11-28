# Barrido Progresivo de la Letra en Karaoke

> **Fecha:** 2026-11-28
> **Estado:** APROBADO · IMPLEMENTADO
> **Alcance:** estilo alternativo de animación del verso activo en el karaoke. No cambia la sincronización, la calibración ni el formato de las letras.

## 1. Intención

Hoy el karaoke ilumina **toda la línea activa** de golpe: color de acento, negrita y un ligero aumento de escala. El propietario quiere una alternativa donde la letra **se vaya pintando de izquierda a derecha** mientras se canta, sin resaltar la línea completa.

El resaltado actual se conserva como estilo predeterminado. El barrido es un **modo alternativo** que se elige en los ajustes de karaoke y se puede alternar desde el escenario.

## 2. Objetivos

1. Añadir un estilo de letra `wipe` (barrido) junto al actual `highlight` (resaltado).
2. El verso activo se pinta de izquierda a derecha, sincronizado con el tiempo real del audio.
3. La preferencia se guarda entre sesiones, como el color de letra y la paleta.
4. El estilo se puede cambiar desde los ajustes del Reproductor y con un botón rápido en el escenario.
5. Sin re-render de React por fotograma.

## 3. No objetivos

- Timestamps por palabra o por sílaba; el formato sigue siendo por línea.
- Cambiar la calibración, el editor de letras o el formato LRC.
- Animar líneas pasadas o futuras.
- Sustituir el resaltado actual como predeterminado.

## 4. Restricciones

- React 18 + Zustand + Tauri; sin dependencias nuevas.
- `currentTime` cambia con `timeupdate` (≈4 Hz); la animación debe interpolar entre eventos.
- El barrido no debe provocar re-renders del escenario: se escribe directamente al DOM.
- Debe respetar `prefers-reduced-motion`.
- Una línea puede ocupar varias filas en pantallas estrechas; el relleno debe seguir el orden de lectura, no un único frente horizontal sobre todo el bloque.

## 5. Enfoques considerados

### A. Animación CSS con duración fija
Calcular la duración al montar el verso y animar `clip-path` con `@keyframes`. Muy barato, pero se desincroniza al pausar, al buscar dentro de la misma línea y al cambiar la velocidad de reproducción.

### B. Barrido por `requestAnimationFrame` con anclaje al reloj de audio
Un componente aislado lee `usePlayerStore.getState().currentTime`, interpola con `performance.now()` como ya hacen `KaraokeNote` e `InstrumentalTimeline`, y escribe el recorte en el DOM. Se reancla con cada `timeupdate`, pausa y seek. **Elegido.**

### C. Timestamps por palabra
El efecto sería exacto, pero exige ampliar el modelo de letras, los parsers y la calibración. Fuera de alcance.

## 6. Diseño

### 6.1 Preferencia
- `KaraokeLyricStyle = "highlight" | "wipe"`.
- Clave `localStorage`: `kumbia_karaoke_lyric_style`; predeterminado `highlight`.
- Estado y acción en `useSettingsStore` (`karaokeLyricStyle`, `setKaraokeLyricStyle`).

### 6.2 Fin de cada verso
`KaraokeStage` calcula `lineEndInfos` con `getLineEndInfos`: si el verso tiene un ancla de tiempo inmediatamente después, esa ancla es su fin manual; si no, el fin es el inicio de la siguiente línea menos `LINE_END_MARGIN` (20 ms). El último verso usa la duración de la pista y, como reserva, `MAX_WIPE_SECONDS = 10`. El detalle vive en [la spec del fin de línea](./2026-11-28-karaoke-fin-de-linea-diseno.md).

### 6.3 Progreso
`getWipeProgress(time, start, end)` devuelve `0..1`:
- `time <= start` → `0`.
- `time >= fin` → `1`.
- El fin se respeta tal cual, por largo que sea el silencio; el tope de 10 s solo actúa cuando no hay fin ni duración.

### 6.4 Relleno por palabra
`splitWipeSegments(text)` divide el texto en palabras y espacios con sus índices de carácter. Para cada palabra, `getSegmentFill(progress, segmento, total)` calcula qué fracción de esa palabra está pintada. Así una línea partida en dos filas se pinta en orden de lectura.

### 6.5 Render
`LyricWipeText` dibuja dos capas del mismo texto:
- base: texto pendiente en gris atenuado;
- encima: texto pintado con el color elegido, recortado por palabra con `clip-path: inset(0 N% 0 0)`.

La capa superior lleva `aria-hidden`; la inferior conserva el texto accesible. El bucle rAF solo se monta en el verso activo y escribe `clipPath` por palabra.

### 6.6 Integración
- `LyricRow` recibe `endTime` y `lyricStyle`; usa el barrido solo si está activo, sincronizado y con tiempo válido.
- `StanzaView` y `StanzaLyricsView` propagan `lineEndTimes` y `lyricStyle`.
- Modo edición y grabación conservan su render actual.

### 6.7 Controles
- Ajustes del Reproductor: bloque **Animación de la Letra** con dos opciones, Resaltado y Barrido.
- Escenario: botón rápido en la barra flotante que alterna ambos estilos y muestra el activo.

### 6.8 Accesibilidad y movimiento reducido
Con `prefers-reduced-motion: reduce`, el verso activo se pinta completo de inmediato, sin bucle de animación.

## 7. Decisiones del constructor

- El tope de 10 s queda solo como reserva del último verso sin duración; no recorta silencios intermedios.
- El texto pendiente usa gris neutro, no una versión translúcida del acento, para que el contraste no dependa del color elegido.
- El resplandor del verso activo se mantiene en el contenedor; no se intenta que siga el borde del barrido.

## 8. Pruebas

- `splitWipeSegments` conserva índices y separa espacios.
- `getWipeProgress` recorta antes, durante y después, y usa el tope solo como reserva.
- `getLineEndInfos` resuelve fin manual, automático y por duración.
- `getSegmentFill` devuelve 0, fracción y 1 según el avance.
- Verificación manual del barrido en reproducción, pausa, seek y línea partida en dos filas.
