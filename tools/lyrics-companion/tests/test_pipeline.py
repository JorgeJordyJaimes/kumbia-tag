import tempfile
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


def test_forzar_tras_error_conserva_propiedad_y_permite_reintento(tmp_path):
    from companion.discovery import plan_track
    audio = touch(tmp_path / "a.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    segs = [Segment("Hola", 1.0, 2.0)]
    first = pipeline.process_track(audio, store, pipeline.Options(separar=False), decode=fake_decode,
                                   separate=fake_separate, transcribe=lambda wav: segs)
    assert first.status == STATUS_HECHO
    def boom(wav): raise RuntimeError("fallo")
    res = pipeline.process_track(audio, store, pipeline.Options(separar=False, forzar=True),
                                 decode=fake_decode, separate=fake_separate, transcribe=boom)
    assert res.status == STATUS_ERROR
    e = store.get(audio)
    assert e.created_by_companion is True and e.status == STATUS_ERROR
    assert audio.with_suffix(".lrc").exists()
    assert plan_track(audio, store, force=True, overwrite=False).action == "process"


def test_forzar_sin_lineas_conserva_lrc_y_propiedad(tmp_path):
    from companion.discovery import plan_track
    audio = touch(tmp_path / "a.mp3")
    lrc = audio.with_suffix(".lrc")
    store = EstadoStore(tmp_path / "estado.json")
    segs = [Segment("Hola", 1.0, 2.0)]
    first = pipeline.process_track(audio, store, pipeline.Options(separar=False), decode=fake_decode,
                                   separate=fake_separate, transcribe=lambda wav: segs)
    assert first.status == STATUS_HECHO
    original = lrc.read_text(encoding="utf-8")
    res = pipeline.process_track(audio, store, pipeline.Options(separar=False, forzar=True),
                                 decode=fake_decode, separate=fake_separate, transcribe=lambda wav: [])
    assert res.status == STATUS_SIN_VOZ
    assert lrc.read_text(encoding="utf-8") == original
    e = store.get(audio)
    assert e.created_by_companion is True and e.status == STATUS_SIN_VOZ
    assert plan_track(audio, store, force=True, overwrite=False).action == "process"


def test_transcribe_por_defecto_usa_transcriber_del_modelo(tmp_path, monkeypatch):
    audio = touch(tmp_path / "a.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    seen = {}
    class FakeTranscriber:
        def __init__(self, model_name, **kwargs):
            seen["model"] = model_name
            seen["kwargs"] = kwargs
        def transcribe(self, wav):
            seen["wav"] = wav
            return [Segment("ok", 0.0, 1.0)]
    monkeypatch.setattr(pipeline, "Transcriber", FakeTranscriber)
    res = pipeline.process_track(audio, store, pipeline.Options(separar=False, modelo="medium"),
                                 decode=fake_decode, separate=fake_separate)
    assert res.status == STATUS_HECHO
    assert seen["model"] == "medium"
    assert seen["kwargs"]["vad"] is True
    store.close()


def test_transcribe_por_defecto_respeta_sin_vad(tmp_path, monkeypatch):
    audio = touch(tmp_path / "a.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    seen = {}
    class FakeTranscriber:
        def __init__(self, model_name, **kwargs):
            seen["kwargs"] = kwargs
        def transcribe(self, wav):
            return [Segment("ok", 0.0, 1.0)]
    monkeypatch.setattr(pipeline, "Transcriber", FakeTranscriber)
    res = pipeline.process_track(audio, store, pipeline.Options(separar=False, vad=False),
                                 decode=fake_decode, separate=fake_separate)
    assert res.status == STATUS_HECHO
    assert seen["kwargs"]["vad"] is False
    store.close()


def test_temporal_bajo_carpeta_de_trabajo(tmp_path, monkeypatch):
    audio = touch(tmp_path / "a.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    captured = {}
    work = tmp_path / "work"
    work.mkdir()
    def fake_mkdtemp(**kw):
        captured.update(kw)
        return str(work)
    monkeypatch.setattr(pipeline.tempfile, "mkdtemp", fake_mkdtemp)
    res = pipeline.process_track(audio, store, pipeline.Options(separar=False), decode=fake_decode,
                                 separate=fake_separate, transcribe=lambda wav: [Segment("ok", 0.0, 1.0)])
    assert res.status == STATUS_HECHO
    root = Path(tempfile.gettempdir()) / "lyrics-companion-work"
    assert Path(captured["dir"]) == root
    assert captured["prefix"] == "kt-letras-"
    assert root.exists()
    assert not work.exists()


def test_retag_con_lrc_propio_no_pierde_propiedad_y_forzar_procesa(tmp_path):
    audio = touch(tmp_path / "a.mp3")
    lrc = audio.with_suffix(".lrc")
    store = EstadoStore(tmp_path / "estado.json")
    segs = [Segment("Hola", 1.0, 2.0)]
    first = pipeline.process_track(audio, store, pipeline.Options(separar=False), decode=fake_decode,
                                   separate=fake_separate, transcribe=lambda wav: segs)
    assert first.status == STATUS_HECHO and lrc.exists()
    # simula guardar de nuevo el tag en KumbiaTag: cambia tamaño y mtime del audio
    audio.write_bytes(b"audio-retagueado-con-etiquetas-nuevas-mas-grande")
    assert store.get(audio) is None
    plain = pipeline.process_track(audio, store, pipeline.Options(separar=False), decode=fake_decode,
                                   separate=fake_separate, transcribe=lambda wav: segs)
    assert plain.status == STATUS_HECHO and plain.processed is False
    entry = store.get_any(audio)
    assert entry is not None
    assert entry.status == STATUS_HECHO
    assert entry.created_by_companion is True
    assert lrc.exists()
    forced = pipeline.process_track(audio, store, pipeline.Options(separar=False, forzar=True),
                                    decode=fake_decode, separate=fake_separate,
                                    transcribe=lambda wav: segs)
    assert forced.status == STATUS_HECHO and forced.processed is True
    assert store.get(audio).created_by_companion is True
    store.close()


def test_borrador_propio_borrado_plain_omite_y_forzar_procesa(tmp_path):
    audio = touch(tmp_path / "a.mp3")
    lrc = audio.with_suffix(".lrc")
    store = EstadoStore(tmp_path / "estado.json")
    segs = [Segment("Hola", 1.0, 2.0)]
    assert pipeline.process_track(audio, store, pipeline.Options(separar=False), decode=fake_decode,
                                  separate=fake_separate, transcribe=lambda wav: segs).status == STATUS_HECHO
    lrc.unlink()
    plain = pipeline.process_track(audio, store, pipeline.Options(separar=False), decode=fake_decode,
                                   separate=fake_separate, transcribe=lambda wav: segs)
    assert plain.status == STATUS_HECHO and plain.processed is False
    assert not lrc.exists()
    entry = store.get(audio)
    assert entry.status == STATUS_HECHO and entry.created_by_companion is True
    forced = pipeline.process_track(audio, store, pipeline.Options(separar=False, forzar=True),
                                    decode=fake_decode, separate=fake_separate,
                                    transcribe=lambda wav: segs)
    assert forced.status == STATUS_HECHO and forced.processed is True
    assert lrc.exists()
    store.close()


def test_fallo_separacion_se_registra_en_result_y_estado(tmp_path):
    from companion.audio_prep import AudioPrepError
    audio = touch(tmp_path / "a.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    def sep_roto(src, work):
        raise AudioPrepError("Demucs falló al separar: CUDA out of memory")
    res = pipeline.process_track(audio, store, pipeline.Options(separar=True),
                                 decode=fake_decode, separate=sep_roto,
                                 transcribe=lambda wav: [Segment("ok", 0.0, 1.0)])
    assert res.status == STATUS_HECHO
    assert res.separation_failed is True
    assert res.message and "separación fallida" in res.message
    assert "CUDA out of memory" in res.message
    entry = store.get(audio)
    assert entry.message == res.message
    assert entry.created_by_companion is True
    assert audio.with_suffix(".lrc").exists()
    store.close()


def test_fallo_separacion_tambien_se_registra_sin_voz(tmp_path):
    from companion.audio_prep import AudioPrepError
    audio = touch(tmp_path / "a.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    def sep_roto(src, work):
        raise AudioPrepError("Demucs falló")
    res = pipeline.process_track(audio, store, pipeline.Options(separar=True),
                                 decode=fake_decode, separate=sep_roto,
                                 transcribe=lambda wav: [])
    assert res.status == STATUS_SIN_VOZ
    assert res.separation_failed is True and "Demucs falló" in res.message
    assert store.get(audio).message == res.message
    store.close()


def test_lote_aborta_si_las_primeras_3_pistas_fallan_separacion(tmp_path):
    import pytest
    from companion.audio_prep import AudioPrepError
    for name in ("a.mp3", "b.mp3", "c.mp3", "d.mp3"):
        touch(tmp_path / name)
    store = EstadoStore(tmp_path / "estado.json")
    def sep_roto(src, work):
        raise AudioPrepError("Demucs falló")
    with pytest.raises(pipeline.BatchAbortError) as exc:
        pipeline.run_batch(tmp_path, store, pipeline.Options(separar=True),
                           decode=fake_decode, separate=sep_roto,
                           transcribe=lambda wav: [Segment("ok", 0.0, 1.0)])
    assert "3 pistas seguidas" in str(exc.value)
    assert not (tmp_path / "d.lrc").exists()
    entries = store.entries()
    assert len(entries) == 3
    assert all(e.message and "separación fallida" in e.message for e in entries.values())
    store.close()


def test_lote_no_aborta_si_fallo_separacion_es_aislado(tmp_path):
    from companion.audio_prep import AudioPrepError
    for name in ("a.mp3", "b.mp3", "c.mp3", "d.mp3"):
        touch(tmp_path / name)
    store = EstadoStore(tmp_path / "estado.json")
    calls = {"n": 0}
    def sep_que_falla_una(src, work):
        calls["n"] += 1
        if calls["n"] == 1:
            raise AudioPrepError("fallo puntual")
        return fake_separate(src, work)
    rep = pipeline.run_batch(tmp_path, store, pipeline.Options(separar=True),
                             decode=fake_decode, separate=sep_que_falla_una,
                             transcribe=lambda wav: [Segment("ok", 0.0, 1.0)])
    assert len(rep.results) == 4
    assert rep.results[0].separation_failed is True
    assert rep.results[1].separation_failed is False
    assert rep.separation_failures() == 1
    store.close()


def test_lote_sin_separar_no_aborta_por_demucs(tmp_path):
    from companion.audio_prep import AudioPrepError
    for name in ("a.mp3", "b.mp3", "c.mp3"):
        touch(tmp_path / name)
    store = EstadoStore(tmp_path / "estado.json")
    def sep_roto(src, work):
        raise AudioPrepError("Demucs falló")
    rep = pipeline.run_batch(tmp_path, store, pipeline.Options(separar=False),
                             decode=fake_decode, separate=sep_roto,
                             transcribe=lambda wav: [Segment("ok", 0.0, 1.0)])
    assert len(rep.results) == 3
    assert rep.separation_failures() == 0
    store.close()


def test_run_batch_pasa_vad_del_options_al_transcriber(tmp_path, monkeypatch):
    touch(tmp_path / "a.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    seen = {}
    class FakeTranscriber:
        def __init__(self, model_name, **kwargs):
            seen["vad"] = kwargs.get("vad")
        def transcribe(self, wav):
            return [Segment("ok", 0.0, 1.0)]
    monkeypatch.setattr(pipeline, "Transcriber", FakeTranscriber)
    pipeline.run_batch(tmp_path, store, pipeline.Options(separar=False, vad=False),
                       decode=fake_decode, separate=fake_separate)
    assert seen["vad"] is False
    store.close()

def test_refresco_tras_retag_conserva_alignment_y_propiedad(tmp_path):
    from companion.state import TrackState
    audio = touch(tmp_path / "a.mp3")
    lrc = audio.with_suffix(".lrc")
    lrc.write_text("[00:01.00]x\n", encoding="utf-8")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(audio, TrackState(size=audio.stat().st_size,
                                mtime_ns=audio.stat().st_mtime_ns,
                                status=STATUS_HECHO, created_by_companion=True,
                                alignment="word"))
    audio.write_bytes(b"audio-grande-regrabado-en-kumbiatag")
    res = pipeline.process_track(audio, store, pipeline.Options(),
                                 decode=fake_decode, separate=fake_separate,
                                 transcribe=lambda wav: [])
    assert res.status == STATUS_HECHO and res.processed is False
    entry = store.get_stale(audio)
    assert entry.alignment == "word" and entry.created_by_companion is True
    store.close()


def test_write_lrc_atomico_escribe_y_limpia(tmp_path):
    target = tmp_path / "a.lrc"
    pipeline._write_lrc_atomic(target, "[00:01.00]hola\n")
    assert target.read_text(encoding="utf-8") == "[00:01.00]hola\n"
    assert not (tmp_path / "a.lrc.tmp").exists()


def test_write_lrc_atomico_limpia_temporal_si_falla_replace(tmp_path, monkeypatch):
    target = tmp_path / "a.lrc"
    def boom(src, dst):
        raise OSError("disco lleno")
    monkeypatch.setattr(pipeline.os, "replace", boom)
    try:
        pipeline._write_lrc_atomic(target, "[00:01.00]hola\n")
    except OSError:
        pass
    assert not target.exists()
    assert not (tmp_path / "a.lrc.tmp").exists()


def test_sweep_orphan_workdirs_borra_viejos_y_respeta_recientes(tmp_path):
    import os, time
    root = tmp_path / "work"
    old = root / "kt-letras-viejo"
    old.mkdir(parents=True)
    fresh = root / "kt-letras-nuevo"
    fresh.mkdir(parents=True)
    (root / "otro").mkdir()
    prev = time.time() - 10 * 3600
    os.utime(old, (prev, prev))
    removed = pipeline.sweep_orphan_workdirs(root, max_age_seconds=6 * 3600, now=time.time())
    assert removed == 1
    assert not old.exists() and fresh.exists() and (root / "otro").exists()


def test_resultado_mismo_nombre_base_explica_ya_cubierto(tmp_path):
    from companion.state import TrackState
    flac = touch(tmp_path / "Tema.flac")
    mp3 = touch(tmp_path / "Tema.mp3")
    flac.with_suffix(".lrc").write_text("[00:01.00]letra\n", encoding="utf-8")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(flac, TrackState(size=flac.stat().st_size,
                               mtime_ns=flac.stat().st_mtime_ns,
                               status=STATUS_HECHO, created_by_companion=True))
    res = pipeline.process_track(mp3, store, pipeline.Options(),
                                 decode=fake_decode, separate=fake_separate,
                                 transcribe=lambda wav: [])
    assert res.status == STATUS_OMITIDO_LRC
    assert "ya cubierto por Tema.lrc" in (res.message or "")
    store.close()
