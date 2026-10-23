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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let phase = 0;

    const render = () => {
      animId = requestAnimationFrame(render);
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const freqData = getFrequencyData();
      const hasRealAudio = freqData && isPlaying && freqData.some((v) => v > 0);

      phase += 0.08;

      const totalBars = barCount;
      const totalWidth = totalBars * (barWidth + gap);
      const startX = Math.max(0, (width - totalWidth) / 2);

      for (let i = 0; i < totalBars; i++) {
        let value = 0;

        if (hasRealAudio && freqData) {
          // Map bar index to frequency bin
          const binIndex = Math.floor((i / totalBars) * (freqData.length * 0.75));
          value = freqData[binIndex] / 255;
        } else if (isPlaying) {
          // Fallback dynamic reactive equalizer animation
          const sineWave = Math.sin(phase + i * 0.25) * 0.5 + 0.5;
          const noise = Math.sin(phase * 1.5 + i * 0.6) * 0.3;
          value = Math.max(0.08, Math.min(0.95, sineWave * 0.7 + noise * 0.3));
        } else {
          // Idle state
          value = 0.05;
        }

        const barHeight = Math.max(2, value * height);
        const x = startX + i * (barWidth + gap);
        const y = height - barHeight;

        // Gradient for bars (music bee teal to emerald)
        const gradient = ctx.createLinearGradient(0, height, 0, 0);
        gradient.addColorStop(0, "#10b981"); // emerald-500
        gradient.addColorStop(0.7, barColor);
        gradient.addColorStop(1, "#6ee7b7"); // emerald-300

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
