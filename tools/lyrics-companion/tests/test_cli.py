from companion import cli

def test_parser_reconoce_todas_las_opciones():
    p = cli.build_parser()
    ns = p.parse_args(["C:/musica", "--forzar", "--sobrescribir", "--sin-separar",
                       "--sin-vad", "--limite", "10", "--modelo", "medium", "--solo-listar"])
    assert ns.carpeta == "C:/musica"
    assert ns.forzar and ns.sobrescribir and ns.sin_separar and ns.sin_vad and ns.solo_listar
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


def test_main_estado_corrupto_avisa_y_renombra(tmp_path, monkeypatch, capsys):
    audio = tmp_path / "a.mp3"; audio.write_bytes(b"x")
    state_dir = tmp_path / "estado"
    state_dir.mkdir()
    (state_dir / "estado.json").write_text("{roto", encoding="utf-8")
    monkeypatch.setenv("KUMBIA_COMPANION_STATE_DIR", str(state_dir))
    code = cli.main([str(tmp_path), "--solo-listar"])
    assert code == 1
    out = capsys.readouterr().out
    assert "corrupto" in out.lower()
    assert list(state_dir.glob("estado.json.corrupt-*"))


def test_main_pasa_sin_vad_al_options(tmp_path, monkeypatch, capsys):
    audio = tmp_path / "a.mp3"; audio.write_bytes(b"x")
    monkeypatch.setenv("KUMBIA_COMPANION_STATE_DIR", str(tmp_path / "estado"))
    seen = {}
    def fake_run_batch(carpeta, store, opts, **kwargs):
        seen["vad"] = opts.vad
        from companion.pipeline import Report
        return Report([])
    monkeypatch.setattr(cli, "run_batch", fake_run_batch)
    assert cli.main([str(tmp_path), "--sin-vad"]) == 0
    assert seen["vad"] is False


def test_main_muestra_aviso_de_separacion_fallida(tmp_path, monkeypatch, capsys):
    audio = tmp_path / "a.mp3"; audio.write_bytes(b"x")
    monkeypatch.setenv("KUMBIA_COMPANION_STATE_DIR", str(tmp_path / "estado"))
    def fake_run_batch(carpeta, store, opts, **kwargs):
        from companion.pipeline import Report, Result
        return Report([Result(audio, "hecho", message="separación fallida (x)",
                              separation_failed=True)])
    monkeypatch.setattr(cli, "run_batch", fake_run_batch)
    assert cli.main([str(tmp_path)]) == 0
    out = capsys.readouterr().out
    assert "Resumen: 1 pista(s)" in out
    assert "Aviso: 1 pista(s)" in out


def test_main_aborto_de_lote_muestra_error_y_devuelve_1(tmp_path, monkeypatch, capsys):
    audio = tmp_path / "a.mp3"; audio.write_bytes(b"x")
    monkeypatch.setenv("KUMBIA_COMPANION_STATE_DIR", str(tmp_path / "estado"))
    def fake_run_batch(carpeta, store, opts, **kwargs):
        from companion.pipeline import BatchAbortError
        raise BatchAbortError("Demucs falló en 3 pistas seguidas; se aborta el lote")
    monkeypatch.setattr(cli, "run_batch", fake_run_batch)
    assert cli.main([str(tmp_path)]) == 1
    out = capsys.readouterr().out
    assert "Error:" in out and "se aborta el lote" in out

def test_requirements_fija_versiones_clave():
    from pathlib import Path
    req = (Path(__file__).resolve().parents[1] / "requirements.txt").read_text(encoding="utf-8")
    for pin in ("torch==2.11.0+cu128", "torchaudio==2.11.0+cu128",
                "demucs==4.1.0", "faster-whisper==1.2.1", "av==18.1.1",
                "mutagen==1.48.1", "pytest==9.2.0"):
        assert pin in req
