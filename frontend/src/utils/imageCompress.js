/**
 * Recorta al centro en formato 1:1 y comprime a WebP (200x200, < 70 KB) en el navegador.
 */
export function compressProfileImage(file, maxSizePx = 200) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Elegí una imagen válida (JPG, PNG o WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen elegida.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.onload = () => {
        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - minSide) / 2);
        const sy = Math.max(0, (img.height - minSide) / 2);

        const canvas = document.createElement('canvas');
        canvas.width = maxSizePx;
        canvas.height = maxSizePx;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Tu navegador no permite procesar imágenes.'));
          return;
        }
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, maxSizePx, maxSizePx);

        let dataUrl = canvas.toDataURL('image/webp', 0.78);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.76);
        }
        if (dataUrl.length > 82000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.58);
        }
        if (dataUrl.length > 85000) {
          reject(new Error('La foto sigue siendo muy pesada; probá con otra imagen.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
