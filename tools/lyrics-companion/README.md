# Compañero de Transcripción de Letras — KumbiaTag

Herramienta externa (Python/CLI) que recorre una carpeta de música y genera **borradores `.lrc` sincronizados** para las pistas que aún no tienen letra. El propietario los revisa y corrige después en el **Estudio de Calibración** de KumbiaTag.

- Vive solo en `tools/lyrics-companion/`; no forma parte del build de Tauri ni del instalador.
- **Nunca modifica el audio ni sus etiquetas**: solo lee los tags con `mutagen` para omitir pistas que ya tengan letra y escribe el `.lrc` hermano (`<audio>.lrc`) en UTF-8.
- Todo el trabajo pesado corre en local (GPU si hay CUDA): Demucs separa la voz y `faster-whisper` transcribe en español con vocabulario de cumbia peruana.

## Instalación

Requisitos: Windows, Python 3.10 o superior (recomendado 3.12), FFmpeg en el `PATH` y, para usar GPU, una tarjeta NVIDIA compatible con CUDA 12.1 con drivers actualizados.

```powershell
cd tools\lyrics-companion
powershell -ExecutionPolicy Bypass -File .\instalar.ps1
```

El instalador:

1. Comprueba que `python --version` sea 3.10+ y que `ffmpeg -version` funcione (si falta FFmpeg indica cómo instalarlo).
2. Crea el entorno virtual `.venv` si no existe.
3. Instala `requirements.txt` (PyTorch CUDA 12.1, torchaudio, Demucs, faster-whisper, mutagen y pytest).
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
| `--forzar` | Reprocesa pistas ya registradas (incluidas `sin_voz`, `sin_texto` y `error`) y sobrescribe **solo** los `.lrc` creados por el compañero. Un `.lrc` ajeno se omite y se reporta. |
| `--sobrescribir` | Permite además reemplazar un `.lrc` que no creó el compañero (uso explícito y consciente). |
| `--sin-separar` | Salta Demucs: más rápido, menos preciso en grabaciones con música fuerte o ruido. |
| `--limite N` | Procesa como máximo las primeras N pistas encontradas (útil para pruebas). |
| `--modelo M` | Modelo de Whisper (por defecto `large-v3`; por ejemplo `medium` para pruebas rápidas). |

### Estados por pista

| Estado | Significado |
| :--- | :--- |
| `hecho` | Se escribió el `.lrc` hermano con líneas sincronizadas. |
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
