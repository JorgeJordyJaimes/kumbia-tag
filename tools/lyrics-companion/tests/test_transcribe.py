from companion import config
from companion.lrc_format import Word
from companion.transcribe import Transcriber, segment_from_raw


class FakeModel:
    def __init__(self):
        self.calls = []

    def transcribe(self, path, **kwargs):
        self.calls.append((path, kwargs))
        return [], None


def _transcriber_with_fake(**kwargs):
    t = Transcriber(**kwargs)
    model = FakeModel()
    t._model = model
    return t, model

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


def test_vad_por_defecto_usa_parametros_relajados():
    t, model = _transcriber_with_fake()
    assert t.transcribe("voz.wav") == []
    kwargs = model.calls[0][1]
    assert kwargs["vad_filter"] is True
    assert kwargs["vad_parameters"] == config.VAD_PARAMETERS
    assert kwargs["vad_parameters"]["threshold"] < 0.5
    assert kwargs["vad_parameters"]["min_silence_duration_ms"] <= 500


def test_vad_se_puede_desactivar_en_transcriber_o_por_llamada():
    t, model = _transcriber_with_fake(vad=False)
    t.transcribe("voz.wav")
    kwargs = model.calls[0][1]
    assert kwargs["vad_filter"] is False
    assert "vad_parameters" not in kwargs

    t2, model2 = _transcriber_with_fake(vad=True)
    t2.transcribe("voz.wav", vad=False)
    assert model2.calls[0][1]["vad_filter"] is False
    assert "vad_parameters" not in model2.calls[0][1]
