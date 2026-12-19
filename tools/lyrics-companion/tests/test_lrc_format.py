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
