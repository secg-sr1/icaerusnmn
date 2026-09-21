/* global cv */

/**
 * Image thresholding utilities using OpenCV.js
 * Based on: https://opencv.org/blog/image-thresholding-using-opencv/
 */

/**
 * Apply thresholding to an image
 * @param {string} imageUrl - URL of the image to process
 * @param {string} method - Thresholding method: 'damage', 'binary', 'binary_inv', 'otsu', 'adaptive_mean', 'adaptive_gaussian'
 * @param {number} thresholdValue - Threshold value (0-255) for binary methods. Default: 127
 * @returns {Promise<string>} - Data URL of the thresholded image
 */
export async function applyThreshold(imageUrl, method = 'binary', thresholdValue = 127) {
  return new Promise((resolve, reject) => {
    // Wait for OpenCV to be ready
    if (typeof cv === 'undefined') {
      // Check if OpenCV is loading
      const checkOpenCV = setInterval(() => {
        if (typeof cv !== 'undefined') {
          clearInterval(checkOpenCV);
          processImage();
        }
      }, 100);

      // Timeout after 10 seconds
      setTimeout(() => {
        clearInterval(checkOpenCV);
        reject(new Error('OpenCV.js failed to load'));
      }, 10000);
    } else {
      processImage();
    }

    function processImage() {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        
        img.onload = () => {
          try {
            // Create canvas to load image
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);

            // Damage visualization: preserve the leaf context, mute unaffected
            // pixels, and highlight brown/necrotic tissue instead of presenting
            // the entire leaf as a black binary silhouette.
            if (method === 'damage') {
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const pixels = imageData.data;

              for (let i = 0; i < pixels.length; i += 4) {
                const red = pixels[i];
                const green = pixels[i + 1];
                const blue = pixels[i + 2];
                const max = Math.max(red, green, blue);
                const min = Math.min(red, green, blue);
                const saturation = max === 0 ? 0 : (max - min) / max;
                const isBackground = max > 238 && saturation < 0.12;
                const isDamaged = !isBackground
                  && saturation > 0.18
                  && red > green * 1.04
                  && green > blue * 1.03
                  && red - blue > 28;

                if (isDamaged) {
                  // Warm red overlay keeps texture visible while making damaged
                  // tissue immediately distinguishable.
                  pixels[i] = Math.round(red * 0.42 + 205 * 0.58);
                  pixels[i + 1] = Math.round(green * 0.42 + 54 * 0.58);
                  pixels[i + 2] = Math.round(blue * 0.42 + 54 * 0.58);
                } else if (!isBackground) {
                  const luminance = red * 0.299 + green * 0.587 + blue * 0.114;
                  pixels[i] = Math.round(red * 0.35 + luminance * 0.65);
                  pixels[i + 1] = Math.round(green * 0.35 + luminance * 0.65);
                  pixels[i + 2] = Math.round(blue * 0.35 + luminance * 0.65);
                }
              }

              ctx.putImageData(imageData, 0, 0);
              resolve(canvas.toDataURL('image/png'));
              return;
            }

            // Convert to OpenCV Mat
            const src = cv.imread(canvas);
            const dst = new cv.Mat();
            let gray = new cv.Mat();

            // Convert to grayscale if needed
            if (src.channels() === 4) {
              cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
            } else if (src.channels() === 3) {
              cv.cvtColor(src, gray, cv.COLOR_RGB2GRAY);
            } else {
              gray.delete();
              gray = src.clone();
            }

            // Apply thresholding based on method
            switch (method) {
              case 'binary':
                cv.threshold(gray, dst, thresholdValue, 255, cv.THRESH_BINARY);
                break;
              case 'binary_inv':
                cv.threshold(gray, dst, thresholdValue, 255, cv.THRESH_BINARY_INV);
                break;
              case 'otsu':
                cv.threshold(gray, dst, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU);
                break;
              case 'adaptive_mean':
                cv.adaptiveThreshold(gray, dst, 255, cv.ADAPTIVE_THRESH_MEAN_C, cv.THRESH_BINARY, 11, 2);
                break;
              case 'adaptive_gaussian':
                cv.adaptiveThreshold(gray, dst, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, 11, 2);
                break;
              default:
                cv.threshold(gray, dst, thresholdValue, 255, cv.THRESH_BINARY);
            }

            // Convert back to RGBA for display
            const colorDst = new cv.Mat();
            cv.cvtColor(dst, colorDst, cv.COLOR_GRAY2RGBA);

            // Draw result to canvas
            cv.imshow(canvas, colorDst);
            const resultUrl = canvas.toDataURL('image/png');

            // Clean up
            src.delete();
            dst.delete();
            gray.delete();
            colorDst.delete();

            resolve(resultUrl);
          } catch (error) {
            reject(error);
          }
        };

        img.onerror = () => {
          reject(new Error('Failed to load image'));
        };

        img.src = imageUrl;
      } catch (error) {
        reject(error);
      }
    }
  });
}

/**
 * Check if OpenCV is loaded
 */
export function isOpenCVReady() {
  return typeof cv !== 'undefined';
}
