import React from "react";
import { Input } from "../../components/Input";

interface PatternInputProps {
  pattern: string;
  onChange: (value: string) => void;
}

export const PatternInput: React.FC<PatternInputProps> = ({ pattern, onChange }) => {
  const insertToken = (token: string) => {
    onChange(pattern + token);
  };

  const tokens = ["%artist%", "%title%", "%album%", "%track%", "%year%", "%bpm%", "%key%"];
  const formatters = ["$upper()", "$lower()", "$caps()"];

  return (
    <div className="space-y-3">
      <Input
        label="Patrón de Renombrado"
        value={pattern}
        onChange={(e) => onChange(e.target.value)}
        placeholder="%artist% - %title%"
        className="font-mono text-sm"
      />

      {/* Quick Pills */}
      <div className="flex flex-wrap gap-1.5 items-center select-none">
        <span className="text-[10px] text-slate-500 dark:text-studio-textMuted uppercase font-mono mr-1">Tokens:</span>
        {tokens.map((tok) => (
          <button
            key={tok}
            type="button"
            onClick={() => insertToken(tok)}
            className="px-2 py-0.5 rounded bg-slate-100 dark:bg-studio-hover text-[11px] font-mono text-emerald-600 dark:text-emerald-400 border border-slate-300 dark:border-emerald-500/20 hover:border-emerald-500/50 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition"
          >
            {tok}
          </button>
        ))}

        <span className="text-[10px] text-slate-500 dark:text-studio-textMuted uppercase font-mono ml-2 mr-1">Formato:</span>
        {formatters.map((fn) => (
          <button
            key={fn}
            type="button"
            onClick={() => insertToken(fn)}
            className="px-2 py-0.5 rounded bg-slate-100 dark:bg-studio-hover text-[11px] font-mono text-sky-600 dark:text-sky-400 border border-slate-300 dark:border-sky-500/20 hover:border-sky-500/50 hover:bg-sky-50 dark:hover:bg-sky-500/10 transition"
          >
            {fn}
          </button>
        ))}
      </div>
    </div>
  );
};
