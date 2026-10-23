import React from "react";
import { X } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "4xl";
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  maxWidth = "2xl",
}) => {
  if (!isOpen) return null;

  const maxWidthClass = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "4xl": "max-w-4xl",
  }[maxWidth];

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      {/* Outer Shell: Double-Bezel Obsidian Glass Enclosure */}
      <div
        className={`bg-gradient-to-b from-[#0f161f] via-[#0a0f15] to-[#06090d] ring-1 ring-white/[0.12] rounded-2xl w-full ${maxWidthClass} max-h-[88vh] flex flex-col shadow-[0_30px_70px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.18)] overflow-hidden animate-in fade-in zoom-in-95 duration-200`}
      >
        {/* Header */}
        <div className="p-4 border-b border-white/[0.08] flex items-center justify-between bg-black/40 backdrop-blur-xl">
          <div className="flex items-center gap-2.5">
            {icon}
            <div>
              <h2 className="text-sm font-bold text-white tracking-tight">{title}</h2>
              {subtitle && <p className="text-[11px] text-slate-400 font-mono mt-0.5">{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.08] transition-all active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">{children}</div>

        {/* Footer */}
        {footer && <div className="p-3.5 border-t border-white/[0.08] bg-black/40">{footer}</div>}
      </div>
    </div>
  );
};
