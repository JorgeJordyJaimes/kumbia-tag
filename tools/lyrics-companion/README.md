# Compañero de Transcripción de Letras - KumbiaTag

> ⛔ **DESCARTADO (2026-12-19).** El propietario probó los borradores y decidió no usar esta función: corregir los errores cuesta casi lo mismo que escribir la letra a mano. El código se conserva como referencia histórica; no se mantiene. Los 103 `.lrc` que se generaron en la biblioteca y el estado local fueron eliminados. Ver `DEC-069`.

Herramienta externa (Python/CLI) que recorre una carpeta de música y genera **borradores `.lrc` sincronizados** para las pistas que aún no tienen letra. El propietario los revisa y corrige después en el **Estudio de Calibración** de KumbiaTag.

- Vive solo en `tools/lyrics-companion/`; no forma parte del build de Tauri ni del instalador.
- **Nunca modifica el audio ni sus etiquetas**: solo lee los tags con `mutagen` para omitir pistas que ya tengan letra y escribe el `.lrc` hermano (`<audio>.lrc`) en UTF-8.
- Todo el trabajo pesado corre en local (GPU si hay CUDA): Demucs separa la voz y `faster-whisper` transcribe en español con vocabulario de cumbia peruana.

## Instalación

Requisitos: Windows, Python 3.10 o superior (recomendado 3.12), FFmpeg en el `PATH` y, para usar GPU, una tarjeta NVIDIA compatible con CUDA 12.8 con drivers actualizados (probado con RTX 3070 y driver 621.47).

```powershell
cd tools\lyrics-companion
powershell -ExecutionPolicy Bypass -File .\instalar.ps1
```

El instalador:

1. Comprueba que `python --version` sea 3.10+ y que `ffmpeg -version` funcione (si falta FFmpeg indica cómo instalarlo).
2. Crea el entorno virtual `.venv` si no existe.
3. Instala `requirements.txt` (PyTorch 2.11.0 CUDA 12.8 y torchaudio fijados, Demucs, faster-whisper con `av` 18.1.1 compatible, mutagen y pytest).
4. Ejecuta un chequeo de `torch.cuda.is_available()` y avisa en español si solo hay CPU.

La primera ejecución real descarga los modelos de Whisper (`large-v3`, ~3 GB) y Demucs; se guardan en caché local y luego funciona sin conexión.

## Uso

```powershell
.\procesar_letras.cmd "E:\Musica\Cumbia Peruana\Sonido 2000 de Tarapoto"
```

Primero conviene ver qué haría sin tocar nada:

```powershell
.\procesar_letras.cmd "E:\Musica\Cumbia Peruana" --solo-listar --limite 10
```

Al terminar se imprime un resumen en español con el conteo por estado (por ejemplo `Resumen: 10 pista(s) — hecho: 7, omitido_letra: 2, sin_voz: 1`).

El estado se guarda en `%LOCALAPPDATA%\KumbiaTag\lyrics-companion\estado.json` (la variable `KUMBIA_COMPANION_STATE_DIR` permite cambiarlo). Los temporales (WAV 16 kHz y voz separada) viven en `%TEMP%` y se borran al terminar cada pista. Si se corta el proceso, al relanzar continúa donde quedó sin repetir lo ya hecho.

### Opciones

| Opción | Qué hace |
| :--- | :--- |
| `carpeta` | Carpeta raíz que se recorre recursivamente buscando audios (`.mp3 .flac .wav .m4a .mp4 .aac .wma .asf .aiff .aif`). |
| `--solo-listar` | Enseña qué haría con cada pista (`procesar` u omisión) sin procesar ni escribir nada. |
| `--forzar` | Reprocesa pistas ya registradas (incluidas `sin_voz`, `sin_texto`, `error` y borradores propios borrados) y sobrescribe **solo** los `.lrc` creados por el compañero. Un `.lrc` ajeno se omite y se reporta. |
| `--sobrescribir` | Permite además reemplazar un `.lrc` que no creó el compañero (uso explícito y consciente). |
| `--sin-separar` | Salta Demucs: más rápido, menos preciso en grabaciones con música fuerte o ruido. |
| `--sin-vad` | Desactiva el filtro VAD de Whisper y transcribe todo el audio. Por defecto el VAD está activo pero **relajado** (`threshold: 0.3`, `min_silence_duration_ms: 500`) para no descartar pasajes cantados; `--sin-vad` es más lento y puede alucinar en tramos instrumentales. |
| `--limite N` | Procesa como máximo las primeras N pistas encontradas (útil para pruebas). |
| `--modelo M` | Modelo de Whisper (por defecto `large-v3`; por ejemplo `medium` para pruebas rápidas). |

### VAD, tiempos máximos y separación fallida

- El VAD de Silero (`faster-whisper`) está ajustado para habla y con sus valores por defecto descarta canto. El compañero usa por defecto el VAD relajado definido en `companion/config.py` (`VAD_ENABLED`, `VAD_PARAMETERS`); `--sin-vad` lo desactiva por completo para toda la pasada.
- FFmpeg y Demucs tienen tiempos máximos configurables en `companion/config.py`: `FFMPEG_TIMEOUT_SECONDS = 600` y `DEMUCS_TIMEOUT_SECONDS = 3600`. Si se agotan, la pista se registra como `error` con un mensaje en español.
- Si Demucs falla en una pista, se transcribe el audio original sin separar, el `Result` y `estado.json` guardan el detalle (`separación fallida (...)`) y el resumen lo avisa. Si fallan **3 pistas procesadas seguidas** (constante `MAX_CONSECUTIVE_SEPARATION_FAILURES`), el lote se aborta con un error claro para no generar borradores sin separar durante toda la noche; usa `--sin-separar` si quiere asumirlo.
- El estado se escribe de forma atómica con `fsync` y se protege con un bloqueo exclusivo `<estado>.lock`: dos instancias simultáneas sobre el mismo estado no pueden correr y la segunda recibe un error claro. Si `estado.json` está corrupto o no es UTF-8 válido, se renombra a `estado.json.corrupt-<marca>` y se detiene con un error en español en lugar de perderlo en silencio.
- La propiedad del `.lrc` creado por el compañero se conserva aunque KumbiaTag regrabe el audio y cambien tamaño/fecha (el estado busca la última entrada por ruta). Un borrador propio borrado (por ejemplo al vaciar la letra en KumbiaTag) se omite como `hecho` en las pasadas normales y solo se regenera con `--forzar`.
- **Endurecimiento previo al lote:** el `.lrc` se escribe de forma atómica (temporal + reemplazo, sin borradores a medias); al arrancar un lote se barren los temporales `kt-letras-*` con más de 6 h (`ORPHAN_WORK_AGE_SECONDS`) que dejara un cierre brusco; si dos audios comparten nombre base con distinta extensión (`Tema.flac` y `Tema.mp3`), el segundo se reporta `omitido_lrc` con el aviso «ya cubierto por `Tema.lrc`»; un estado antiguo `omitido_letra` deja de bloquear si el audio se regrabó sin letra en el tag; y `requirements.txt` fija las versiones usadas en la Fase 0 (torch/torchaudio 2.11.0+cu128, demucs 4.1.0, faster-whisper 1.2.1, av 18.1.1, mutagen 1.48.1, pytest 9.2.0).

### Estados por pista

| Estado | Significado |
| :--- | :--- |
| `hecho` | Se escribió el `.lrc` hermano con líneas sincronizadas. Si el `.lrc` propio desaparece, la pista se omite como `hecho` hasta `--forzar`. |
| `sin_voz` | No se detectó voz aprovechable (posible instrumental). No se escribe `.lrc`. |
| `sin_texto` | Hubo voz pero ningún segmento superó los umbrales de confianza. No se escribe `.lrc`. |
| `omitido_letra` | El audio ya tiene letra incrustada en sus etiquetas. |
| `omitido_lrc` | Ya existía un `.lrc` que no creó el compañero (no se pisa salvo `--sobrescribir`). |
| `error` | Falló el procesamiento; el mensaje queda registrado en `estado.json`. |

Además se registra si los tiempos vinieron de la alineación por palabra (`word`) o del respaldo por segmento (`segment`). El `.lrc` se escribe limpio (sin marcas de borrador): la propiedad y el estado viven en `estado.json`.

## Revisión en el Estudio de Calibración

1. Abre KumbiaTag y carga la biblioteca. Las pistas con `.lrc` hermano lo muestran automáticamente como letra.
2. Entra al **Estudio de Calibración**: si el borrador ya trae tiempos, se abre en modo **Ajuste fino**; corrige el texto y ajusta las marcas por verso.
3. Guarda en el tag (`USLT`/`SYLT` y equivalentes). Desde ese momento la pista tiene letra incrustada y el compañero la omitirá (`omitido_letra`) en próximas pasadas.
4. El `.lrc` hermano puede quedarse o borrarse tras guardar en el tag; la app solo lo elimina cuando la letra se vacía.

## Criterios de la Fase 0 (prueba)

Antes de lanzar la biblioteca completa (6.865 pistas), validar con un lote de ~10 pistas elegidas (incluyendo WAV/FLAC de *Sonido 2000*, MP3 viejos y FLAC 96/24):

1. Procesa 10 pistas reales sin errores y sin modificar ningún audio ni tag.
2. Genera un `.lrc` por pista en UTF-8, con líneas y tiempos que KumbiaTag abre en **Ajuste fino**.
3. Se registra el tiempo por pista y una calidad aproximada del texto (muestra revisada por el propietario).
4. Reanudación: cortar y relanzar continúa sin repetir lo ya hecho.
5. El `.lrc` borrador no pisa letras existentes (la pista se omite).

Si el resultado convence, lanzar por carpetas o de noche (con `--limite` o la biblioteca entera) y revisar los `.lrc` nuevos al día siguiente.

## Pruebas de desarrollo

```powershell
.\.venv\Scripts\python.exe -m pytest tests -q
```

## Resultado de la Fase 0

**Fecha:** 2026-12-19. **Equipo:** Windows, Ryzen 5 5600X, 32 GB RAM, NVIDIA RTX 3070 8 GB (driver 621.47), Python 3.12.10, FFmpeg 9.1, PyTorch 2.11.0+cu128, torchaudio 2.11.0+cu128, Demucs 4.1.0 (`htdemucs`), faster-whisper 1.2.1 (CTranslate2 4.9.4, `large-v3` en `float16` sobre CUDA), `av` 18.1.1, mutagen 1.48.1.

### Ajustes necesarios para que la instalación y la transcripción funcionaran

- `requirements.txt` tenía `--extra-index-url .../cu121` sin fijar versiones: pip resolvía `torch 2.16.0+cpu` desde PyPI porque el índice `cu121` ya no publica versiones recientes para Windows (`torch.cuda.is_available()` daba `False`). Se fijaron `torch==2.11.0+cu128` y `torchaudio==2.11.0+cu128` con el índice `cu128` (el `instalar.ps1` y este README ahora piden CUDA 12.8).
- `faster-whisper 1.2.1` con `av 19.1.0` fallaba al transcribir (`open() got an unexpected keyword argument 'metadata_errors'`). Se fijó `av==18.1.1`.
- En Windows, CTranslate2 no encontraba `cublas64_12.dll`/`cublasLt64_12.dll` (que sí vienen dentro de `torch/lib`). `companion/transcribe.py` ahora registra `torch/lib` en `PATH` y con `os.add_dll_directory` antes de cargar `WhisperModel`.
- Descarga previa única de modelos: `large-v3` (~60 s) y `htdemucs` (~4 s); quedan en caché local. Las 40 pruebas unitarias siguen pasando (`40 passed`).

### Lote de 10 pistas reales

Copias en `%TEMP%\opencode\fase0-letras` (origen en `E:\Musica\Cumbia Peruana`, sin tocar E:). Comando: `.\procesar_letras.cmd "<carpeta>" --limite 10`. Tiempo total **138,6 s** (media ≈ 13,9 s/pista; la primera incluye la carga inicial del modelo). Las 10 terminaron en `hecho`, con alineación por palabra (`word`) y `created_by_companion: true` en `estado.json`.

| # | Pista | Formato | Duración | Tamaño | Tiempo | Líneas | Calidad observada (1.ª pasada) |
| :-: | :--- | :--- | --: | --: | --: | --: | :--- |
| 1 | A1 - Buena mujer.flac | FLAC 44,1 kHz/16 | 142,97 s | 16,3 MB | 17,1 s | 13 | Versos y coros reconocibles; huecos largos (00:56–01:49 casi vacío) y algunas frases salen cortadas. |
| 2 | A1 - Ladrón de amor.mp3 | MP3 44,1 kHz | 189,64 s | 7,4 MB | 15,2 s | 23 | Borrador aprovechable y bastante completo; errores puntuales («Piuga» por «Piura», «Saruvilla»). |
| 3 | A2 - Hermosa serranita.flac | FLAC 44,1 kHz/16 | 158,78 s | 17,8 MB | 13,2 s | 19 | Estribillo y versos correctos; mezcla presentaciones del grupo («sonido mil»). |
| 4 | A2 - Lamento chacarero.flac | FLAC 96 kHz/24 | 183,44 s | 67,9 MB | 12,1 s | 12 | Muy disperso: mayoría de anuncios/presentación y huecos amplios; parece tema con mucho instrumental. |
| 5 | A2 - Las muchachas.flac | FLAC 44,1 kHz/16 | 161,60 s | 19,5 MB | 13,9 s | 23 | Buen resultado; letra casi completa con errores menores («mucasitas»). |
| 6 | A3 - Llorando se fue.mp3 | MP3 44,1 kHz | 245,84 s | 9,6 MB | 19,0 s | 24 | Buen borrador; algunos pasajes confusos y muletillas inventadas. |
| 7 | A5 - Muchachita.flac | FLAC 96 kHz/24 | 145,83 s | 55,0 MB | 9,6 s | 4 | Solo captura al locutor; el tema es casi instrumental o el VAD descarta el canto. |
| 8 | A6 - Fiesta en la selva.wav | WAV 44,1 kHz/16 | 186,02 s | 31,5 MB | 10,4 s | 3 | Igual que la anterior: solo la presentación del tema. |
| 9 | B1 - Solo a ti.flac | FLAC 96 kHz/24 | 168,31 s | 63,6 MB | 12,8 s | 12 | Incompleto: faltan versos enteros (00:11–00:52); ver diagnóstico. |
| 10 | B5 - Un amor sin olvido.wav | WAV 44,1 kHz/16 | 200,63 s | 34,0 MB | 14,8 s | 13 | Huecos amplios entre estrofas y tramos finales perdidos. |

Notas de calidad:

- Los `.lrc` son UTF-8 válido, una línea por verso con `[mm:ss.cc]`, tiempos crecientes y dentro de la duración. El mejor material son los MP3 y los FLAC 44,1/16 (borradores con la mayoría de la letra y buenos tiempos, con errores fonéticos propios de la transcripción automática). En los FLAC 96/24 y WAV antiguos de Sonido 2000 la cobertura es claramente irregular y varios `.lrc` sirven solo como esqueleto.
- **Causa técnica principal de las letras incompletas:** `vad_filter=True` de `faster-whisper` (Silero VAD está pensado para habla y descarta canto con música). Diagnóstico sobre la voz separada por Demucs: en *Solo a ti* el VAD devolvió 7 segmentos frente a 24 sin VAD (desaparecía el tramo cantado de 00:26–00:52); en *Muchachita*, 1 frente a 7; en *Fiesta en la selva*, 1 segmento. En temas casi instrumentales (Muchachita, Fiesta en la selva) incluso sin VAD hay pocos segmentos vocales. No se cambió este comportamiento en la Fase 0: antes de lanzar la biblioteca completa conviene desactivar o relajar el VAD y revisar los umbrales de confianza.
- La transcripción no es 100 % determinista: las pasadas con `--forzar` variaron el número de líneas en algunas pistas (*Buena mujer* 13→17, *Llorando se fue* 24→38, *Las muchachas* 23→29, *Solo a ti* 12→17).
- En un intento previo con otros candidatos (2 MP3 de *Agrupación 2000*, 1 FLAC de *Mensaje de Amor* y 1 WAV de *Fiesta en la Selva*) la regla de letra incrustada funcionó sobre archivos reales: las 4 pistas se reportaron `omitido_letra` porque traían `USLT` o `lyrics` en sus etiquetas. Se sustituyeron por pistas sin letra para probar el procesamiento completo.
- **Integridad:** el SHA-256 de las 10 copias (322,6 MB) es idéntico antes y después de todas las pasadas y coincide con el de los originales en E:. Tras cada pista, `%TEMP%\lyrics-companion-work` quedó sin subcarpetas ni archivos temporales (solo persiste la carpeta contenedora vacía).
- **Compatibilidad con KumbiaTag:** la app no se pudo abrir en modo gráfico en esta sesión; la compatibilidad de contenido se comprobó con el parser real `parseLrc` de `src/services/lyricsService.ts` en una prueba temporal de Vitest: los 9 `.lrc` propios se leen como `synced: true` y con el mismo número de líneas que el archivo. El parser Rust `parse_lrc` usa la misma expresión para `[mm:ss.cc]`. Queda pendiente la comprobación visual en el Estudio de Calibración (modo *Ajuste fino*).

### A/B de VAD tras la corrección (3 pistas representativas)

Se repitió una comparación rápida sobre copias temporales en `%TEMP%\opencode\ab-vad-check` (sin tocar `E:\` ni los `.lrc` de la muestra original), con el modelo `large-v3` precargado y la misma voz separada por Demucs para los tres modos: **VAD clásico** (`vad_filter=True` con valores por defecto de Silero), **VAD relajado** (nuevo valor por defecto: `threshold: 0.3`, `min_silence_duration_ms: 500`) y **`--sin-vad`** (`vad_filter=False`). La preparación compartida (Demucs + FFmpeg) tardó 12,33 s en *Solo a ti*, 10,26 s en *Ladrón de amor* y 10,72 s en *Un amor sin olvido*; los tiempos de la tabla son solo de transcripción (dos repeticiones por modo).

| Pista | Preparación | VAD clásico (seg / líneas / tiempo) | VAD relajado por defecto (seg / líneas / tiempo) | `--sin-vad` (seg / líneas / tiempo) |
| :--- | --: | :--- | :--- | :--- |
| B1 - Solo a ti.flac (FLAC 96/24) | 12,3 s | 9 / 16 / 3,7–5,4 s | **16 / 27 / 4,6–4,9 s** | 22 / 24 / 15,9 s y 10 / 12 / 18,2 s |
| A1 - Ladrón de amor.mp3 (MP3) | 10,3 s | **15 / 23 / 5,2–5,4 s** | 7 / 14 / 5,5–5,8 s | 10 / 11 / 6,3–6,5 s |
| B5 - Un amor sin olvido.wav (WAV) | 10,7 s | 12 / 21 / 4,5–4,7 s | 5 / 18 / 4,5–4,7 s | 9 / 18 / 4,5–4,6 s |

Lectura: el VAD relajado recupera pasajes cantados en *Solo a ti* (16 segmentos y 27 líneas frente a 9/16 del VAD clásico) con un coste de tiempo casi nulo, pero en *Ladrón de amor* produjo menos líneas (14 frente a 23) y en el WAV redujo los segmentos manteniendo 18 líneas. `--sin-vad` fue claramente más lento e inestable en *Solo a ti* (dos pasadas con 24 y 12 líneas en 16–18 s) y no mejoró a los otros dos. La transcripción sigue siendo no determinista entre configuraciones; conviene comparar `--sin-vad` en las FLAC 96/24 y WAV antiguas antes del lote masivo. Pruebas del proyecto tras la corrección: **64 passed** (`pytest tests -q`).

### Reanudación y protección

- **Reanudación:** repetir el mismo comando (`--limite 10`) terminó en 0,21 s, reportó las 10 como `hecho` (estado guardado, sin reprocesar) y no cambió la fecha ni el hash de ningún `.lrc`.
- **`--forzar --limite 2`:** reprocesó solo las 2 primeras (*Buena mujer* y *Ladrón de amor*) en 41,45 s (21,9 s + 18,9 s, incluida la carga del modelo); solo esos 2 `.lrc` cambiaron de fecha y los otros 8 quedaron intactos.
- **`.lrc` ajeno:** en la pista 10 (*B5 - Un amor sin olvido.wav*) se simuló un `.lrc` externo preexistente (sin entrada en `estado.json`) con el contenido `[00:01.00]LETRA AJENA DE PRUEBA`. Al ejecutar `--forzar --limite 10`, la pista se reportó `omitido_lrc` (`Resumen: 10 pista(s) — hecho: 9, omitido_lrc: 1`, 154,47 s) y el archivo ajeno quedó intacto (mismo SHA-256 y misma fecha). Nota: la propiedad se guarda solo en `estado.json`; si se reemplaza a mano un `.lrc` que ya generó el compañero sin borrar su estado, `--forzar` lo considera propio y lo sobrescribe.

### Conclusión

La instalación, el pipeline, la integridad del audio, el estado reanudable, la protección de `.lrc` ajenos y la compatibilidad de formato con KumbiaTag quedan verificados en esta máquina. La calidad del borrador es aprovechable en MP3 y FLAC 44,1/16, pero **no es suficiente todavía para lanzar la biblioteca completa**: en varias pistas antiguas FLAC 96/24 y WAV faltan secciones cantadas. La corrección posterior ya permite ajustar el VAD (`--sin-vad`) y usa por defecto un VAD relajado que recupera pasajes en *Solo a ti* (27 líneas frente a 16); además el estado bloquea instancias concurrentes y se recupera de archivos corruptos, los borradores propios borrados ya no reaparecen sin `--forzar` y los fallos de Demucs quedan registrados con aborto tras 3 pistas seguidas sin separación. Como el A/B mostró resultados desiguales entre pistas y `--sin-vad` es más lento e inestable, conviene repetir una muestra con `--sin-vad` en las pistas antiguas y revisar los umbrales de confianza antes del lote masivo; a ~14 s/pista, las 6.865 pistas tardarían ≈ 27 h en este equipo.
