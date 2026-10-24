import React, { useEffect, useRef } from "react";
import { usePlayerStore } from "../stores/usePlayerStore";

interface SpectrumVisualizerProps {
  className?: string;
  barColor?: string;
  barWidth?: number;
  gap?: number;
  barCount?: number;
}

export const SpectrumVisualizer: React.FC<SpectrumVisualizerProps> = ({
  className = "w-48 h-6",
  barColor = "#34d399", // emerald-400
  barWidth = 2.5,
  gap = 1.5,
  barCount = 36,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const getFrequencyData = usePlayerStore((s) => s.getFrequencyData);
  const smoothedValuesRef = useRef<number[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let phase = 0;

    // Initialize smoothing array
    if (smoothedValuesRef.current.length !== barCount) {
      smoothedValuesRef.current = new Array(barCount).fill(0.05);
    }

    const render = () => {
      animId = requestAnimationFrame(render);
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const freqData = getFrequencyData();
      const hasRealAudio = freqData && isPlaying && freqData.some((v) => v > 0);

      phase += 0.09;

      const totalBars = barCount;
      const totalWidth = totalBars * (barWidth + gap);
      const startX = Math.max(0, (width - totalWidth) / 2);

      for (let i = 0; i < totalBars; i++) {
        let targetValue = 0.05;

        if (hasRealAudio && freqData) {
          // Logarithmic bin distribution: low bass on the left, mids in center, treble on the right
          const binIndex = Math.min(
            freqData.length - 1,
            Math.floor(Math.pow(i / totalBars, 1.35) * freqData.length)
          );
          const rawByte = freqData[binIndex] || 0;
          targetValue = Math.max(0.06, Math.min(1, rawByte / 240));
        } else if (isPlaying) {
          // Dynamic musical rhythm simulator: strong kick pump, rhythmic conga syncopation and treble sparkles
          const beatKick = Math.pow(Math.max(0, Math.sin(phase * 1.8)), 4);
          const bassWeight = 1 - (i / totalBars) * 0.7;
          const snareSnip = Math.pow(Math.max(0, Math.cos(phase * 1.8 + 0.5)), 6) * ((i / totalBars) > 0.4 ? 0.6 : 0.2);
          const percussiveNoise = (Math.sin(phase * 4.3 + i * 0.9) * 0.15 + 0.15);
          
          targetValue = Math.max(
            0.08,
            Math.min(0.96, beatKick * 0.75 * bassWeight + snareSnip + percussiveNoise)
          );
        } else {
          // Idle resting floor
          targetValue = 0.04;
        }

        // Smooth interpolation for fluid analog-style studio meter dynamics
        const prev = smoothedValuesRef.current[i] ?? 0.05;
        const speed = targetValue > prev ? 0.45 : 0.2; // fast attack, gentle decay
        const currentVal = prev + (targetValue - prev) * speed;
        smoothedValuesRef.current[i] = currentVal;

        const barHeight = Math.max(2, currentVal * height);
        const x = startX + i * (barWidth + gap);
        const y = height - barHeight;

        // Radiant Hardware Dual-Tone Gradient (Emerald glow -> Neon Jade -> Satin White tip)
        const gradient = ctx.createLinearGradient(0, height, 0, 0);
        gradient.addColorStop(0, "#059669"); // emerald-600
        gradient.addColorStop(0.55, barColor); // emerald-400
        gradient.addColorStop(0.92, "#a7f3d0"); // emerald-200
        gradient.addColorStop(1, "#ffffff"); // crisp white specular peak

        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, barWidth, barHeight);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isPlaying, getFrequencyData, barColor, barWidth, gap, barCount]);

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={32}
      className={className}
    />
  );
};
