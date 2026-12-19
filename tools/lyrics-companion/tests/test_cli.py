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
