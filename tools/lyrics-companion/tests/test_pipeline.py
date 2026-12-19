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
