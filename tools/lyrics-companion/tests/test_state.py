from pathlib import Path
import pytest
from companion.state import (
    EstadoBloqueadoError,
    EstadoCorruptoError,
    EstadoStore,
    TrackState,
    STATUS_HECHO,
    STATUS_SIN_VOZ,
)

def test_set_get_y_persistencia_entre_instancias(tmp_path):
    audio = tmp_path / "tema.mp3"
    audio.write_bytes(b"abc")
    store_path = tmp_path / "estado.json"
    store = EstadoStore(store_path)
    store.set(audio, TrackState(size=3, mtime_ns=audio.stat().st_mtime_ns,
                                status=STATUS_HECHO, created_by_companion=True,
                                alignment="word"))
    store.close()
    again = EstadoStore(store_path)
    entry = again.get(audio)
    again.close()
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


def test_json_corrupto_se_renombra_y_lanza_error_en_espanol(tmp_path):
    path = tmp_path / "estado.json"
    path.write_text("{esto no es json", encoding="utf-8")
    with pytest.raises(EstadoCorruptoError) as exc:
        EstadoStore(path)
    assert "corrupto" in str(exc.value).lower()
    assert not path.exists()
    backups = list(tmp_path.glob("estado.json.corrupt-*"))
    assert len(backups) == 1
    assert backups[0].read_text(encoding="utf-8") == "{esto no es json"
    # el bloqueo se libera al fallar la carga
    nuevo = EstadoStore(path)
    assert nuevo.entries() == {}
    nuevo.close()


def test_json_raiz_no_es_objeto_se_renombra(tmp_path):
    path = tmp_path / "estado.json"
    path.write_text("[1, 2, 3]", encoding="utf-8")
    with pytest.raises(EstadoCorruptoError):
        EstadoStore(path)
    assert list(tmp_path.glob("estado.json.corrupt-*"))


def test_utf8_invalido_se_renombra_y_lanza_error(tmp_path):
    path = tmp_path / "estado.json"
    path.write_bytes(b"\xff\xfe\x00roto")
    with pytest.raises(EstadoCorruptoError) as exc:
        EstadoStore(path)
    assert "UTF-8" in str(exc.value)
    backups = list(tmp_path.glob("estado.json.corrupt-*"))
    assert len(backups) == 1
    assert backups[0].read_bytes() == b"\xff\xfe\x00roto"


def test_bloqueo_exclusivo_impide_segunda_instancia_y_se_libera(tmp_path):
    path = tmp_path / "estado.json"
    store = EstadoStore(path)
    with pytest.raises(EstadoBloqueadoError) as exc:
        EstadoStore(path)
    assert "Otro proceso" in str(exc.value)
    store.close()
    again = EstadoStore(path)
    again.close()
    # el lock también se libera con el context manager
    with EstadoStore(path) as third:
        assert third.entries() == {}
    fourth = EstadoStore(path)
    fourth.close()


def test_get_stale_y_get_any_tras_cambiar_el_audio(tmp_path):
    audio = tmp_path / "tema.mp3"
    audio.write_bytes(b"abc")
    store = EstadoStore(tmp_path / "estado.json")
    store.set(audio, TrackState(size=3, mtime_ns=audio.stat().st_mtime_ns,
                                status=STATUS_HECHO, created_by_companion=True))
    audio.write_bytes(b"audio-retagueado-mas-largo")
    assert store.get(audio) is None
    stale = store.get_stale(audio)
    assert stale is not None and stale.created_by_companion is True
    assert store.get_any(audio) is stale
    store.close()
