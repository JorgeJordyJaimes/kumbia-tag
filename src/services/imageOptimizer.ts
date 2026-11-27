/**
 * Servicio de Optimización Visual de Carátulas para KumbiaTag
 *
 * Mantiene la alta resolución de las carátulas (hasta 2048x2048) para que se vean
 * nítidas en reproductores modernos y pantallas 4K, reduciendo el peso de
 * 3MB - 6MB a ~350KB - 450KB mediante compresión perceptual JPEG a 86%.
 *
 * También genera retratos de artista en WebP de hasta 512 px, que viven solo en
 * `AppData` y nunca se escriben dentro del audio.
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

function renderOptimized(
  file: File,
  maxDimension: number,
  mimeType: "image/jpeg" | "image/webp",
  quality: number
): Promise<ImageOptimizationResult> {
  return new Promise((resolve, reject) => {
    const originalSizeKb = Math.round(file.size / 1024);
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      // Preservar la resolución nativa hasta el máximo permitido.
      // Si la imagen lo supera, se reescala proporcionalmente.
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

      const ctx = canvas.getContext("2d", { alpha: mimeType === "image/webp" });
      if (!ctx) {
        reject(new Error("No se pudo inicializar el contexto 2D del canvas"));
        return;
      }

      // Configuración de interpolación de máxima calidad
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // JPEG no soporta transparencia: fondo blanco sólido.
      if (mimeType === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
      }

      // Dibujar la imagen a la resolución final
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Error al generar el blob optimizado"));
            return;
          }

          const optimizedSizeKb = Math.round(blob.size / 1024);
          const savingsPercent = Math.max(
            0,
            Math.round(
              ((originalSizeKb - optimizedSizeKb) / Math.max(1, originalSizeKb)) * 100
            )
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
          reader.onerror = () =>
            reject(new Error("Error leyendo el resultado de la imagen"));
          reader.readAsDataURL(blob);
        },
        mimeType,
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

export function optimizeCoverImage(
  file: File,
  maxDimension: number = 2048,
  quality: number = 0.86
): Promise<ImageOptimizationResult> {
  return renderOptimized(file, maxDimension, "image/jpeg", quality);
}

export function optimizeArtistPortrait(
  file: File,
  maxDimension: number = 512,
  quality: number = 0.9
): Promise<ImageOptimizationResult> {
  return renderOptimized(file, maxDimension, "image/webp", quality);
}
