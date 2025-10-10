/**
 * Converts a File object to a base64 data URL string.
 * @param file The file to convert.
 * @returns A promise that resolves with the data URL.
 */
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as data URL.'));
      }
    };
    reader.onerror = (error) => reject(error);
  });
};

/**
 * Extracts the base64 encoded part of a data URL string.
 * @param dataUrl The data URL string (e.g., "data:image/png;base64,...").
 * @returns The base64 encoded string.
 */
export const dataUrlToBase64 = (dataUrl: string): string => {
    const parts = dataUrl.split(',');
    if (parts.length === 2) {
        return parts[1];
    }
    // Return the original string if it's not a valid data URL,
    // assuming it might already be a base64 string.
    return dataUrl;
};

/**
 * Extracts the MIME type from a data URL string.
 * @param dataUrl The data URL string.
 * @returns The MIME type (e.g., "image/png") or a default.
 */
export const getMimeTypeFromDataUrl = (dataUrl: string): string => {
    const matches = dataUrl.match(/^data:(.*?);/);
    return matches ? matches[1] : 'image/png'; // Default to png if not found
}

/**
 * Takes an image URL and forces it to be a pure black and white mask.
 * This sanitizes AI output to prevent issues with CSS masking.
 * @param imageUrl The potentially imperfect mask image data URL.
 * @returns A promise that resolves with a pure black and white PNG data URL.
 */
export const binarizeMaskImage = (imageUrl: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return reject(new Error('Could not get canvas context for binarization.'));
      }
      canvas.width = image.width;
      canvas.height = image.height;
      ctx.drawImage(image, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      for (let i = 0; i < data.length; i += 4) {
        // Simple luminance calculation (Y = 0.299R + 0.587G + 0.114B)
        const luminance = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        
        // Thresholding: if luminance is > 50% (128), it's white, otherwise black.
        const value = luminance > 128 ? 255 : 0;
        
        data[i] = value;     // red
        data[i + 1] = value; // green
        data[i + 2] = value; // blue
        data[i + 3] = 255;   // alpha (fully opaque)
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    image.onerror = () => reject(new Error('Failed to load image for binarization.'));
    image.src = imageUrl;
  });
};


/**
 * Crops an image using a mask.
 * @param imageUrl The source image data URL.
 * @param maskUrl The mask data URL (white on black).
 * @returns A promise that resolves with the cropped image as a base64 data URL.
 */
export const cropImageWithMask = (imageUrl: string, maskUrl: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const mask = new Image();
      mask.crossOrigin = 'anonymous';
      mask.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Could not get canvas context.'));
        }
        canvas.width = image.width;
        canvas.height = image.height;

        // Draw the mask to get its bounding box
        const maskCanvas = document.createElement('canvas');
        const maskCtx = maskCanvas.getContext('2d');
        if(!maskCtx) return reject('Could not get mask canvas context');
        maskCanvas.width = image.width;
        maskCanvas.height = image.height;
        maskCtx.drawImage(mask, 0, 0, image.width, image.height);
        const pixels = maskCtx.getImageData(0, 0, image.width, image.height);
        let minX = image.width, minY = image.height, maxX = -1, maxY = -1;
        for (let i = 0; i < pixels.data.length; i += 4) {
          // Check for non-black pixels (mask area)
          if (pixels.data[i] > 0 || pixels.data[i+1] > 0 || pixels.data[i+2] > 0) {
            const x = (i / 4) % image.width;
            const y = Math.floor((i / 4) / image.width);
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
          }
        }

        if (maxX === -1) { // Empty mask
          return resolve('');
        }

        const cropWidth = maxX - minX;
        const cropHeight = maxY - minY;
        
        // Final canvas for cropped result
        canvas.width = cropWidth;
        canvas.height = cropHeight;

        // Draw original image
        ctx.drawImage(image, 0, 0);
        // Apply mask
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(mask, 0, 0);
        
        // Create final cropped image
        const finalCanvas = document.createElement('canvas');
        const finalCtx = finalCanvas.getContext('2d');
        if(!finalCtx) return reject('Could not get final canvas context');
        finalCanvas.width = cropWidth;
        finalCanvas.height = cropHeight;
        finalCtx.drawImage(canvas, minX, minY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
        
        resolve(finalCanvas.toDataURL('image/png'));
      };
      mask.onerror = () => reject(new Error('Failed to load mask image.'));
      mask.src = maskUrl;
    };
    image.onerror = () => reject(new Error('Failed to load source image.'));
    image.src = imageUrl;
  });
};