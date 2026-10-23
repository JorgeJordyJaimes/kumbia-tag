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
        onCoverChange(parts[1] || parts[0]);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="w-40 h-40 rounded-lg border-2 border-dashed border-studio-border bg-studio-bg flex flex-col items-center justify-center relative overflow-hidden group shadow-inner"
      >
        {coverBase64 ? (
          <>
            <img
              src={coverBase64.startsWith("data:") ? coverBase64 : `data:image/jpeg;base64,${coverBase64}`}
              alt="Carátula Frontal"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
              <label className="p-1.5 bg-emerald-600 rounded text-white cursor-pointer hover:bg-emerald-500 shadow">
                <UploadCloud className="w-4 h-4" />
                <input type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => onCoverChange(null)}
                className="p-1.5 bg-rose-600 rounded text-white hover:bg-rose-500 shadow"
                title="Eliminar carátula"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <label className="flex flex-col items-center justify-center text-studio-textMuted cursor-pointer hover:text-white p-4 text-center">
            <UploadCloud className="w-7 h-7 mb-1 text-studio-border group-hover:text-emerald-400 transition" />
            <span className="text-[10px]">Arrastra carátula o haz clic</span>
            <input type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
          </label>
        )}
      </div>
      {isMultiple && (
        <span className="text-[10px] text-amber-500/80 mt-1 text-center font-mono">
          * Aplicará la carátula a todas las pistas seleccionadas
        </span>
      )}
    </div>
  );
};
