# Compañero de Transcripción de Letras — Plan de Implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir una herramienta Python externa en `tools/lyrics-companion/` que recorra carpetas de audio y genere borradores `.lrc` sincronizados (Demucs + faster-whisper) para revisarlos en el Estudio de Calibración de KumbiaTag.

**Architecture:** Paquete Python `companion` con módulos puros y testeables (formato LRC, estado JSON, descubrimiento/reglas de omisión, conversión de segmentos, pipeline con dependencias inyectables) y dos envoltorios finos sobre procesos externos (FFmpeg/Demucs y faster-whisper). La app no se modifica: ya lee `<audio>.lrc` hermano.

**Tech Stack:** Python 3.12, pytest, mutagen, FFmpeg, Demucs (torch CUDA 12.1), faster-whisper `large-v3`.

**Spec:** `docs/superpowers/specs/2026-12-19-companion-transcripcion-letras-diseno.md`

## Global Constraints

- Todo vive en `tools/lyrics-companion/`; no se toca código de la app ni el instalador.
- El compañero **nunca** modifica archivos de audio ni sus tags; solo escribe `<audio>.lrc` (UTF-8) y el estado.
- Un `.lrc` existente que el compañero no creó **nunca** se sobrescribe salvo con `--sobrescribir` explícito.
- Las pistas con letra incrustada en tags se omiten siempre (`omitido_letra`).
- Sin texto aprovechable no se escribe `.lrc`: estados `sin_voz` (instrumental/sin voz) o `sin_texto` (voz sin texto de confianza).
- Estados válidos: `hecho`, `sin_voz`, `sin_texto`, `omitido_letra`, `omitido_lrc`, `error`.
- Estado en `%LOCALAPPDATA%\KumbiaTag\lyrics-companion\estado.json` (sobrescribible con la variable de entorno `KUMBIA_COMPANION_STATE_DIR` para pruebas).
- Temporales por pista bajo `%TEMP%\lyrics-companion-work\<hash>\` y se borran siempre al terminar la pista.
- Opciones CLI exactas: `--forzar`, `--sobrescribir`, `--sin-separar`, `--limite N`, `--modelo`, `--solo-listar`.
- Ventana de transcripción objetivo: RF 3070 / Python 3.12 / FFmpeg 9.1 (ya presentes en el equipo del propietario).
- Commits Conventional Commits en español, sin acentos en el asunto, con push a `main` tras cada tarea (regla del repo).
- Tras cada tarea: pruebas del compañero en verde y `git status` limpio.

## Review Focus

- `.lrc` ajeno (manual o de otra herramienta) junto a un audio: debe omitirse como `omitido_lrc` y jamás reemplazarse con `--forzar`; solo `--sobrescribir` lo permite.
- Pista con letra incrustada en el tag: debe omitirse como `omitido_letra` aunque no exista `.lrc` y aunque se use `--forzar`/`--sobrescribir`.
- Instrumental o audio sin voz: no debe escribirse un `.lrc` vacío; estado `sin_voz`/`sin_texto` y reintentable con `--forzar`.
- Corte a mitad de pista (excepción o Ctrl+C): el temporal se limpia, no queda estado a medias y al relanzar no se repite lo ya `hecho` sin `--forzar`.
- Rutas Windows con acentos/Unicode y pistas con el mismo nombre en carpetas distintas: el estado se indexa por ruta completa normalizada y cada `.lrc` se escribe junto a su propio audio.

---

### Task 1: Estructura del proyecto, configuración y formato LRC

**Files:**
- Create: `tools/lyrics-companion/companion/__init__.py`
- Create: `tools/lyrics-companion/companion/config.py`
- Create: `tools/lyrics-companion/companion/lrc_format.py`
- Create: `tools/lyrics-companion/tests/__init__.py`
- Create: `tools/lyrics-companion/tests/test_lrc_format.py`
- Create: `tools/lyrics-companion/.gitignore`
- Create: `tools/lyrics-companion/requirements-dev.txt` (solo `pytest`)

**Interfaces:**
- Produces: `config.AUDIO_EXTENSIONS: set[str]`, `config.DEFAULT_MODEL = "large-v3"`, `config.DOMAIN_PROMPT: str`, `config.MIN_WORD_PROBABILITY = 0.35`, `config.MIN_SEGMENT_AVG_LOGPROB = -1.0`, `config.MAX_NO_SPEECH_PROB = 0.6`, `config.PAUSE_SPLIT_SECONDS = 0.8`, `config.MAX_LINE_CHARS = 42`, `config.MAX_LINE_SECONDS = 8.0`, `config.state_dir() -> Path`.
- Produces: dataclasses `Word(text, start, end, probability=1.0)`, `Segment(text, start, end, words: tuple[Word, ...] = ())`, `LrcLine(start, text)`; funciones `format_timestamp(seconds) -> str`, `format_lrc(lines) -> str`, `group_words_into_lines(words, *, pause_split, max_chars, max_seconds) -> list[LrcLine]`, `segments_to_lines(segments) -> tuple[list[LrcLine], str | None]`.

- [ ] **Step 1: Crear entorno virtual e instalar pytest**

Run (desde `tools/lyrics-companion`):
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install pytest
```
Expected: `.venv\Scripts\python.exe -m pytest --version` responde con versión 8+.

- [ ] **Step 2: Escribir las pruebas que fallan**

`tests/test_lrc_format.py`:
```python
from companion.lrc_format import (
    LrcLine, Segment, Word, format_lrc, format_timestamp,
    group_words_into_lines, segments_to_lines,
)

def w(text, start, end, probability=1.0):
    return Word(text=text, start=start, end=end, probability=probability)

def test_format_timestamp_centesimas_y_minutos():
    assert format_timestamp(12.345) == "[00:12.34]"
    assert format_timestamp(0) == "[00:00.00]"
    assert format_timestamp(125.999) == "[02:05.99]"

def test_format_lrc_limpio_y_vacio():
    assert format_lrc([]) == ""
    out = format_lrc([LrcLine(1.5, "Hola"), LrcLine(65.0, "  Chau  ")])
    assert out == "[00:01.50]Hola\n[01:05.00]Chau\n"

def test_group_words_corta_por_pausa_y_longitud():
    words = [w("uno", 0.0, 0.4), w("dos", 0.5, 0.9), w("tres", 2.0, 2.4),
             w("cuatro", 2.5, 2.9)]
    lines = group_words_into_lines(words)
    assert [l.text for l in lines] == ["uno dos", "tres cuatro"]
    assert lines[0].start == 0.0 and lines[1].start == 2.0

def test_group_words_corta_por_puntuacion_y_max_chars():
    words = [w("Hola.", 0.0, 0.5), w("Sigo", 0.6, 1.0)]
    assert [l.text for l in group_words_into_lines(words)] == ["Hola.", "Sigo"]
    many = [w("palabra", i * 0.2, i * 0.2 + 0.15) for i in range(20)]
    lines = group_words_into_lines(many, max_chars=20)
    assert all(len(l.text) <= 26 for l in lines)
    assert len(lines) > 1

def test_segments_to_lines_prefiere_palabras_y_filtra_baja_confianza():
    segs = [Segment("no se", 0.0, 1.0, (w("no", 0.0, 0.5, 0.1), w("se", 0.5, 1.0, 0.9)))]
    lines, alignment = segments_to_lines(segs)
    assert alignment == "word"
    assert lines == [LrcLine(start=0.5, text="se")]

def test_segments_to_lines_respaldo_por_segmento_y_vacio():
    segs = [Segment("hola mundo", 3.0, 5.0, ())]
    lines, alignment = segments_to_lines(segs)
    assert lines == [LrcLine(start=3.0, text="hola mundo")]
    assert alignment == "segment"
    assert segments_to_lines([]) == ([], None)
```

- [ ] **Step 3: Ejecutar las pruebas para ver que fallan**

Run: `.\.venv\Scripts\python.exe -m pytest tests -q`
Expected: FAIL (ModuleNotFoundError: `companion`).

- [ ] **Step 4: Implementar `config.py`, `lrc_format.py`, `__init__.py` y `.gitignore`**

`config.py`: constantes del bloque Interfaces; `state_dir()` devuelve `Path(os.environ["KUMBIA_COMPANION_STATE_DIR"])` si existe, si no `Path(os.environ["LOCALAPPDATA"]) / "KumbiaTag" / "lyrics-companion"` (`Path.home()/...` como último recurso fuera de Windows).

`lrc_format.py`: implementar dataclasses y funciones:
- `format_timestamp`: `[mm:ss.cc]` con `total_centis = int(seconds * 100)`; `mm = total_centis // 6000`, `ss = (total_centis // 100) % 60`, `cc = total_centis % 100`.
- `format_lrc`: una línea `f"{format_timestamp(l.start)}{' '.join(l.text.split())}"` por línea, unidas por `\n` con `\n` final; vacío → `""`.
- `group_words_into_lines`: acumular palabras; cerrar línea antes de añadir la siguiente si (a) pausa `next.start - prev.end >= pause_split`, (b) la línea acumulada termina en `.?!…` (o `,` cuando ya supera 25 chars? — decisión: solo `.?!…`), (c) añadir la palabra excede `max_chars`, o (d) duración de la línea excedería `max_seconds`. `start` de la línea = `start` de su primera palabra.
- `segments_to_lines`: filtrar palabras con `probability < MIN_WORD_PROBABILITY`; si algún segmento tiene palabras tras filtrar, agrupar todas las palabras de todos los segmentos con `group_words_into_lines` y devolver alineación `"word"`; si ningún segmento tiene palabras, usar los segmentos con texto no vacío como `LrcLine(start=s.start, text=s.text)` y alineación `"segment"`; si no queda nada → `([], None)`.

`.gitignore`: `.venv/`, `__pycache__/`, `*.pyc`, `.pytest_cache/`, `models/`, `*.egg-info/`.

- [ ] **Step 5: Ejecutar las pruebas para ver que pasan**

Run: `.\.venv\Scripts\python.exe -m pytest tests -q`
Expected: 6 passed.

- [ ] **Step 6: Commit**

```powershell
git add tools/lyrics-companion
git commit -m "feat(letras): iniciar companero con configuracion y formato lrc"
git push origin main
```

---

### Task 2: Estado persistente y reanudación

**Files:**
- Create: `tools/lyrics-companion/companion/state.py`
- Create: `tools/lyrics-companion/tests/test_state.py`

**Interfaces:**
- Consumes: `config.state_dir()`.
- Produces: constantes `STATUS_HECHO`, `STATUS_SIN_VOZ`, `STATUS_SIN_TEXTO`, `STATUS_OMITIDO_LETRA`, `STATUS_OMITIDO_LRC`, `STATUS_ERROR`; `TrackState(size:int, mtime_ns:int, status:str, created_by_companion:bool=False, alignment:str|None=None, message:str|None=None, updated_at:str="")`; `EstadoStore(path: Path | None = None)` con `key_for(path) -> str`, `get(path) -> TrackState | None` (solo si tamaño y mtime coinciden con el archivo actual), `set(path, TrackState) -> None` (persiste inmediato con escritura atómica), `entries() -> dict[str, TrackState]`.

- [ ] **Step 1: Escribir las pruebas que fallan**

`tests/test_state.py`:
```python
from pathlib import Path
from companion.state import (
    EstadoStore, TrackState, STATUS_HECHO, STATUS_SIN_VOZ,
)

def test_set_get_y_persistencia_entre_instancias(tmp_path):
    audio = tmp_path / "tema.mp3"
    audio.write_bytes(b"abc")
    store_path = tmp_path / "estado.json"
    store = EstadoStore(store_path)
    store.set(audio, TrackState(size=3, mtime_ns=audio.stat().st_mtime_ns,
                                status=STATUS_HECHO, created_by_companion=True,
                                alignment="word"))
    again = EstadoStore(store_path)
    entry = again.get(audio)
    assert entry is not None
    assert entry.status == STATUS_HECHO
    assert entry.created_by_companion is True

def test_get_ignora_archivo_modificado(tmp_path):
    audio = tmp_path / "tema.wav"
    audio.write_bytes(b"abc")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(audio, TrackState(size=3, mtime_ns=audio.stat().st_mtime_ns, status=STATUS_HECHO))
    audio.write_bytes(b"abcd")
    assert store.get(audio) is None

def test_rutas_con_acentos_y_estado_json_legible(tmp_path):
    audio = tmp_path / "A1 - Mi canción.wav"
    audio.write_bytes(b"x")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(audio, TrackState(size=1, mtime_ns=audio.stat().st_mtime_ns, status=STATUS_SIN_VOZ))
    raw = (tmp_path / "estado.json").read_text(encoding="utf-8")
    assert "canción" in raw
    assert store.get(audio).status == STATUS_SIN_VOZ

def test_dos_carpetas_mismo_nombre_no_se_pisan(tmp_path):
    a = tmp_path / "uno" / "tema.mp3"; a.parent.mkdir(); a.write_bytes(b"a")
    b = tmp_path / "dos" / "tema.mp3"; b.parent.mkdir(); b.write_bytes(b"a")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(a, TrackState(size=1, mtime_ns=a.stat().st_mtime_ns, status=STATUS_HECHO))
    store.set(b, TrackState(size=1, mtime_ns=b.stat().st_mtime_ns, status=STATUS_SIN_VOZ))
    assert store.get(a).status == STATUS_HECHO
    assert store.get(b).status == STATUS_SIN_VOZ
```

- [ ] **Step 2: Ejecutar para ver que fallan**

Run: `.\.venv\Scripts\python.exe -m pytest tests/test_state.py -q`
Expected: FAIL (ModuleNotFoundError).

- [ ] **Step 3: Implementar `state.py`**

`key_for(path)` = `str(path.resolve()).casefold()`; JSON `{ "<key>": { size, mtime_ns, status, created_by_companion, alignment, message, updated_at } }` en UTF-8 sin escapar acentos (`ensure_ascii=False`, indent=2). Escritura atómica: escribir `estado.json.tmp` y `os.replace`. `get` compara `stat().st_size` y `st_mtime_ns`; si no existen/errónea devuelve `None`. `set` rellena `updated_at` con UTC ISO si viene vacío.

- [ ] **Step 4: Ejecutar todas las pruebas**

Run: `.\.venv\Scripts\python.exe -m pytest tests -q`
Expected: 10 passed.

- [ ] **Step 5: Commit**

```powershell
git add tools/lyrics-companion
git commit -m "feat(letras): estado persistente y reanudable del companero"
git push origin main
```

---

### Task 3: Descubrimiento de audios y reglas de omisión

**Files:**
- Create: `tools/lyrics-companion/companion/discovery.py`
- Create: `tools/lyrics-companion/tests/test_discovery.py`
- Modify: `tools/lyrics-companion/requirements-dev.txt` (añadir `mutagen`)

**Interfaces:**
- Consumes: `config.AUDIO_EXTENSIONS`, `EstadoStore`, `TrackState`, constantes `STATUS_*`.
- Produces: `PlannedTrack(path: Path, action: str, reason: str | None)`; `scan_audio_files(root: Path) -> list[Path]`; `lrc_path_for(audio: Path) -> Path`; `has_embedded_lyrics(path: Path) -> bool`; `plan_track(path: Path, store: EstadoStore, *, force: bool, overwrite: bool) -> PlannedTrack`.

- [ ] **Step 1: Instalar mutagen y escribir las pruebas que fallan**

Run: `.\.venv\Scripts\python.exe -m pip install mutagen`

`tests/test_discovery.py`:
```python
import pytest
from companion.discovery import lrc_path_for, plan_track, scan_audio_files
from companion.state import EstadoStore, TrackState, STATUS_HECHO, STATUS_OMITIDO_LRC

def touch(p):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(b"fake-audio")
    return p

def test_scan_recursivo_solo_extensiones_de_audio(tmp_path):
    touch(tmp_path / "uno.mp3"); touch(tmp_path / "sub" / "dos.FLAC")
    touch(tmp_path / "nota.txt"); touch(tmp_path / "portada.jpg")
    found = scan_audio_files(tmp_path)
    assert [p.name for p in found] == ["uno.mp3", "dos.FLAC"]

def test_lrc_al_lado_del_audio():
    assert lrc_path_for(__import__("pathlib").Path("x/A1 - Tema.flac")).name == "A1 - Tema.lrc"

def test_sin_letra_ni_estado_se_procesa(tmp_path):
    audio = touch(tmp_path / "tema.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    plan = plan_track(audio, store, force=False, overwrite=False)
    assert plan.action == "process"

def test_lrc_ajeno_se_omite_aunque_haya_forzar(tmp_path):
    audio = touch(tmp_path / "tema.mp3")
    lrc_path_for(audio).write_text("[00:01.00]letra\n", encoding="utf-8")
    store = EstadoStore(tmp_path / "estado.json")
    plan = plan_track(audio, store, force=True, overwrite=False)
    assert plan.action == "skip" and plan.reason == STATUS_OMITIDO_LRC
    assert plan_track(audio, store, force=True, overwrite=True).action == "process"

def test_lrc_propio_hecho_se_omite_salvo_forzar(tmp_path):
    audio = touch(tmp_path / "tema.mp3")
    lrc_path_for(audio).write_text("[00:01.00]letra\n", encoding="utf-8")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(audio, TrackState(size=audio.stat().st_size, mtime_ns=audio.stat().st_mtime_ns,
                                status=STATUS_HECHO, created_by_companion=True))
    assert plan_track(audio, store, force=False, overwrite=False).action == "skip"
    assert plan_track(audio, store, force=True, overwrite=False).action == "process"

def test_sin_voz_previo_se_omite_salvo_forzar(tmp_path):
    audio = touch(tmp_path / "tema.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(audio, TrackState(size=audio.stat().st_size, mtime_ns=audio.stat().st_mtime_ns,
                                status="sin_voz", created_by_companion=True))
    assert plan_track(audio, store, force=False, overwrite=False).action == "skip"
    assert plan_track(audio, store, force=True, overwrite=False).action == "process"

def test_has_embedded_lyrics_false_en_archivo_invalido(tmp_path):
    from companion.discovery import has_embedded_lyrics
    audio = touch(tmp_path / "roto.mp3")
    assert has_embedded_lyrics(audio) is False

def test_letra_incrustada_se_omite_aunque_haya_forzar_o_sobrescribir(tmp_path, monkeypatch):
    from companion import discovery
    monkeypatch.setattr(discovery, "has_embedded_lyrics", lambda p: True)
    audio = touch(tmp_path / "tema.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    plan = discovery.plan_track(audio, store, force=True, overwrite=True)
    assert plan.action == "skip"
    assert plan.reason == "omitido_letra"
```

- [ ] **Step 2: Ejecutar para ver que fallan**

Run: `.\.venv\Scripts\python.exe -m pytest tests/test_discovery.py -q`
Expected: FAIL (ModuleNotFoundError).

- [ ] **Step 3: Implementar `discovery.py`**

Reglas de `plan_track` (en este orden):
1. `entry = store.get(path)` (puede ser None).
2. `lrc = lrc_path_for(path)`; `lrc_exists = lrc.exists()`.
3. Si `lrc_exists`:
   - si `entry and entry.created_by_companion`: `process` si `force` (o si `entry.status != STATUS_HECHO`), si no `skip` con `entry.status`;
   - si no: `process` si `overwrite`, si no `skip` con `STATUS_OMITIDO_LRC`.
4. Si no hay `.lrc` y `entry` existe:
   - si `entry.status in (SIN_VOZ, SIN_TEXTO, ERROR)`: `process` si `force`, si no `skip` con `entry.status`;
   - si `entry.status == OMITIDO_LETRA`: `skip` con `STATUS_OMITIDO_LETRA`;
   - si `entry.status == OMITIDO_LRC`: `process` si `overwrite`, si no `skip` con `STATUS_OMITIDO_LRC`;
   - si `entry.status == HECHO` (sin `.lrc`, p. ej. borrado a mano): `process`.
5. Sin `.lrc` ni `entry`: si `has_embedded_lyrics(path)` → `skip` con `STATUS_OMITIDO_LETRA`; si no → `process`.

`has_embedded_lyrics`: `mutagen.File(str(path), easy=False)`; ID3 (`mutagen.id3.ID3`): `bool(tag.getall("USLT") or tag.getall("SYLT"))` con texto no vacío; FLAC: campos `LYRICS`/`UNSYNCEDLYRICS` no vacíos; MP4: `\xa9lyr`; ASF/WMA: `WM/Lyrics`. Cualquier excepción → `False`.

`scan_audio_files`: `os.walk`, extensión en minúsculas dentro de `AUDIO_EXTENSIONS`, ordenar por `str(p).casefold()`.

- [ ] **Step 4: Ejecutar todas las pruebas**

Run: `.\.venv\Scripts\python.exe -m pytest tests -q`
Expected: 18 passed.

- [ ] **Step 5: Commit**

```powershell
git add tools/lyrics-companion
git commit -m "feat(letras): descubrir audios y reglas de omision seguras"
git push origin main
```

---

### Task 4: Conversión de segmentos de Whisper y envoltorio de transcripción

**Files:**
- Create: `tools/lyrics-companion/companion/transcribe.py`
- Create: `tools/lyrics-companion/tests/test_transcribe.py`

**Interfaces:**
- Consumes: `config.*`, `lrc_format.Segment`, `lrc_format.Word`.
- Produces: `segment_from_raw(text, start, end, words, avg_logprob, no_speech_prob) -> Segment | None`; `class Transcriber` con `__init__(model_name: str = DEFAULT_MODEL, device: str = "cuda", compute_type: str = "float16")` y `transcribe(wav_path: Path) -> list[Segment]`.

- [ ] **Step 1: Escribir las pruebas que fallan**

`tests/test_transcribe.py`:
```python
from companion.lrc_format import Word
from companion.transcribe import segment_from_raw

def test_segmento_valido_con_palabras():
    seg = segment_from_raw(" Hola mundo ", 1.0, 2.0,
                           [["Hola", 1.0, 1.4, 0.9], ["mundo", 1.4, 2.0, 0.8]], -0.3, 0.1)
    assert seg.text == "Hola mundo"
    assert seg.words == (Word("Hola", 1.0, 1.4, 0.9), Word("mundo", 1.4, 2.0, 0.8))

def test_descarta_texto_vacio_baja_confianza_o_silencio():
    assert segment_from_raw("   ", 0, 1, [], -0.1, 0.0) is None
    assert segment_from_raw("ruido", 0, 1, [], -1.5, 0.0) is None
    assert segment_from_raw("ruido", 0, 1, [], -0.2, 0.9) is None
    assert segment_from_raw("ok", 0, 1, [], None, None) is not None

def test_segmento_sin_palabras_es_valido_para_respaldo():
    seg = segment_from_raw("solo texto", 0.5, 1.5, None, -0.1, 0.0)
    assert seg.words == ()
```

- [ ] **Step 2: Ejecutar para ver que fallan**

Run: `.\.venv\Scripts\python.exe -m pytest tests/test_transcribe.py -q`
Expected: FAIL (ModuleNotFoundError).

- [ ] **Step 3: Implementar `transcribe.py`**

`segment_from_raw` normaliza espacios; devuelve `None` si texto vacío, `avg_logprob is not None and avg_logprob < MIN_SEGMENT_AVG_LOGPROB` o `no_speech_prob is not None and no_speech_prob > MAX_NO_SPEECH_PROB`; convierte palabras `[texto, start, end, prob]` a `Word` (probabilidad por defecto 1.0 si falta). `Transcriber.__init__` guarda parámetros y `_model = None`; `transcribe` importa perezosamente `faster_whisper.WhisperModel` (crear con `device`, `compute_type`), llama `model.transcribe(str(wav_path), language="es", beam_size=5, vad_filter=True, condition_on_previous_text=False, word_timestamps=True, initial_prompt=DOMAIN_PROMPT)`, recorre `segments` y convierte con `segment_from_raw` (leyendo `seg.words` como listas `[word.word, word.start, word.end, word.probability]` si existe), devuelve lista sóla con los no-None.

- [ ] **Step 4: Ejecutar todas las pruebas**

Run: `.\.venv\Scripts\python.exe -m pytest tests -q`
Expected: 20 passed.

- [ ] **Step 5: Commit**

```powershell
git add tools/lyrics-companion
git commit -m "feat(letras): convertir segmentos de whisper con filtros de confianza"
git push origin main
```

---

### Task 5: Preparación de audio (FFmpeg) y separación vocal (Demucs)

**Files:**
- Create: `tools/lyrics-companion/companion/audio_prep.py`
- Create: `tools/lyrics-companion/tests/test_audio_prep.py`

**Interfaces:**
- Produces: `class AudioPrepError(RuntimeError)`; `decode_to_wav16k(src: Path, dest: Path) -> Path`; `separate_vocals(src: Path, work_dir: Path) -> Path`.

- [ ] **Step 1: Escribir las pruebas que fallan**

`tests/test_audio_prep.py`:
```python
import subprocess
from pathlib import Path
import pytest
from companion import audio_prep

def test_decode_construye_comando_ffmpeg(monkeypatch, tmp_path):
    calls = {}
    def fake_run(cmd, **kw):
        calls["cmd"] = cmd
        dest.write_bytes(b"wav")
        return subprocess.CompletedProcess(cmd, 0)
    monkeypatch.setattr(audio_prep.subprocess, "run", fake_run)
    dest = tmp_path / "out.wav"
    src = tmp_path / "tema.flac"; src.write_bytes(b"x")
    assert audio_prep.decode_to_wav16k(src, dest) == dest
    assert "ffmpeg" in calls["cmd"][0]
    assert "-ar" in calls["cmd"] and "16000" in calls["cmd"]
    assert "-ac" in calls["cmd"] and "1" in calls["cmd"]

def test_decode_lanza_error_si_falla(monkeypatch, tmp_path):
    monkeypatch.setattr(audio_prep.subprocess, "run", lambda cmd, **kw: subprocess.CompletedProcess(cmd, 1, "", "boom"))
    with pytest.raises(audio_prep.AudioPrepError):
        audio_prep.decode_to_wav16k(tmp_path / "a.wav", tmp_path / "b.wav")

def test_separate_vocals_usa_demucs_y_encuentra_vocals(monkeypatch, tmp_path):
    calls = {}
    def fake_run(cmd, **kw):
        calls["cmd"] = cmd
        vocals = tmp_path / "htdemucs" / "tema" / "vocals.wav"
        vocals.parent.mkdir(parents=True)
        vocals.write_bytes(b"v")
        return subprocess.CompletedProcess(cmd, 0)
    monkeypatch.setattr(audio_prep.subprocess, "run", fake_run)
    src = tmp_path / "tema.flac"; src.write_bytes(b"x")
    out = audio_prep.separate_vocals(src, tmp_path)
    assert out == tmp_path / "htdemucs" / "tema" / "vocals.wav"
    assert "demucs" in calls["cmd"] and "--two-stems=vocals" in calls["cmd"]
```

- [ ] **Step 2: Ejecutar para ver que fallan**

Run: `.\.venv\Scripts\python.exe -m pytest tests/test_audio_prep.py -q`
Expected: FAIL (ModuleNotFoundError).

- [ ] **Step 3: Implementar `audio_prep.py`**

`decode_to_wav16k`: `subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src), "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", str(dest)], capture_output=True, text=True)`; si `returncode != 0` o no existe `dest` → `AudioPrepError` con stderr; devuelve `dest`.
`separate_vocals`: ejecuta `[sys.executable, "-m", "demucs", "--two-stems=vocals", "-n", "htdemucs", "-d", "cuda", "-o", str(work_dir), str(src)]`; si falla → `AudioPrepError`; busca `work_dir / "htdemucs" / src.stem / "vocals.wav"` (si no existe → `AudioPrepError`); devuelve la ruta.

- [ ] **Step 4: Ejecutar todas las pruebas**

Run: `.\.venv\Scripts\python.exe -m pytest tests -q`
Expected: 23 passed.

- [ ] **Step 5: Commit**

```powershell
git add tools/lyrics-companion
git commit -m "feat(letras): preparar audio con ffmpeg y separar voz con demucs"
git push origin main
```

---

### Task 6: Pipeline por pista y lote

**Files:**
- Create: `tools/lyrics-companion/companion/pipeline.py`
- Create: `tools/lyrics-companion/tests/test_pipeline.py`

**Interfaces:**
- Consumes: `discovery.*`, `state.*`, `lrc_format.*`, `audio_prep.*`, `config.*`.
- Produces: `Options(separar=True, modelo=DEFAULT_MODEL, forzar=False, sobrescribir=False)`; `Result(path: Path, status: str, message: str | None = None, alignment: str | None = None)`; `Report(results: list[Result])` con `counts() -> dict[str,int]`; `process_track(path, store, opts, *, decode=decode_to_wav16k, separate=separate_vocals, transcribe=None) -> Result`; `run_batch(root, store, opts, *, limit=None, solo_listar=False, progress=None, decode=decode_to_wav16k, separate=separate_vocals, transcribe=None) -> Report`.

- [ ] **Step 1: Escribir las pruebas que fallan**

`tests/test_pipeline.py`:
```python
from pathlib import Path
from companion import pipeline
from companion.lrc_format import Segment, Word
from companion.state import EstadoStore, STATUS_HECHO, STATUS_SIN_VOZ, STATUS_SIN_TEXTO, STATUS_ERROR, STATUS_OMITIDO_LRC

def touch(p):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(b"audio-data")
    return p

def fake_decode(src, dest):
    dest.parent.mkdir(parents=True, exist_ok=True); dest.write_bytes(b"wav"); return dest

def fake_separate(src, work):
    out = work / "htdemucs" / src.stem / "vocals.wav"
    out.parent.mkdir(parents=True, exist_ok=True); out.write_bytes(b"v"); return out

def test_procesa_y_escribe_lrc_hermano(tmp_path):
    audio = touch(tmp_path / "A1 - Tema.flac")
    store = EstadoStore(tmp_path / "estado.json")
    segs = [Segment("Hola mundo", 1.0, 2.5, (Word("Hola", 1.0, 1.5), Word("mundo", 1.5, 2.5)))]
    res = pipeline.process_track(audio, store, pipeline.Options(), decode=fake_decode,
                                 separate=fake_separate, transcribe=lambda wav: segs)
    assert res.status == STATUS_HECHO and res.alignment == "word"
    lrc = audio.with_suffix(".lrc").read_text(encoding="utf-8")
    assert lrc == "[00:01.00]Hola mundo\n"
    e = store.get(audio)
    assert e.created_by_companion is True and e.status == STATUS_HECHO

def test_sin_segmentos_no_escribe_lrc_y_marca_sin_voz(tmp_path):
    audio = touch(tmp_path / "a.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    res = pipeline.process_track(audio, store, pipeline.Options(), decode=fake_decode,
                                 separate=fake_separate, transcribe=lambda wav: [])
    assert res.status == STATUS_SIN_VOZ
    assert not audio.with_suffix(".lrc").exists()

def test_segmentos_sin_texto_util_marca_sin_texto(tmp_path):
    audio = touch(tmp_path / "a.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    segs = [Segment("mmm", 0.0, 1.0, (Word("mmm", 0.0, 1.0, 0.1),))]
    res = pipeline.process_track(audio, store, pipeline.Options(), decode=fake_decode,
                                 separate=fake_separate, transcribe=lambda wav: segs)
    assert res.status == STATUS_SIN_TEXTO
    assert not audio.with_suffix(".lrc").exists()

def test_lrc_ajeno_protegido_aunque_se_pida_forzar(tmp_path):
    audio = touch(tmp_path / "a.mp3")
    lrc = audio.with_suffix(".lrc"); lrc.write_text("[00:01.00]mia\n", encoding="utf-8")
    store = EstadoStore(tmp_path / "estado.json")
    res = pipeline.process_track(audio, store, pipeline.Options(forzar=True, sobrescribir=False),
                                 decode=fake_decode, separate=fake_separate,
                                 transcribe=lambda wav: [Segment("x", 0.0, 1.0)])
    assert res.status == STATUS_OMITIDO_LRC
    assert lrc.read_text(encoding="utf-8") == "[00:01.00]mia\n"

def test_error_en_transcripcion_marca_error_y_limpia_temporal(tmp_path, monkeypatch):
    audio = touch(tmp_path / "a.mp3")
    work = tmp_path / "work"
    work.mkdir()
    monkeypatch.setattr(pipeline.tempfile, "mkdtemp", lambda **kw: str(work))
    store = EstadoStore(tmp_path / "estado.json")
    def boom(wav): raise RuntimeError("fallo")
    res = pipeline.process_track(audio, store, pipeline.Options(),
                                 decode=fake_decode, separate=fake_separate, transcribe=boom)
    assert res.status == STATUS_ERROR
    assert not work.exists()
    assert not audio.with_suffix(".lrc").exists()
    assert store.get(audio).status == STATUS_ERROR

def test_sobrescribir_permite_reemplazar_lrc_ajeno(tmp_path):
    audio = touch(tmp_path / "a.mp3")
    lrc = audio.with_suffix(".lrc"); lrc.write_text("[00:00.00]viejo\n", encoding="utf-8")
    store = EstadoStore(tmp_path / "estado.json")
    segs = [Segment("nuevo", 2.0, 3.0, ())]
    res = pipeline.process_track(audio, store, pipeline.Options(sobrescribir=True),
                                 decode=fake_decode, separate=fake_separate, transcribe=lambda wav: segs)
    assert res.status == STATUS_HECHO
    assert lrc.read_text(encoding="utf-8") == "[00:02.00]nuevo\n"

def test_sin_separar_usa_decode_original(tmp_path):
    audio = touch(tmp_path / "a.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    called = {"sep": 0}
    def sep(src, work): called["sep"] += 1; return fake_separate(src, work)
    res = pipeline.process_track(audio, store, pipeline.Options(separar=False), decode=fake_decode,
                                 separate=sep, transcribe=lambda wav: [Segment("ok", 0.0, 1.0)])
    assert res.status == STATUS_HECHO and called["sep"] == 0

def test_run_batch_respeta_limite_y_solo_listar(tmp_path):
    touch(tmp_path / "a.mp3"); touch(tmp_path / "b.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    rep = pipeline.run_batch(tmp_path, store, pipeline.Options(), limit=1, solo_listar=True,
                             decode=fake_decode, separate=fake_separate, transcribe=lambda wav: [])
    assert len(rep.results) == 1
    assert not (tmp_path / "a.lrc").exists() and not (tmp_path / "estado.json").exists()
```

Nota: `run_batch` acepta `decode`, `separate` y `transcribe` opcionales (por defecto los reales; si `transcribe` es `None` crea un `Transcriber(opts.modelo).transcribe` cacheado).

- [ ] **Step 2: Ejecutar para ver que fallan**

Run: `.\.venv\Scripts\python.exe -m pytest tests/test_pipeline.py -q`
Expected: FAIL (ModuleNotFoundError).

- [ ] **Step 3: Implementar `pipeline.py`**

`process_track`: `plan = plan_track(...)`; si skip → devuelve `Result(path, plan.reason)` (si es `omitido_lrc`/`omitido_letra` y no hay entrada previa, no es obligatorio persistir, pero sí conveniente: guardar estado salvo en `solo_listar`). Si process: crear `tempfile.mkdtemp(prefix="kt-letras-")`; en `try`: si `opts.separar` intentar `separate(path, work)` → si `AudioPrepError` continuar con el original; llamar `decode(fuente, work/"audio16k.wav")`; `segments = transcribe(wav)`; `lines, alignment = segments_to_lines(segments)`; si `not lines`: status = `SIN_VOZ` si `not segments` else `SIN_TEXTO`; escribir estado y devolver Result; si hay líneas: escribir `lrc_path_for(path).write_text(format_lrc(lines), encoding="utf-8")`, estado `HECHO` con `created_by_companion=True` y `alignment`; `finally: shutil.rmtree(work, ignore_errors=True)`. Excepciones → estado `ERROR` con `message`, devolver Result `ERROR`.

`run_batch`: `files = scan_audio_files(root)`; `transcribe` por defecto usa un `Transcriber(opts.modelo).transcribe` cacheado; recorrer (con límite), imprimir progreso por `progress(f"[{i}/{n}] ...")` si se pasa; `solo_listar`: solo `plan_track` y devolver `Result(path, "process" o reason)` sin escribir nada.

- [ ] **Step 4: Ejecutar todas las pruebas**

Run: `.\.venv\Scripts\python.exe -m pytest tests -q`
Expected: 31 passed.

- [ ] **Step 5: Commit**

```powershell
git add tools/lyrics-companion
git commit -m "feat(letras): pipeline por pista y por lote con estados y reanudacion"
git push origin main
```

---

### Task 7: CLI, lanzador, instalador y documentación

**Files:**
- Create: `tools/lyrics-companion/companion/cli.py`
- Create: `tools/lyrics-companion/tests/test_cli.py`
- Create: `tools/lyrics-companion/requirements.txt`
- Create: `tools/lyrics-companion/instalar.ps1`
- Create: `tools/lyrics-companion/procesar_letras.cmd`
- Create: `tools/lyrics-companion/README.md`
- Modify: `docs/07-gestion/changelog.md` (entrada `[Unreleased]`)

**Interfaces:**
- Consumes: `pipeline.run_batch`, `pipeline.Options`, `state.EstadoStore`.
- Produces: `build_parser() -> argparse.ArgumentParser`; `main(argv: list[str] | None = None) -> int`.

- [ ] **Step 1: Escribir las pruebas que fallan**

`tests/test_cli.py`:
```python
from companion import cli

def test_parser_reconoce_todas_las_opciones():
    p = cli.build_parser()
    ns = p.parse_args(["C:/musica", "--forzar", "--sobrescribir", "--sin-separar",
                       "--limite", "10", "--modelo", "medium", "--solo-listar"])
    assert ns.carpeta == "C:/musica"
    assert ns.forzar and ns.sobrescribir and ns.sin_separar and ns.solo_listar
    assert ns.limite == 10 and ns.modelo == "medium"

def test_main_solo_listar_no_escribe(tmp_path, monkeypatch, capsys):
    audio = tmp_path / "a.mp3"; audio.write_bytes(b"x")
    monkeypatch.setenv("KUMBIA_COMPANION_STATE_DIR", str(tmp_path / "estado"))
    code = cli.main([str(tmp_path), "--solo-listar"])
    assert code == 0
    assert not audio.with_suffix(".lrc").exists()
    out = capsys.readouterr().out
    assert "process" in out.lower() or "procesar" in out.lower()

def test_main_carpeta_inexistente_devuelve_error(tmp_path, capsys):
    code = cli.main([str(tmp_path / "no-existe")])
    assert code == 2
```

- [ ] **Step 2: Ejecutar para ver que fallan**

Run: `.\.venv\Scripts\python.exe -m pytest tests/test_cli.py -q`
Expected: FAIL (ModuleNotFoundError).

- [ ] **Step 3: Implementar `cli.py` y los archivos de soporte**

`cli.py`: parser con `carpeta` posicional y las 6 opciones; `main` valida que la carpeta exista (si no imprime mensaje en español y devuelve 2), crea `EstadoStore(config.state_dir() / "estado.json")`, llama `run_batch` con `progress=print`, imprime resumen en español con `rep.counts()` y devuelve 0.

`requirements.txt`:
```
--extra-index-url https://download.pytorch.org/whl/cu121
torch
torchaudio
demucs
faster-whisper
mutagen
pytest
```

`instalar.ps1`: comprueba `python --version` (>=3.10) y `ffmpeg -version`; si falta FFmpeg muestra cómo instalarlo; crea `.venv` si no existe; instala `requirements.txt`; ejecuta un chequeo de `torch.cuda.is_available()` y muestra un mensaje claro en español.

`procesar_letras.cmd`:
```bat
@echo off
cd /d "%~dp0"
.venv\Scripts\python.exe -m companion.cli %*
```

`README.md`: uso, instalación, opciones, estados, flujo de revisión en el Estudio de Calibración y criterios de la Fase 0 del spec. Actualizar `changelog.md` con la entrada de la herramienta.

- [ ] **Step 4: Ejecutar todas las pruebas**

Run: `.\.venv\Scripts\python.exe -m pytest tests -q`
Expected: 34 passed.

- [ ] **Step 5: Commit**

```powershell
git add tools/lyrics-companion docs/07-gestion/changelog.md
git commit -m "feat(letras): cli, instalador y guia del companero de transcripcion"
git push origin main
```

---

### Task 8: Fase 0 — prueba real con 10 pistas

**Files:**
- Modify: `tools/lyrics-companion/README.md` (sección «Resultado de la Fase 0» con mediciones)

- [ ] **Step 1: Instalar dependencias completas**

Run (desde `tools/lyrics-companion`): `powershell -ExecutionPolicy Bypass -File .\instalar.ps1`
Expected: entorno creado, torch con CUDA disponible, comprobación de FFmpeg OK. (Descarga varios GB; puede tardar.)

- [ ] **Step 2: Prueba con 10 pistas reales**

Copiar 10 pistas representativas a una carpeta temporal (incluyendo MP3, FLAC 44.1/16, FLAC 96/24 de *Sonido 2000 → 1987 - Mensaje de Amor* y WAV de *1976 - Fiesta en la Selva*). Registrar SHA-256 de cada archivo antes y después. Ejecutar `.\procesar_letras.cmd "<carpeta_temporal>" --limite 10`. Verificar: `.lrc` UTF-8 por pista procesada, tiempos `[mm:ss.cc]`, audio y hashes intactos, tiempos por pista anotados en el README.

- [ ] **Step 3: Probar reanudación y protección**

Ejecutar otra vez el mismo comando: debe omitir las 10 (estado). Forzar con `--forzar --limite 2`: debe reprocesar 2 propias. Poner un `.lrc` ajeno en otra pista y ejecutar `--forzar`: debe reportarla `omitido_lrc`.

- [ ] **Step 4: Revisar en KumbiaTag**

Abrir una pista con `.lrc` en la app (con la biblioteca temporal o copiando el `.lrc` junto a la pista original en la biblioteca) → Estudio de Calibración debe abrir en `Ajuste fino` con las líneas del borrador.

- [ ] **Step 5: Documentar resultados y commit**

Anotar en README tiempos por pista, calidad observada y conclusión; commit:
```powershell
git add tools/lyrics-companion/README.md
git commit -m "docs(letras): resultados de la fase 0 del companero"
git push origin main
```
