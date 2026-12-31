import React, { useEffect, useRef, useState } from "react";
import { CalendarRange, X } from "lucide-react";
import { formatYearRangeLabel } from "./facets";

interface YearRangeFilterProps {
  bounds: { min: number; max: number } | null;
  yearMin: number | null;
  yearMax: number | null;
  onChange: (min: number | null, max: number | null) => void;
  onClear: () => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

const RANGE_INPUT_CLASS =
  "pointer-events-none absolute inset-x-0 top-1/2 z-10 h-5 w-full -translate-y-1/2 appearance-none bg-transparent outline-none " +
  "[&::-webkit-slider-runnable-track]:bg-transparent " +
  "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 " +
  "[&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full " +
  "[&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-emerald-600 [&::-webkit-slider-thumb]:bg-white " +
  "[&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:transition-transform " +
  "active:[&::-webkit-slider-thumb]:scale-110 active:[&::-webkit-slider-thumb]:cursor-grabbing " +
  "focus-visible:[&::-webkit-slider-thumb]:ring-2 focus-visible:[&::-webkit-slider-thumb]:ring-emerald-400/70 " +
  "dark:[&::-webkit-slider-thumb]:border-emerald-400 dark:[&::-webkit-slider-thumb]:bg-[#0c1015]";

/**
 * Filtro inicial por año o intervalo de años: dos campos numéricos exactos y
 * un deslizador de doble tirador (estilo segmentación de Power BI).
 */
export const YearRangeFilter: React.FC<YearRangeFilterProps> = ({
  bounds,
  yearMin,
  yearMax,
  onChange,
  onClear,
}) => {
  const effectiveMin = bounds
    ? clamp(yearMin ?? bounds.min, bounds.min, bounds.max)
    : 0;
  const effectiveMax = bounds
    ? clamp(yearMax ?? bounds.max, bounds.min, bounds.max)
    : 0;
  const active = yearMin !== null || yearMax !== null;

  const [minDraft, setMinDraft] = useState(String(effectiveMin));
  const [maxDraft, setMaxDraft] = useState(String(effectiveMax));
  const minFocusedRef = useRef(false);
  const maxFocusedRef = useRef(false);

  useEffect(() => {
    if (!minFocusedRef.current) setMinDraft(String(effectiveMin));
  }, [effectiveMin]);

  useEffect(() => {
    if (!maxFocusedRef.current) setMaxDraft(String(effectiveMax));
  }, [effectiveMax]);

  if (!bounds) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2 dark:border-white/[0.10] dark:bg-[#0c1015]">
        <div className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          <CalendarRange className="h-3 w-3" aria-hidden="true" />
          <span>Año / intervalo</span>
        </div>
        <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
          Sin años registrados en las pistas.
        </p>
      </div>
    );
  }

  const emit = (rawMin: number, rawMax: number) => {
    let min = Math.trunc(clamp(rawMin, bounds.min, bounds.max));
    let max = Math.trunc(clamp(rawMax, bounds.min, bounds.max));
    if (min > max) {
      const swap = min;
      min = max;
      max = swap;
    }
    if (min <= bounds.min && max >= bounds.max) {
      onChange(null, null);
    } else {
      onChange(min, max);
    }
  };

  const commitMin = (raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) {
      setMinDraft(String(effectiveMin));
      return;
    }
    const nextMin = clamp(parsed, bounds.min, effectiveMax);
    setMinDraft(String(nextMin));
    setMaxDraft(String(effectiveMax));
    emit(nextMin, effectiveMax);
  };

  const commitMax = (raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) {
      setMaxDraft(String(effectiveMax));
      return;
    }
    const nextMax = clamp(parsed, effectiveMin, bounds.max);
    setMinDraft(String(effectiveMin));
    setMaxDraft(String(nextMax));
    emit(effectiveMin, nextMax);
  };

  const span = Math.max(1, bounds.max - bounds.min);
  const minPercent = ((effectiveMin - bounds.min) / span) * 100;
  const maxPercent = ((effectiveMax - bounds.min) / span) * 100;

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2 dark:border-white/[0.10] dark:bg-[#0c1015]">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          <CalendarRange className="h-3 w-3" aria-hidden="true" />
          <span>Año / intervalo</span>
        </span>
        {active ? (
          <button
            type="button"
            onClick={onClear}
            title="Quitar filtro de año"
            className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-mono text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
          >
            <X className="h-2.5 w-2.5" aria-hidden="true" />
            Limpiar
          </button>
        ) : (
          <span className="text-[9px] font-mono text-slate-400 dark:text-slate-500">
            Todos
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <label className="sr-only" htmlFor="explorer-year-min">
          Año mínimo
        </label>
        <input
          id="explorer-year-min"
          type="number"
          min={bounds.min}
          max={bounds.max}
          step={1}
          value={minDraft}
          onFocus={(e) => {
            minFocusedRef.current = true;
            e.currentTarget.select();
          }}
          onChange={(e) => setMinDraft(e.target.value)}
          onBlur={(e) => {
            minFocusedRef.current = false;
            commitMin(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className="w-full min-w-0 rounded-md border border-slate-300 bg-white px-1.5 py-1 text-center font-mono text-[11px] font-semibold tabular-nums text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/40 dark:border-white/[0.12] dark:bg-[#0c1015] dark:text-slate-100"
        />
        <span className="flex-shrink-0 font-mono text-[11px] text-slate-400">–</span>
        <label className="sr-only" htmlFor="explorer-year-max">
          Año máximo
        </label>
        <input
          id="explorer-year-max"
          type="number"
          min={bounds.min}
          max={bounds.max}
          step={1}
          value={maxDraft}
          onFocus={(e) => {
            maxFocusedRef.current = true;
            e.currentTarget.select();
          }}
          onChange={(e) => setMaxDraft(e.target.value)}
          onBlur={(e) => {
            maxFocusedRef.current = false;
            commitMax(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className="w-full min-w-0 rounded-md border border-slate-300 bg-white px-1.5 py-1 text-center font-mono text-[11px] font-semibold tabular-nums text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/40 dark:border-white/[0.12] dark:bg-[#0c1015] dark:text-slate-100"
        />
      </div>

      <div className="relative mt-2 h-5">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-slate-300 dark:bg-white/15" />
        <div
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-emerald-500"
          style={{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }}
        />
        <input
          type="range"
          min={bounds.min}
          max={bounds.max}
          step={1}
          value={effectiveMin}
          aria-label="Año mínimo"
          onChange={(e) => {
            const nextMin = clamp(
              Number.parseInt(e.target.value, 10),
              bounds.min,
              effectiveMax
            );
            emit(nextMin, effectiveMax);
          }}
          className={RANGE_INPUT_CLASS}
        />
        <input
          type="range"
          min={bounds.min}
          max={bounds.max}
          step={1}
          value={effectiveMax}
          aria-label="Año máximo"
          onChange={(e) => {
            const nextMax = clamp(
              Number.parseInt(e.target.value, 10),
              effectiveMin,
              bounds.max
            );
            emit(effectiveMin, nextMax);
          }}
          className={RANGE_INPUT_CLASS}
        />
      </div>

      <div className="mt-0.5 flex items-center justify-between gap-2 text-[9px] font-mono text-slate-400 dark:text-slate-500">
        <span>{bounds.min}</span>
        <span
          className={`truncate text-center font-semibold ${
            active
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          {active ? formatYearRangeLabel(yearMin, yearMax, bounds) : "Todos"}
        </span>
        <span>{bounds.max}</span>
      </div>
    </div>
  );
};
