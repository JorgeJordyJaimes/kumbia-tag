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
