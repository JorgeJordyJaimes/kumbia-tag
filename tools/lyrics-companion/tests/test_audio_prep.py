import subprocess
from pathlib import Path
import pytest
from companion import audio_prep

def test_decode_construye_comando_ffmpeg(monkeypatch, tmp_path):
    calls = {}
    def fake_run(cmd, **kw):
        calls["cmd"] = cmd
        calls.update(kw)
        dest.write_bytes(b"wav")
        return subprocess.CompletedProcess(cmd, 0)
    monkeypatch.setattr(audio_prep.subprocess, "run", fake_run)
    dest = tmp_path / "out.wav"
    src = tmp_path / "tema.flac"; src.write_bytes(b"x")
    assert audio_prep.decode_to_wav16k(src, dest) == dest
    assert "ffmpeg" in calls["cmd"][0]
    assert "-ar" in calls["cmd"] and "16000" in calls["cmd"]
    assert "-ac" in calls["cmd"] and "1" in calls["cmd"]
    assert calls["timeout"] == audio_prep.config.FFMPEG_TIMEOUT_SECONDS

def test_decode_lanza_error_si_falla(monkeypatch, tmp_path):
    monkeypatch.setattr(audio_prep.subprocess, "run", lambda cmd, **kw: subprocess.CompletedProcess(cmd, 1, "", "boom"))
    with pytest.raises(audio_prep.AudioPrepError):
        audio_prep.decode_to_wav16k(tmp_path / "a.wav", tmp_path / "b.wav")

def test_decode_timeout_se_convierte_en_audio_prep_error(monkeypatch, tmp_path):
    calls = {}
    def fake_run(cmd, **kw):
        calls["timeout"] = kw.get("timeout")
        raise subprocess.TimeoutExpired(cmd, kw.get("timeout"))
    monkeypatch.setattr(audio_prep.subprocess, "run", fake_run)
    with pytest.raises(audio_prep.AudioPrepError) as exc:
        audio_prep.decode_to_wav16k(tmp_path / "a.flac", tmp_path / "b.wav", timeout=12)
    assert calls["timeout"] == 12
    assert "FFmpeg" in str(exc.value) and "12" in str(exc.value)

def test_separate_vocals_usa_demucs_y_encuentra_vocals(monkeypatch, tmp_path):
    calls = {}
    def fake_run(cmd, **kw):
        calls["cmd"] = cmd
        calls.update(kw)
        vocals = tmp_path / "htdemucs" / "tema" / "vocals.wav"
        vocals.parent.mkdir(parents=True)
        vocals.write_bytes(b"v")
        return subprocess.CompletedProcess(cmd, 0)
    monkeypatch.setattr(audio_prep.subprocess, "run", fake_run)
    src = tmp_path / "tema.flac"; src.write_bytes(b"x")
    out = audio_prep.separate_vocals(src, tmp_path)
    assert out == tmp_path / "htdemucs" / "tema" / "vocals.wav"
    assert "demucs" in calls["cmd"] and "--two-stems=vocals" in calls["cmd"]
    assert calls["timeout"] == audio_prep.config.DEMUCS_TIMEOUT_SECONDS

def test_separate_timeout_se_convierte_en_audio_prep_error(monkeypatch, tmp_path):
    calls = {}
    def fake_run(cmd, **kw):
        calls["timeout"] = kw.get("timeout")
        raise subprocess.TimeoutExpired(cmd, kw.get("timeout"))
    monkeypatch.setattr(audio_prep.subprocess, "run", fake_run)
    with pytest.raises(audio_prep.AudioPrepError) as exc:
        audio_prep.separate_vocals(tmp_path / "tema.flac", tmp_path, timeout=99)
    assert calls["timeout"] == 99
    assert "Demucs" in str(exc.value) and "99" in str(exc.value)
