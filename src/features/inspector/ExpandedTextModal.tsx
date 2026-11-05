import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X,
  UploadCloud,
  Check,
  FileText,
  Music2,
  Trash2,
  Copy,
  ClipboardPaste,
  Scissors,
  AlignLeft,
} from "lucide-react";

interface ExpandedTextModalProps {
  isOpen: boolean;
  title: string;
  value: string;
  trackTitle?: string;
  isLyrics?: boolean;
  onSave: (newValue: string) => void;
  onClose: () => void;
}

export const ExpandedTextModal: React.FC<ExpandedTextModalProps> = ({
  isOpen,
  title,
  value,
  trackTitle,
  isLyrics = false,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<string>(value);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
  }>({ visible: false, x: 0, y: 0 });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sincronizar el borrador cuando se abre el modal
  useEffect(() => {
    if (isOpen) {
      setDraft(value);
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    }
  }, [isOpen, value]);

  // Cerrar menú contextual al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = () => {
      if (contextMenu.visible) {
        setContextMenu({ visible: false, x: 0, y: 0 });
      }
    };
    window.addEventListener("click", handleClickOutside);
    return () => window.removeEventListener("click", handleClickOutside);
  }, [contextMenu.visible]);

  // Atajos de teclado: Escape para cerrar, Ctrl+Enter para guardar
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        onSave(draft);
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, draft, onSave, onClose]);

  // 1. Copiar texto (selección o todo el contenido si nada está seleccionado)
  const handleCopy = async () => {
    const textarea = textareaRef.current;
    let textToCopy = draft;
    if (textarea && textarea.selectionStart !== textarea.selectionEnd) {
      textToCopy = draft.substring(textarea.selectionStart, textarea.selectionEnd);
    }
    if (!textToCopy) return;

    try {
      await navigator.clipboard.writeText(textToCopy);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 1800);
    } catch {
      // Fallback para entornos con restricciones
      if (textarea) {
        textarea.focus();
        document.execCommand("copy");
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 1800);
      }
    }
  };

  // 2. Pegar texto en la posición del cursor o reemplazar selección
  const handlePaste = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText) return;
      const textarea = textareaRef.current;
      if (textarea) {
        const start = textarea.selectionStart ?? 0;
        const end = textarea.selectionEnd ?? 0;
        const newText = draft.substring(0, start) + clipText + draft.substring(end);
        setDraft(newText);
        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(start + clipText.length, start + clipText.length);
        }, 10);
      } else {
        setDraft(clipText);
      }
    } catch {
      // Fallback
      textareaRef.current?.focus();
      document.execCommand("paste");
    }
  };

  // 3. Cortar texto seleccionado
  const handleCut = async () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    if (start === end) return;
    const selected = draft.substring(start, end);
    try {
      await navigator.clipboard.writeText(selected);
    } catch {
      document.execCommand("copy");
    }
    const newText = draft.substring(0, start) + draft.substring(end);
    setDraft(newText);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start, start);
    }, 10);
  };

  // 4. Seleccionar todo
  const handleSelectAll = () => {
    textareaRef.current?.focus();
    textareaRef.current?.select();
  };

  // 5. Manejo de carga de archivos .txt o .lrc para letras
  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === "string") {
        setDraft(text);
      }
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith(".txt") || file.name.endsWith(".lrc"))) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result;
        if (typeof text === "string") {
          setDraft(text);
        }
      };
      reader.readAsText(file, "UTF-8");
    }
  };

  if (!isOpen) return null;
  if (typeof document === "undefined") return null;

  const linesCount = draft.trim().length === 0 ? 0 : draft.split("\n").length;
  const charsCount = draft.length;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-slate-900/70 dark:bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 md:p-8 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl h-[82vh] bg-white dark:bg-[#0c0f17] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Modal */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-[#07090e] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 dark:text-emerald-400 shadow-sm">
              {isLyrics ? <Music2 className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {title}
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300 font-semibold">
                  Modo Extendido
                </span>
              </div>
              {trackTitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-md">
                  {trackTitle}
                </p>
              )}
            </div>
          </div>

          {/* Acciones de la cabecera */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 hidden sm:flex items-center gap-3 bg-slate-100 dark:bg-white/5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/5">
              <span>{linesCount} líneas</span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span>{charsCount} caracteres</span>
            </div>

            {/* Botón Copiar al Portapapeles */}
            <button
              type="button"
              onClick={handleCopy}
              className={`text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition font-medium active:scale-95 shadow-sm ${
                isCopied
                  ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/40"
                  : "bg-slate-200/70 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15 border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-200"
              }`}
              title="Copiar texto al portapapeles (Ctrl+C)"
            >
              {isCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>¡Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>Copiar</span>
                </>
              )}
            </button>

            {/* Botón Pegar desde el Portapapeles */}
            <button
              type="button"
              onClick={handlePaste}
              className="text-xs text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-200/70 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15 border border-slate-300 dark:border-white/10 transition font-medium active:scale-95 shadow-sm"
              title="Pegar texto desde el portapapeles (Ctrl+V)"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-emerald-500" />
              <span>Pegar</span>
            </button>

            {isLyrics && (
              <label
                className="text-xs text-slate-700 dark:text-slate-200 hover:text-sky-600 dark:hover:text-sky-300 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-200/70 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15 border border-slate-300 dark:border-white/10 cursor-pointer transition font-medium active:scale-95 shadow-sm"
                title="Cargar archivo .txt o .lrc desde tu equipo"
              >
                <UploadCloud className="w-4 h-4 text-sky-500" />
                <span className="hidden sm:inline">Cargar .txt</span>
                <input
                  type="file"
                  accept=".txt,.lrc,text/plain"
                  onChange={handleFileInput}
                  className="hidden"
                />
              </label>
            )}

            {draft.length > 0 && (
              <button
                type="button"
                onClick={() => setDraft("")}
                className="text-xs text-slate-500 hover:text-red-500 flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-red-500/10 transition"
                title="Limpiar todo el texto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Limpiar</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-200/80 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 flex items-center justify-center transition"
              title="Cerrar sin guardar (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Área Principal de Edición */}
        <div
          className="flex-1 p-5 sm:p-6 overflow-hidden flex flex-col bg-slate-100/50 dark:bg-black/40 relative"
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onDrop={handleDrop}
        >
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              // Permitir que Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+A no sean capturados por listeners externos
              e.stopPropagation();
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setContextMenu({
                visible: true,
                x: e.clientX,
                y: e.clientY,
              });
            }}
            placeholder={
              isLyrics
                ? "Escribe o pega la letra completa de la canción aquí, o arrastra un archivo .txt / .lrc..."
                : "Escribe o pega el comentario o dedicatoria aquí..."
            }
            className="flex-1 w-full p-4 sm:p-5 rounded-xl bg-white dark:bg-[#07090f] border border-slate-300 dark:border-white/10 text-slate-900 dark:text-slate-100 text-sm font-mono leading-relaxed placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 resize-none shadow-inner select-text"
            style={{ userSelect: "text", WebkitUserSelect: "text" }}
          />

          {/* Menú Contextual Flotante de Clic Derecho */}
          {contextMenu.visible && (
            <div
              className="fixed z-[10000] w-48 rounded-xl bg-white dark:bg-[#121622] border border-slate-200 dark:border-white/10 shadow-2xl p-1 text-xs font-mono animate-in fade-in zoom-in-95 duration-150"
              style={{ top: contextMenu.y, left: contextMenu.x }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  handleCut();
                  setContextMenu({ visible: false, x: 0, y: 0 });
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition text-left"
              >
                <div className="flex items-center gap-2">
                  <Scissors className="w-3.5 h-3.5 text-slate-400" />
                  <span>Cortar</span>
                </div>
                <span className="text-[10px] text-slate-400">Ctrl+X</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleCopy();
                  setContextMenu({ visible: false, x: 0, y: 0 });
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition text-left"
              >
                <div className="flex items-center gap-2">
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Copiar</span>
                </div>
                <span className="text-[10px] text-slate-400">Ctrl+C</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handlePaste();
                  setContextMenu({ visible: false, x: 0, y: 0 });
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-emerald-600 dark:text-emerald-400 font-bold hover:bg-slate-100 dark:hover:bg-white/10 transition text-left"
              >
                <div className="flex items-center gap-2">
                  <ClipboardPaste className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Pegar</span>
                </div>
                <span className="text-[10px] text-slate-400 font-normal">Ctrl+V</span>
              </button>

              <div className="my-1 border-t border-slate-200 dark:border-white/10" />

              <button
                type="button"
                onClick={() => {
                  handleSelectAll();
                  setContextMenu({ visible: false, x: 0, y: 0 });
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition text-left"
              >
                <div className="flex items-center gap-2">
                  <AlignLeft className="w-3.5 h-3.5 text-slate-400" />
                  <span>Seleccionar todo</span>
                </div>
                <span className="text-[10px] text-slate-400">Ctrl+A</span>
              </button>

              {draft.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft("");
                    setContextMenu({ visible: false, x: 0, y: 0 });
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-rose-500 hover:bg-rose-500/10 transition text-left"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpiar todo</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Pie del Modal con Botones */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-[#07090e] flex-shrink-0">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono hidden sm:inline">
            Presiona <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200 font-bold">Esc</kbd> para salir o <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200 font-bold">Ctrl+Enter</kbd> para aplicar
          </p>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10 transition active:scale-95"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition active:scale-95 shadow-md"
            >
              <Check className="w-4 h-4" />
              <span>Aplicar al Metadato</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
