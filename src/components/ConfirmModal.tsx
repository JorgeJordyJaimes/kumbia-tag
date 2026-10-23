import React from "react";
import { AlertTriangle, Info, X } from "lucide-react";
import { Button } from "./Button";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "primary" | "warning";
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  variant = "primary",
  onConfirm,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      {/* Double-Bezel Obsidian Enclosure */}
      <div className="bg-gradient-to-b from-[#101720] via-[#0b1016] to-[#070a0e] ring-1 ring-white/[0.12] rounded-2xl shadow-[0_25px_60px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.18)] max-w-md w-full overflow-hidden text-xs">
        {/* Header */}
        <div className="p-4 border-b border-white/[0.08] flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-2.5">
            {variant === "danger" || variant === "warning" ? (
              <div className="p-1.5 rounded-xl bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/30">
                <AlertTriangle className="w-4 h-4" />
              </div>
            ) : (
              <div className="p-1.5 rounded-xl bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30">
                <Info className="w-4 h-4" />
              </div>
            )}
            <h3 className="font-bold text-sm text-white tracking-tight">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.08] transition active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 text-slate-300 space-y-2 leading-relaxed">
          <p>{message}</p>
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-black/50 border-t border-white/[0.08] flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {cancelText}
          </Button>
          <Button
            variant={variant === "danger" ? "danger" : "primary"}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
};
