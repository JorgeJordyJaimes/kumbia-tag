# Compañero Externo de Transcripción y Sincronización de Letras — Diseño

> **Fecha:** 2026-12-19 · **Estado:** propuesta para aprobación del propietario
> **Alcance:** herramienta acompañante fuera de la app (Python/CLI) que genera borradores `.lrc` para que el propietario los revise en el Estudio de Calibración de KumbiaTag.

## 1. Intención y por qué

La biblioteca tiene **6.865 pistas** (y sigue creciendo) de cumbia peruana, chicha y tropical de nicho: la letra casi nunca está en LRCLIB ni en otros servicios. Hoy el único camino es escribir la letra a mano y marcar cada verso en el Estudio de Calibración de KumbiaTag, tema por tema. Con 6.000+ archivos eso es inviable en la práctica.

El objetivo es convertir el trabajo manual de **escribir y marcar desde cero** en **revisar y corregir un borrador ya sincronizado**, aprovechando la RTX 3070 del propietario para hacer el trabajo pesado en lote y de noche.

El propietario eligió la **Opción A (compañero externo)** tras comparar tres enfoques:

| Opción | Qué es | Por qué no / por qué sí |
| :--- | :--- | :--- |
| **A. Compañero externo (elegida)** | Programa aparte que procesa carpetas en lote y escribe `.lrc` hermanos | Cero riesgo para la app, lo más rápido de construir, aprovecha la GPU sin inflar el instalador. KumbiaTag ya lee `.lrc` hermanos |
| B. Integrado en la app | Botón «Transcribir borrador» con `whisper.cpp` en Rust y modelo descargable | Más cómodo pero mucho más trabajo (runtime CUDA, modelo de ~3 GB, cola de lotes); se deja como posible fase 2 |
| C. Servicios en la nube | AssemblyAI/Deepgram/etc. | 6.000 temas ≈ 400–500 h subidas y cobradas por hora; rompe el carácter local de la app |

## 2. Cómo funciona hoy la app (punto de partida)

- El **Estudio de Calibración** trabaja con líneas de texto y marcas `[mm:ss.cc]` (LRC); guarda la letra en el tag (`USLT`/`SYLT` en ID3, equivalente en FLAC/MP4/WMA) y borra el `.lrc` hermano solo cuando se vacía la letra.
- Los adaptadores de lectura (`id3_adapter`, `flac_adapter`, `mp4_adapter`, `wma_adapter`) ya usan **`<audio>.lrc` hermano como respaldo** cuando el archivo no tiene letra incrustada.
- El parser `parseLrc` conserva el orden, acepta timestamps estándar y no estándar, y el estudio decide el modo: `Texto` sin letra, `Sincronizar` si es plana, `Ajuste fino` si ya tiene tiempos.
- La transcripción automática quedó **explícitamente fuera de alcance** del diseño del estudio.

## 3. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
1. Generar un borrador `.lrc` sincronizado por pista sin letra, en lote y reanudable, para miles de archivos.
2. Que el borrador se abra directamente en el Estudio de Calibración en modo **Ajuste fino** para corregir texto y tiempos.
3. Funcionar 100 % local y sin conexión una vez instaladas las dependencias y modelos.
4. No tocar nunca el audio ni sus tags.

**No-objetivos**
- Integrar la transcripción dentro de la app (fase 2 opcional).
- Traducir letras o separar voces para karaoke de dos pistas.
- Conseguir letras perfectas sin revisión humana.
- Una interfaz gráfica completa en esta fase (la CLI + un lanzador `.cmd`/`.ps1` basta).

**Anti-objetivos (señales de que salió mal)**
- Escribir en los archivos de audio o pisar letras existentes.
- Reproducir el mismo tema dos veces en cada reanudación o perder progreso al cortar la luz.
- Llenar el disco con temporales o voces separadas de 6.000 temas.
- Borradores con texto inventado en partes instrumentales.

## 4. Restricciones y entorno del propietario

- Windows 11, Python 3.12.10, FFmpeg 9.1, GPU NVIDIA RTX 3070 (8 GB), Ryzen 5 5600X (6c/12t), 32 GB RAM.
- Bibliotecas en discos externos (`E:\Musica\Cumbia Peruana`, `D:\Cumbia Peruana`); 6.865 pistas. Los FLAC de 96 kHz/24 bits pesan hasta 96 MB.
- La app instalada (v0.9.9) ya reproduce todos los formatos y lee `.lrc` hermanos.
- Importante: el **propietario ya tiene 42 sellos precargados** y usa etiquetas multivalor, pero para este trabajo lo relevante es que los nombres de archivo/carpeta son la única referencia de idioma (español) y temática (cumbia peruana).

## 5. Diseño del compañero (Opción A)

**Ubicación:** `tools/lyrics-companion/` dentro del repo (código versionado; entorno virtual, modelos y temporales ignorados por git). No forma parte del build de Tauri ni del instalador.

**Flujo de un lote**

1. El usuario ejecuta el lanzador indicando una carpeta (y opcionales) o el `.exe`/`.cmd` desde consola:
   `procesar_letras.cmd "E:\Musica\Cumbia Peruana\Sonido 2000 de Tarapoto"`
2. El compañero recorre la carpeta buscando audios (`.mp3 .flac .wav .m4a .wma .aiff .aif`) y decide qué hacer con cada uno:
   - **Omitir** si ya existe `<audio>.lrc` o si el archivo ya tiene letra incrustada (se detecta leyendo sus tags con `mutagen`, nunca escribiendo).
   - Si se fuerza (`--forzar`), se reprocesa.
3. Para cada pista pendiente:
   a. **Preparar audio:** decodificar con FFmpeg a WAV mono 16 kHz para el reconocimiento (temporal).
   b. **Separar voz (opcional, activado por defecto):** Demucs `htdemucs` (GPU) para aislar la voz de la música/ruido de vinilo; mejora la precisión en grabaciones antiguas. Temporal por pista, se borra al terminar.
   c. **Transcribir:** `faster-whisper` con modelo `large-v3` (CUDA, `compute_type=int8_float16` o `float16`), idioma `es`, VAD para saltar instrumentales, `condition_on_previous_text=False`, `beam_size=5`, y un `initial_prompt` breve con vocabulario del género (cumbia peruana, chicha, nombres propios frecuentes) para reducir errores ortográficos.
   d. **Alinear tiempos:** WhisperX con modelo de alineación español (`wav2vec2` español) para obtener marcas por palabra; agrupar palabras en líneas (por pausa y puntuación) y emitir una marca `[mm:ss.cc]` por línea. Si la alineación falla (audio raro, idioma mixto), usar las marcas por segmento de Whisper como respaldo.
   e. **Escribir `<audio>.lrc` hermano** (codificación UTF-8) con las líneas sincronizadas. **Nunca** se toca el audio ni los tags.
4. **Estado y reanudación:** un `estado.json` en `%LOCALAPPDATA%\KumbiaTag\lyrics-companion\` guarda por ruta + tamaño + fecha de modificación el resultado y si el `.lrc` fue creado por el compañero. Estados por pista (decisión del constructor): `hecho` (`.lrc` escrito), `sin_voz` (instrumental o sin voz detectable), `sin_texto` (hubo voz pero nada superó la confianza), `omitido_letra` (la pista ya tenía letra incrustada), `omitido_lrc` (ya existía un `.lrc` no creado por el compañero), `error` (con mensaje). Se registra además si el tiempo vino de alineación por palabra o del respaldo por segmento. El borrador **no** se marca dentro del `.lrc` (el contenido queda LRC limpio para la app); el estado del borrador y la propiedad viven en `estado.json` y en el reporte. Un corte o reinicio continúa donde quedó. Se escribe un reporte final (`reporte.json`/consola) con totales y errores.
5. **Temporales:** todo WAV/vocal separado/temporal vive en `%TEMP%` y se borra al terminar cada pista; nunca se acumulan en las carpetas de música.

**Opciones de la CLI (mínimas)**
- `--forzar`: reprocesa pistas ya registradas por el compañero (incluidos `sin_voz`/`sin_texto`) y sobrescribe **solo** los `.lrc` creados por él. Si encuentra un `.lrc` que no creó, lo omite y lo reporta como conflicto.
- `--sobrescribir`: permite además reemplazar un `.lrc` ajeno (uso explícito y consciente; por defecto nunca se pisa una letra existente).
- `--sin-separar` (saltar Demucs; más rápido, menos preciso), `--limite N` (probar lote pequeño), `--modelo` (por defecto `large-v3`), `--solo-listar` (enseñar qué haría sin procesar). Suficiente para el propietario y para automatizar.

**Integración con la app:** ninguna modificación obligatoria. Al abrir una pista con `.lrc` hermano, los adaptadores ya lo cargan como letra; el estudio abre en `Ajuste fino` y el propietario corrige texto y tiempos en las filas y guarda en el tag (la app escribe entonces `USLT/SYLT`). El `.lrc` hermano puede quedarse o borrarse cuando la app guarda; el flujo natural es revisar en la app y guardar.

**Instalación:** un script `instalar.ps1` crea el entorno virtual (Python 3.12), instala `torch` con CUDA 12.1, `faster-whisper`, `whisperx`, `demucs`, `mutagen`, y descarga los modelos en la primera ejecución. Comprueba FFmpeg y avisa si falta. Modelos: Whisper large-v3 (~3 GB) + alineación (~1 GB). Todo queda local.

## 6. Flujo de trabajo del propietario

1. Primera vez: ejecutar `instalar.ps1` (una vez; tarda según descarga de modelos).
2. **Fase 0 — prueba:** procesar un lote de ~10 pistas elegidas (incluyendo WAV/FLAC de *Sonido 2000*, MP3 viejos y FLAC 96/24) y medir tiempo por pista y calidad del borrador.
3. Revisar los borradores en KumbiaTag → Estudio, corregir y guardar.
4. Si el resultado convence: lanzar por carpetas/noches (por ejemplo `--limite` o toda la biblioteca); al día siguiente revisar los `.lrc` nuevos. Los archivos ya revisados/guardados se omiten por tener letra en el tag.
5. Reporte final con pendientes/errores.

## 7. Riesgos y mitigaciones

- **Alucinaciones de Whisper en coros/instrumentales:** VAD activado, `condition_on_previous_text=False`, descartar segmentos con baja confianza y marcar en el `.lrc` solo lo que pase umbral; siempre revisión humana antes de guardar en el tag.
- **Falsos positivos de letra existente:** detección con `mutagen` sobre tags reales; si falla, se omite por defecto y se reporta.
- **Fallo de alineación o mezcla de idiomas:** respaldo a timestamps de segmento; el archivo se marca como «borrador», no como definitivo.
- **Tiempo/almacenamiento:** procesado secuencial en GPU, limpieza por pista, reanudación; estimación inicial 10–30 s/pista (≈ 25–50 h para 6.000) a validar en la Fase 0.
- **Deriva autocontenida:** el compañero no depende de la app para funcionar, y la app no depende del compañero.

## 8. Lo que queda a criterio del constructor

- Elección exacta de librerías/versiones compatibles con Python 3.12 + CUDA 12.1 (faster-whisper, whisperx, demucs; si whisperx diera problemas de instalación en Windows, alinear con un método alternativo local: modelo wav2vec2 español con `transformers`/`torchaudio` o timestamps de segmento).
- Heurística fina de agrupación de palabras en líneas y de descarte de alucinaciones.
- Formato del reporte y nombres de archivos de estado adicionales.
- Detalles de empaquetado del lanzador `.cmd`/`.ps1`.

**Decisiones tomadas por el constructor tras la revisión (corregibles):**
- El borrador no se marca dentro del `.lrc`; la propiedad y el estado viven en `estado.json` y el reporte, para no ensuciar el LRC que consume la app.
- Propiedad del `.lrc`: `--forzar` solo reproduce/sobrescribe lo creado por el compañero; pisar un `.lrc` ajeno requiere `--sobrescribir` explícito.
- Sin texto aprovechable (instrumental o todo descartado) no se escribe `.lrc`; se registra `sin_voz`/`sin_texto` para que la pista no quede omitida para siempre y vuelva a intentarse con `--forzar`.
- Se retira `--notas` del borrador original (era un residuo); las opciones quedan en la lista del §5.

## 9. Criterios de aceptación de la Fase 0 (prueba)

1. Procesa 10 pistas reales sin errores y sin modificar ningún audio ni tag.
2. Genera un `.lrc` por pista en UTF-8, con líneas y tiempos que KumbiaTag abre en `Ajuste fino`.
3. Medición registrada: tiempo por pista y calidad aproximada del texto (muestra revisada por el propietario).
4. Reanudación: cortar y relanzar continúa sin repetir lo hecho.
5. El `.lrc` borrador no pisa letras existentes (se omite la pista).
