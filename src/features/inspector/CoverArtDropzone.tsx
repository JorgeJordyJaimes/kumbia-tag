import React from "react";
import { UploadCloud, Trash2 } from "lucide-react";

interface CoverArtDropzoneProps {
  coverBase64: string | null;
  onCoverChange: (base64: string | null) => void;
  isMultiple?: boolean;
}

export const CoverArtDropzone: React.FC<CoverArtDropzoneProps> = ({
  coverBase64,
  onCoverChange,
  isMultiple,
}) => {
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const processFile = (file: File) => {
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        const parts = res.split(",");
        // Limpiar espacios en blanco o saltos de línea para asegurar decodificación perfecta
        const cleanB64 = (parts[1] || parts[0]).replace(/\s+/g, "");
        onCoverChange(cleanB64);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center">
      {/* Outer Machined Enclosure (CNC Double-Bezel Architecture - rounded-lg) */}
      <div className="p-1 rounded-lg bg-black/70 ring-1 ring-white/[0.1] shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_10px_25px_rgba(0,0,0,0.6)]">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="w-44 h-44 rounded-md border border-dashed border-white/10 bg-[#070a0e] flex flex-col items-center justify-center relative overflow-hidden group shadow-inner"
        >
          {coverBase64 ? (
            <>
              <img
                src={coverBase64.startsWith("data:") ? coverBase64 : `data:image/jpeg;base64,${coverBase64}`}
                alt="Carátula Frontal"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center justify-center gap-2">
                <label className="p-2 bg-emerald-500 rounded-md text-slate-950 font-bold cursor-pointer hover:bg-emerald-400 shadow-[0_2px_8px_rgba(52,211,153,0.4)] active:translate-y-[1px] transition-all">
                  <UploadCloud className="w-4 h-4" />
                  <input type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => onCoverChange(null)}
                  className="p-2 bg-red-600 rounded-md text-white hover:bg-red-500 shadow-[0_2px_8px_rgba(244,63,94,0.4)] active:translate-y-[1px] transition-all"
                  title="Eliminar carátula"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <label className="flex flex-col items-center justify-center text-slate-400 cursor-pointer hover:text-white p-4 text-center group">
              <div className="w-10 h-10 rounded-md bg-white/[0.04] ring-1 ring-white/[0.08] flex items-center justify-center mb-2 group-hover:ring-emerald-500/40 group-hover:text-emerald-400 transition-all">
                <UploadCloud className="w-5 h-5 text-slate-400 group-hover:text-emerald-400" />
              </div>
              <span className="text-[11px] font-medium text-slate-300">Arrastra una carátula</span>
              <span className="text-[10px] text-slate-500 font-mono mt-0.5">o haz clic para examinar</span>
              <input type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
            </label>
          )}
        </div>
      </div>
      {isMultiple && (
        <span className="text-[10px] text-amber-400/90 mt-1.5 text-center font-mono font-medium">
          * Se aplicará a las pistas seleccionadas si la modificas
        </span>
      )}
    </div>
  );
};
