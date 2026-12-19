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
