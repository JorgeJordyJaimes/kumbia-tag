export interface EqBand {
  id: number;
  frequency: number;
  label: string;
  type: BiquadFilterType;
}

export const EQ_BANDS: EqBand[] = [
  { id: 0, frequency: 31, label: "31", type: "lowshelf" },
  { id: 1, frequency: 43, label: "43", type: "peaking" },
  { id: 2, frequency: 63, label: "63", type: "peaking" },
  { id: 3, frequency: 87, label: "87", type: "peaking" },
  { id: 4, frequency: 125, label: "125", type: "peaking" },
  { id: 5, frequency: 175, label: "175", type: "peaking" },
  { id: 6, frequency: 250, label: "250", type: "peaking" },
  { id: 7, frequency: 350, label: "350", type: "peaking" },
  { id: 8, frequency: 500, label: "500", type: "peaking" },
  { id: 9, frequency: 700, label: "700", type: "peaking" },
  { id: 10, frequency: 1000, label: "1,0 k", type: "peaking" },
  { id: 11, frequency: 1400, label: "1,4 k", type: "peaking" },
  { id: 12, frequency: 2000, label: "2,0 k", type: "peaking" },
  { id: 13, frequency: 2800, label: "2,8 k", type: "peaking" },
  { id: 14, frequency: 4000, label: "4,0 k", type: "peaking" },
  { id: 15, frequency: 5600, label: "5,6 k", type: "peaking" },
  { id: 16, frequency: 8000, label: "8,0 k", type: "peaking" },
  { id: 17, frequency: 11200, label: "11,2 k", type: "peaking" },
  { id: 18, frequency: 16000, label: "16,0 k", type: "peaking" },
  { id: 19, frequency: 22000, label: "22,0 k", type: "highshelf" },
];

export const EQ_PRESETS: Record<string, number[]> = {
  Plano: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "Cumbia Costeña": [
    3.5, 4.0, 5.0, 4.5, 3.0, 1.5, 0.0, -1.0, -0.5, 0.5, 1.5, 2.0, 3.0, 4.0, 4.5,
    5.0, 5.5, 6.0, 5.0, 4.0,
  ],
  "Cumbia Andina / Fuzz": [
    4.0, 4.5, 4.0, 3.0, 2.0, 1.0, 0.5, 1.5, 3.0, 4.5, 5.0, 4.5, 3.5, 2.5, 2.0,
    3.0, 4.0, 4.5, 3.5, 2.5,
  ],
  "Realce de Graves": [
    6.5, 6.0, 5.5, 5.0, 4.0, 3.0, 2.0, 1.0, 0.5, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    0.0, 0.0, 0.0, 0.0, 0.0,
  ],
  "Realce Vocal": [
    -1.5, -1.0, -0.5, 0.0, 0.5, 1.0, 2.0, 3.5, 4.5, 5.0, 4.5, 4.0, 3.0, 2.0,
    1.0, 0.5, 0.0, -0.5, -1.0, -1.5,
  ],
  "Chicha Psicodélica": [
    2.5, 3.5, 4.5, 4.0, 2.5, 1.0, 0.5, 1.0, 2.0, 3.0, 3.5, 4.0, 4.5, 3.5, 2.5,
    3.0, 4.5, 5.0, 4.0, 3.0,
  ],
  Discoteca: [
    5.0, 5.5, 6.0, 5.0, 3.5, 1.5, 0.0, -1.0, -1.5, -1.0, 0.0, 1.0, 2.5, 3.5,
    4.5, 5.5, 6.0, 6.5, 5.5, 4.5,
  ],
  Rock: [
    4.0, 3.5, 3.0, 2.0, 0.5, -0.5, -1.0, -0.5, 0.5, 1.5, 2.0, 2.5, 3.0, 3.5,
    4.0, 4.5, 5.0, 5.0, 4.5, 4.0,
  ],
  "Brillante / Fiesta": [
    3.0, 3.5, 4.0, 3.0, 1.5, 0.0, -0.5, -1.0, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5,
    5.5, 6.5, 7.0, 7.5, 6.5, 5.5,
  ],
};

// Singleton Web Audio Engine
let audioContext: AudioContext | null = null;
let mediaSource: MediaElementAudioSourceNode | null = null;
let preGainNode: GainNode | null = null;
let filterNodes: BiquadFilterNode[] = [];
let analyserNode: AnalyserNode | null = null;
let isEngineInitialized = false;

export function getAudioContext(): AudioContext | null {
  return audioContext;
}

export function initEqualizerEngine(audioElement: HTMLAudioElement): boolean {
  if (isEngineInitialized && audioContext) {
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }
    return true;
  }

  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) {
      console.warn("Web Audio API no soportado en este entorno");
      return false;
    }

    audioContext = new AudioCtx();
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }
    mediaSource = audioContext.createMediaElementSource(audioElement);

    // Preamp Gain Node
    preGainNode = audioContext.createGain();
    preGainNode.gain.value = 1.0;

    // Analyser Node para FFT en tiempo real
    analyserNode = audioContext.createAnalyser();
    analyserNode.fftSize = 256;
    analyserNode.smoothingTimeConstant = 0.8;

    // Cadena de 20 filtros Biquad
    filterNodes = EQ_BANDS.map((band) => {
      const filter = audioContext!.createBiquadFilter();
      filter.type = band.type;
      filter.frequency.value = band.frequency;
      // Q calibrado para curvas musicales suaves
      filter.Q.value = band.type === "peaking" ? 1.4 : 1.0;
      filter.gain.value = 0.0;
      return filter;
    });

    // Conectar la cadena de audio:
    // mediaSource -> preGain -> filter[0] -> filter[1] -> ... -> filter[19] -> analyser -> destination
    let currentInput: AudioNode = mediaSource;
    currentInput.connect(preGainNode);
    currentInput = preGainNode;

    for (const filter of filterNodes) {
      currentInput.connect(filter);
      currentInput = filter;
    }

    currentInput.connect(analyserNode);
    analyserNode.connect(audioContext.destination);

    isEngineInitialized = true;
    return true;
  } catch (err) {
    console.error("Error al inicializar motor de ecualización Web Audio:", err);
    return false;
  }
}

export function updateEqualizerGains(gains: number[], isEnabled: boolean, preampDb: number = 0) {
  if (!audioContext || filterNodes.length === 0) return;

  const now = audioContext.currentTime;

  // Actualizar Ganancia Preamp
  if (preGainNode) {
    const linearPreamp = isEnabled ? Math.pow(10, preampDb / 20) : 1.0;
    preGainNode.gain.cancelScheduledValues(now);
    preGainNode.gain.linearRampToValueAtTime(linearPreamp, now + 0.02);
  }

  // Actualizar cada filtro de la cadena
  filterNodes.forEach((node, idx) => {
    const targetGain = isEnabled ? gains[idx] ?? 0 : 0;
    node.gain.cancelScheduledValues(now);
    node.gain.linearRampToValueAtTime(targetGain, now + 0.02);
  });
}

export function resumeAudioContext() {
  if (audioContext && audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }
}

export function getAudioFftData(): Uint8Array | null {
  if (!analyserNode) return null;
  const data = new Uint8Array(analyserNode.frequencyBinCount);
  analyserNode.getByteFrequencyData(data);
  return data;
}
