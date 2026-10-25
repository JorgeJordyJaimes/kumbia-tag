/**
 * Servicio de Optimización Visual de Carátulas para KumbiaTag
 * 
 * Permite mantener la ultra alta resolución (hasta 2048x2048) para que las portadas
 * se vean nítidas en reproductores modernos y pantallas 4K, reduciendo el peso de
 * 3MB - 6MB a solo ~350KB - 450KB mediante compresión perceptual JPEG a 86% de fidelidad
 * con interpolación bicúbica de alta gama y relleno de fondo.
 */

export interface ImageOptimizationResult {
  base64: string;
  dataUrl: string;
  width: number;
  height: number;
  originalSizeKb: number;
  optimizedSizeKb: number;
  savingsPercent: number;
}

export async function optimizeCoverImage(
  file: File,
  maxDimension: number = 2048,
  quality: number = 0.86
): Promise<ImageOptimizationResult> {
  return new Promise((resolve, reject) => {
    const originalSizeKb = Math.round(file.size / 1024);
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      // Preservar la resolución nativa hasta 2048x2048.
      // Si la imagen supera los 2048px (ej. 3000x3000 o 4000x4000), se reescala proporcionalmente.
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) {
        reject(new Error("No se pudo inicializar el contexto 2D del canvas"));
        return;
      }

      // Configuración de interpolación de máxima calidad
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // Fondo blanco sólido para evitar fondos oscuros en imágenes PNG con transparencias
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);

      // Dibujar la imagen a la resolución final
      ctx.drawImage(img, 0, 0, width, height);

      // Comprimir a JPEG con calidad visualmente indistinguible (0.86)
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Error al generar el blob optimizado"));
            return;
          }

          const optimizedSizeKb = Math.round(blob.size / 1024);
          const savingsPercent = Math.max(
            0,
            Math.round(((originalSizeKb - optimizedSizeKb) / Math.max(1, originalSizeKb)) * 100)
          );

          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = reader.result as string;
            const parts = dataUrl.split(",");
            const base64 = (parts[1] || parts[0]).replace(/\s+/g, "");

            resolve({
              base64,
              dataUrl,
              width,
              height,
              originalSizeKb,
              optimizedSizeKb,
              savingsPercent,
            });
          };
          reader.onerror = () => reject(new Error("Error leyendo el resultado de la imagen"));
          reader.readAsDataURL(blob);
        },
        "image/jpeg",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("No se pudo decodificar el archivo de imagen"));
    };

    img.src = objectUrl;
  });
}
