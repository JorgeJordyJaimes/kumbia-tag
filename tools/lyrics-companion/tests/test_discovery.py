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

def test_letra_incrustada_gana_a_lrc_ajeno_con_sobrescribir(tmp_path, monkeypatch):
    from companion import discovery
    monkeypatch.setattr(discovery, "has_embedded_lyrics", lambda p: True)
    audio = touch(tmp_path / "tema.mp3")
    audio.with_suffix(".lrc").write_text("[00:01.00]mia\n", encoding="utf-8")
    store = EstadoStore(tmp_path / "estado.json")
    plan = discovery.plan_track(audio, store, force=True, overwrite=True)
    assert plan.action == "skip"
    assert plan.reason == "omitido_letra"


def test_lrc_propio_con_audio_retagueado_conserva_propiedad(tmp_path):
    from companion.discovery import plan_track
    audio = touch(tmp_path / "tema.mp3")
    lrc_path_for(audio).write_text("[00:01.00]letra\n", encoding="utf-8")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(audio, TrackState(size=audio.stat().st_size,
                                mtime_ns=audio.stat().st_mtime_ns,
                                status=STATUS_HECHO, created_by_companion=True))
    audio.write_bytes(b"audio-guardado-de-nuevo-en-kumbiatag-mas-grande")
    assert store.get(audio) is None
    assert plan_track(audio, store, force=False, overwrite=False).action == "skip"
    assert plan_track(audio, store, force=False, overwrite=False).reason == STATUS_HECHO
    assert plan_track(audio, store, force=True, overwrite=False).action == "process"
    assert plan_track(audio, store, force=False, overwrite=True).action == "skip"
    store.close()


def test_borrador_propio_borrado_es_terminal_salvo_forzar(tmp_path):
    from companion.discovery import plan_track
    audio = touch(tmp_path / "tema.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(audio, TrackState(size=audio.stat().st_size,
                                mtime_ns=audio.stat().st_mtime_ns,
                                status=STATUS_HECHO, created_by_companion=True))
    assert not lrc_path_for(audio).exists()
    plan = plan_track(audio, store, force=False, overwrite=False)
    assert plan.action == "skip" and plan.reason == STATUS_HECHO
    assert plan_track(audio, store, force=True, overwrite=False).action == "process"
    store.close()

def test_mismo_nombre_base_otra_extension_reporta_ya_cubierto(tmp_path):
    from companion.discovery import plan_track
    flac = touch(tmp_path / "Tema.flac")
    mp3 = touch(tmp_path / "Tema.mp3")
    lrc_path_for(flac).write_text("[00:01.00]letra\n", encoding="utf-8")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(flac, TrackState(size=flac.stat().st_size,
                               mtime_ns=flac.stat().st_mtime_ns,
                               status=STATUS_HECHO, created_by_companion=True))
    plan = plan_track(mp3, store, force=False, overwrite=False)
    assert plan.action == "skip" and plan.reason == STATUS_OMITIDO_LRC
    assert plan.message and "ya cubierto por Tema.lrc" in plan.message
    store.close()


def test_omitido_letra_antiguo_no_bloquea_si_el_tag_ya_no_tiene_letra(tmp_path):
    from companion.discovery import plan_track
    from companion.state import STATUS_OMITIDO_LETRA
    audio = touch(tmp_path / "tema.mp3")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(audio, TrackState(size=audio.stat().st_size,
                                mtime_ns=audio.stat().st_mtime_ns,
                                status=STATUS_OMITIDO_LETRA))
    assert plan_track(audio, store, force=False, overwrite=False).action == "skip"
    audio.write_bytes(b"audio-sin-letra-regrabado-en-kumbiatag")
    assert plan_track(audio, store, force=False, overwrite=False).action == "process"
    store.close()
