import React, { useState, useRef, useMemo, useEffect } from "react";
import { X, ChevronDown } from "lucide-react";
import { useEqualizerStore } from "../../stores/useEqualizerStore";
import { EQ_BANDS, EQ_PRESETS } from "../../services/equalizerService";

export const EqualizerModal: React.FC = () => {
  const {
    isOpen,
    isEnabled,
    gains,
    preamp,
    activePreset,
    setIsOpen,
    setIsEnabled,
    setBandGain,
    setPreamp,
    resetGains,
    applyPreset,
  } = useEqualizerStore();

  const [activeTab, setActiveTab] = useState<
    "effects" | "eq" | "volume" | "mixer" | "silence" | "dsp"
  >("eq");
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const presetsRef = useRef<HTMLDivElement>(null);

  // Cerrar menú de preajustes al hacer clic fuera
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (presetsRef.current && !presetsRef.current.contains(e.target as Node)) {
        setIsPresetsOpen(false);
      }
    };
    if (isPresetsOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isPresetsOpen]);

  // Cerrar con Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, setIsOpen]);

  // Generador de Curva Spline SVG para el display superior
  const graphWidth = 620;
  const graphHeight = 100;
  const paddingX = 20;
  const paddingY = 12;

  const points = useMemo(() => {
    const usableW = graphWidth - paddingX * 2;
    const usableH = graphHeight - paddingY * 2;
    const centerY = paddingY + usableH / 2;

    return gains.map((gain, idx) => {
      const x = paddingX + (idx / (gains.length - 1)) * usableW;
      // Invertir Y: +15dB arriba, -15dB abajo
      const y = centerY - (gain / 15) * (usableH / 2);
      return { x, y };
    });
  }, [gains]);

  const splinePath = useMemo(() => {
    if (points.length < 2) return "";
    let d = `M ${points[0].x} ${points[0].y}`;

    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];

      // Interpolación Catmull-Rom a Bézier cúbica
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }, [points]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in select-none">
      <div
        className="relative w-full max-w-[680px] bg-white dark:bg-[#16181b] border border-slate-300 dark:border-[#2b3038] rounded-xl shadow-2xl dark:shadow-[0_20px_60px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden text-slate-800 dark:text-slate-200 font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* =================================================================== */}
        {/* HEADER ESTILO AIMP OBSIDIAN GLASS */}
        {/* =================================================================== */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-100 dark:bg-[#121316] border-b border-slate-200 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            {/* Logo Delta Naranja Estilo AIMP */}
            <svg
              className="w-5 h-5 fill-amber-500 text-amber-500"
              viewBox="0 0 24 24"
            >
              <path d="M12 2L1 21h22L12 2zm0 5.5l7 12.5H5l7-12.5z" />
            </svg>
            <span className="font-sans text-base font-black tracking-widest text-slate-900 dark:text-white">
              AIMP
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
              Efectos de sonido
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/[0.08] transition"
              title="Cerrar ventana"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* =================================================================== */}
        {/* PESTAÑAS EXACTAS DE AIMP */}
        {/* =================================================================== */}
        <div className="flex items-center gap-1 px-3 pt-2 bg-slate-100 dark:bg-[#121316] border-b border-slate-200 dark:border-white/[0.06] text-xs overflow-x-auto">
          {[
            { id: "effects", label: "Efectos de sonido" },
            { id: "eq", label: "Ecualizador" },
            { id: "volume", label: "Volumen" },
            { id: "mixer", label: "Mezclador" },
            { id: "silence", label: "Quitar silencios" },
            { id: "dsp", label: "DSP/VST2" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-t text-xs font-medium transition flex items-center whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-white dark:bg-[#16181b] text-slate-900 dark:text-white border-t border-x border-slate-300 dark:border-white/40 font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-white/[0.03] border-t border-x border-transparent"
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* =================================================================== */}
        {/* CONTENIDO PRINCIPAL: ECUALIZADOR DE 20 BANDAS */}
        {/* =================================================================== */}
        {activeTab === "eq" && (
          <div className="p-4 space-y-3.5">
            {/* Checkbox de Activación */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white">
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 bg-white dark:bg-black/50 text-amber-500 focus:ring-0 focus:ring-offset-0 w-4 h-4 cursor-pointer"
                />
                <span>Activar el ecualizador</span>
              </label>

              {isEnabled ? (
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  ON · {activePreset}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-500 bg-white/[0.04]">
                  BYPASS (Inactivo)
                </span>
              )}
            </div>

            {/* PANTALLA VISUAL / GRÁFICA DE RESPUESTA EN FRECUENCIA */}
            <div className="relative bg-slate-50 dark:bg-[#0d0e10] border border-slate-200 dark:border-[#23272e] rounded-lg p-2 overflow-hidden shadow-inner h-[110px]">
              {/* Líneas Guía de Referencia dB */}
              <div className="absolute right-2 top-2 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                +15.0 dB
              </div>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                0.0 dB
              </div>
              <div className="absolute right-2 bottom-2 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                -15.0 dB
              </div>

              {/* Líneas horizontales punteadas */}
              <div className="absolute left-3 right-16 top-3 border-t border-dashed border-slate-300 dark:border-white/[0.08] pointer-events-none" />
              <div className="absolute left-3 right-16 top-1/2 -translate-y-1/2 border-t border-slate-300 dark:border-white/[0.12] pointer-events-none" />
              <div className="absolute left-3 right-16 bottom-3 border-t border-dashed border-slate-300 dark:border-white/[0.08] pointer-events-none" />

              {/* Curva SVG Dorada AIMP */}
              <svg
                viewBox={`0 0 ${graphWidth} ${graphHeight}`}
                className="w-full h-full overflow-visible"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="eqCurveGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Área bajo la curva */}
                {isEnabled && (
                  <path
                    d={`${splinePath} L ${points[points.length - 1].x} ${graphHeight / 2} L ${points[0].x} ${graphHeight / 2} Z`}
                    fill="url(#eqCurveGradient)"
                  />
                )}

                {/* Trazo de la Curva */}
                <path
                  d={splinePath}
                  fill="none"
                  stroke={isEnabled ? "#F59E0B" : "#475569"}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="transition-colors duration-200 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]"
                />

                {/* Puntos en cada banda */}
                {points.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r={isEnabled ? "2.5" : "1.8"}
                    fill={isEnabled ? "#FBBF24" : "#64748b"}
                  />
                ))}
              </svg>
            </div>

            {/* SECCIÓN DE 20 FADERS / DESLIZADORES CON FRECUENCIAS INTERCALADAS */}
            <div className="relative pt-1 pb-1">
              {/* Escala vertical a la derecha */}
              <div className="absolute right-0 top-6 bottom-6 flex flex-col justify-between text-[10px] font-mono text-slate-500 pl-1 pointer-events-none">
                <span>+15</span>
                <span>0</span>
                <span>-15</span>
              </div>

              {/* Fila de 20 Deslizadores */}
              <div
                style={{ display: "grid", gridTemplateColumns: "repeat(20, minmax(0, 1fr))" }}
                className="gap-1 pr-6 items-center"
              >
                {EQ_BANDS.map((band, idx) => {
                  const gain = gains[idx] ?? 0;
                  const isTopLabel = idx % 2 === 0; // Frecuencias pares arriba, impares abajo

                  return (
                    <div
                      key={band.id}
                      className="flex flex-col items-center justify-between h-[155px]"
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setBandGain(idx, 0); // Clic derecho para reiniciar banda a 0dB
                      }}
                      title={`${band.label} Hz: ${gain > 0 ? `+${gain.toFixed(1)}` : gain.toFixed(1)} dB (Clic derecho o doble clic para reiniciar a 0)`}
                    >
                      {/* Etiqueta Superior (Solo para índices pares: 31, 63, 125...) */}
                      <span
                        className={`text-[9.5px] font-mono h-4 flex items-center justify-center font-bold tracking-tighter ${
                          isTopLabel
                            ? gain !== 0 && isEnabled
                              ? "text-amber-400"
                              : "text-slate-400"
                            : "invisible"
                        }`}
                      >
                        {band.label}
                      </span>

                      {/* Fader Vertical */}
                      <div className="relative flex-1 flex items-center justify-center w-full py-1">
                        {/* Pista de fondo con marcas discretas */}
                        <div className="absolute w-[2px] h-full bg-slate-300 dark:bg-[#24272e] rounded-full" />
                        <div className="absolute w-2 h-[1px] bg-slate-400 dark:bg-white/[0.2] top-1/2 -translate-y-1/2" />

                        {/* Control deslizante nativo orientado verticalmente */}
                        <input
                          type="range"
                          min="-15"
                          max="15"
                          step="0.5"
                          value={gain}
                          disabled={!isEnabled}
                          onDoubleClick={() => setBandGain(idx, 0)}
                          onChange={(e) => setBandGain(idx, parseFloat(e.target.value))}
                          style={{
                            writingMode: "vertical-lr",
                            direction: "rtl",
                          }}
                          className={`w-4 h-full appearance-none bg-transparent cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            isEnabled ? "accent-amber-500" : "accent-slate-500"
                          }`}
                        />
                      </div>

                      {/* Etiqueta Inferior (Solo para índices impares: 43, 87, 175...) */}
                      <span
                        className={`text-[9.5px] font-mono h-4 flex items-center justify-center font-bold tracking-tighter ${
                          !isTopLabel
                            ? gain !== 0 && isEnabled
                              ? "text-amber-400"
                              : "text-slate-400"
                            : "invisible"
                        }`}
                      >
                        {band.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Nota instructiva AIMP */}
              <p className="text-[10px] text-slate-500 text-right pr-6 pt-1 italic">
                * Puede reiniciar los valores con clic derecho del ratón
              </p>
            </div>
          </div>
        )}

        {/* PESTAÑA EFECTOS DE SONIDO */}
        {activeTab === "effects" && (
          <div className="p-6 space-y-4 text-xs text-slate-300">
            <h3 className="font-bold text-sm text-amber-400">Efectos de Sonido Integrados</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 dark:bg-[#0f1114] rounded-lg border border-slate-200 dark:border-white/[0.06] space-y-2">
                <span className="font-semibold text-slate-200">Reverberación / Eco</span>
                <p className="text-[11px] text-slate-500">
                  Simulación acústica espacial para vinilos y grabaciones de época.
                </p>
                <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-white/[0.04] text-slate-400">
                  Próximamente vía Web Audio Convolver
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-[#0f1114] rounded-lg border border-slate-200 dark:border-white/[0.06] space-y-2">
                <span className="font-semibold text-slate-200">Control de Pitch / Velocidad</span>
                <p className="text-[11px] text-slate-500">
                  Corrección de velocidad de prensaje para discos de 45 RPM y 33 RPM.
                </p>
                <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-white/[0.04] text-slate-400">
                  Próximamente vía Web Audio PlaybackRate
                </span>
              </div>
            </div>
          </div>
        )}

        {/* PESTAÑA VOLUMEN Y GANANCIA */}
        {activeTab === "volume" && (
          <div className="p-6 space-y-4 text-xs">
            <div className="space-y-2">
              <label className="font-semibold text-slate-300 flex items-center justify-between">
                <span>Preamplificación (Preamp):</span>
                <span className="font-mono text-amber-400 font-bold">
                  {preamp > 0 ? `+${preamp.toFixed(1)}` : preamp.toFixed(1)} dB
                </span>
              </label>
              <input
                type="range"
                min="-15"
                max="15"
                step="0.5"
                value={preamp}
                onChange={(e) => setPreamp(parseFloat(e.target.value))}
                onDoubleClick={() => setPreamp(0)}
                className="w-full accent-amber-500 bg-white/10 rounded cursor-pointer h-1.5"
              />
              <p className="text-[11px] text-slate-500">
                Ajusta el nivel general de ganancia antes de pasar por los filtros de ecualización para evitar saturación (*clipping*).
              </p>
            </div>
          </div>
        )}

        {/* PESTAÑA MEZCLADOR */}
        {activeTab === "mixer" && (
          <div className="p-6 space-y-3 text-xs text-slate-400">
            <h3 className="font-bold text-sm text-amber-400">Mezclador y Fundido</h3>
            <p className="text-[11px] text-slate-300">
              Control de transición entre pistas con fundido cruzado (*crossfade*) automático para sesiones ininterrumpidas.
            </p>
            <div className="p-3 bg-slate-50 dark:bg-[#0f1114] rounded-lg border border-slate-200 dark:border-white/[0.06] flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-200">Fundido cruzado entre temas</p>
                <p className="text-[10px] text-slate-500">Transición suave al finalizar cada tema</p>
              </div>
              <span className="text-[10px] font-mono text-amber-400 font-bold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                2.0 segundos
              </span>
            </div>
          </div>
        )}

        {/* PESTAÑA QUITAR SILENCIOS */}
        {activeTab === "silence" && (
          <div className="p-6 space-y-3 text-xs text-slate-400">
            <h3 className="font-bold text-sm text-amber-400">Supresión Inteligente de Silencios</h3>
            <p className="text-[11px] text-slate-300">
              Detecta el silencio inicial y final en transferencias de vinilos o cintas magnéticas para un inicio y fin de pista instantáneos.
            </p>
            <div className="p-3 bg-slate-50 dark:bg-[#0f1114] rounded-lg border border-slate-200 dark:border-white/[0.06] space-y-1">
              <p className="font-semibold text-slate-200">Umbral de Detección de Ruido</p>
              <p className="text-[10px] text-slate-500">-50 dB (Calibrado para ruido de fondo y fritura de vinilo)</p>
            </div>
          </div>
        )}

        {/* PESTAÑA DSP Y PROCESAMIENTO */}
        {activeTab === "dsp" && (
          <div className="p-6 space-y-3 text-xs text-slate-400">
            <p className="font-semibold text-slate-200">
              Motor DSP de Audio Web (64-bit IEEE Floating Point):
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-[11px]">
              <li>20 filtros biquad de fase mínima IIR en cascada sin latencia adicional.</li>
              <li>Filtros Low-Shelf (31 Hz) y High-Shelf (22 kHz) para extremos de banda.</li>
              <li>18 filtros Peaking con factor Q de 1.4 calibrados para curvas de alta musicalidad.</li>
              <li>Aceleración de hardware nativa con 0% de carga en CPU durante reposo.</li>
            </ul>
          </div>
        )}

        {/* =================================================================== */}
        {/* FOOTER INFERIOR CON RESTABLECER, PREAJUSTES Y CERRAR */}
        {/* =================================================================== */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-100 dark:bg-[#121316] border-t border-slate-200 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            {/* Botón Restablecer */}
            <button
              type="button"
              onClick={resetGains}
              className="px-3.5 py-1.5 rounded-md bg-white hover:bg-slate-100 dark:bg-[#212429] dark:hover:bg-[#2c3038] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-white/[0.1] text-xs font-semibold transition active:translate-y-[1px] shadow-sm"
            >
              Restablecer
            </button>

            {/* Menú Desplegable de Preajustes */}
            <div className="relative" ref={presetsRef}>
              <button
                type="button"
                onClick={() => setIsPresetsOpen(!isPresetsOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-slate-100 dark:bg-[#212429] dark:hover:bg-[#2c3038] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-white/[0.1] text-xs font-semibold transition active:translate-y-[1px] shadow-sm"
              >
                <span>Preajustes</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isPresetsOpen && (
                <div className="absolute left-0 bottom-full mb-1.5 w-56 rounded-md bg-white dark:bg-[#16181b] border border-slate-200 dark:border-white/[0.12] shadow-xl dark:shadow-2xl z-50 py-1 text-xs">
                  <div className="px-3 py-1 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 dark:border-white/[0.08]">
                    Perfiles de Ecualización
                  </div>
                  {Object.keys(EQ_PRESETS).map((presetName) => (
                    <button
                      key={presetName}
                      type="button"
                      onClick={() => {
                        applyPreset(presetName);
                        setIsPresetsOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition flex items-center justify-between ${
                        activePreset === presetName
                          ? "text-amber-500 font-bold bg-amber-500/10"
                          : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <span>{presetName}</span>
                      {activePreset === presetName && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Botón Cerrar */}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="px-6 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 dark:bg-[#2b3038] dark:hover:bg-[#383e48] text-white text-xs font-bold transition active:translate-y-[1px] shadow-sm"
          >
            Cerrar
          </button>
        </div>

        {/* Franja de Acento AIMP Naranja en la Base */}
        <div className="h-[3px] bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 w-full flex-shrink-0" />
      </div>
    </div>
  );
};
