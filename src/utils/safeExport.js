import { saveAs } from 'file-saver';

/**
 * Sanitize a filename segment for cross-browser downloads and ZIP entries.
 */
export const sanitizeFilename = (name, fallback = 'download') => {
  const cleaned = String(name || fallback)
    .replace(/[\\/:*?"<>|\u0000-\u001F]+/g, '_')
    .trim();
  return cleaned || fallback;
};

const blobToDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
    reader.readAsDataURL(blob);
  });

const tryFetchBlob = async (url, options) => {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.blob();
};

/**
 * Fetch an image URL bypassing any non-CORS HTTP cache entry and return a safe data: URL.
 * Returns null if the origin strictly forbids CORS reads so callers never taint export canvases.
 */
export const fetchImageAsDataUrl = async (src, cacheMap = null) => {
  if (!src) return null;
  if (src.startsWith('data:')) return src;
  if (cacheMap?.has(src)) return cacheMap.get(src);

  const task = (async () => {
    // 1. Fetch blob:// or same-origin URL directly; for external URLs use CORS + no-store
    //    so previously cached non-CORS <img> tags never poison canvas exports.
    try {
      const isBlob = src.startsWith('blob:');
      const blob = await tryFetchBlob(
        src,
        isBlob ? undefined : { mode: 'cors', cache: 'no-store' }
      );
      return await blobToDataUrl(blob);
    } catch {
      // Retry HTTP(S) URLs with a cache-busting parameter in case a CDN/proxy ignored no-store
      if (/^https?:\/\//i.test(src)) {
        try {
          const sep = src.includes('?') ? '&' : '?';
          const blob = await tryFetchBlob(`${src}${sep}_cb=${Date.now()}`, {
            mode: 'cors',
            cache: 'no-store',
          });
          return await blobToDataUrl(blob);
        } catch {
          return null;
        }
      }
      return null;
    }
  })();

  const result = await task;
  if (cacheMap && result) cacheMap.set(src, result);
  return result;
};

/**
 * Convert all matching <img> elements inside an offscreen export clone into CORS-safe data: URLs.
 * Any external image that refuses CORS is removed cleanly to prevent canvas SecurityError tainting.
 */
export const inlineCloneImages = async (container, { skipSelector = null, cacheMap = new Map() } = {}) => {
  const imgs = Array.from(container.querySelectorAll('img')).filter(
    (img) => !(skipSelector && img.matches(skipSelector))
  );
  await Promise.all(
    imgs.map(async (img) => {
      const src = img.getAttribute('src') || img.src;
      if (!src || src.startsWith('data:')) return;
      const safeDataUrl = await fetchImageAsDataUrl(src, cacheMap);
      if (safeDataUrl) {
        img.src = safeDataUrl;
        img.removeAttribute('crossorigin');
      } else {
        img.remove();
      }
    })
  );
};

/**
 * Render [data-member-photo="true"] images into high-res top-aligned cover-cropped <canvas> elements
 * using CORS-safe data: URLs so exported ID cards are sharp and never tainted.
 */
export const replaceMemberPhotosWithCanvas = async (container, scale = 5, cacheMap = new Map()) => {
  const photoImgs = Array.from(container.querySelectorAll('img[data-member-photo="true"]'));
  await Promise.all(
    photoImgs.map(async (img) => {
      const logicalW = 70;
      const logicalH = 84;
      const safeDataUrl = await fetchImageAsDataUrl(img.getAttribute('src') || img.src, cacheMap);
      if (!safeDataUrl) {
        const placeholder = document.createElement('div');
        placeholder.style.cssText = `
          width:${logicalW}px;
          height:${logicalH}px;
          border:${img.style.border || '1.5px solid #003366'};
          border-radius:${img.style.borderRadius || '3px'};
          background:#F0F4F8;
          display:flex;
          align-items:center;
          justify-content:center;
          color:#64748B;
          font-size:9px;
          font-weight:700;
        `;
        placeholder.textContent = 'PHOTO';
        img.parentNode?.replaceChild(placeholder, img);
        return;
      }

      await new Promise((resolve) => {
        const source = new Image();
        source.onload = () => {
          const canvasW = logicalW * scale;
          const canvasH = logicalH * scale;
          const c = document.createElement('canvas');
          c.width = canvasW;
          c.height = canvasH;
          c.style.width = `${logicalW}px`;
          c.style.height = `${logicalH}px`;
          c.style.border = img.style.border;
          c.style.borderRadius = img.style.borderRadius;
          c.style.display = 'block';
          const ctx = c.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          const imgRatio = source.naturalWidth / source.naturalHeight;
          const boxRatio = logicalW / logicalH;
          let sw, sh, sx, sy;
          if (imgRatio > boxRatio) {
            sh = source.naturalHeight;
            sw = sh * boxRatio;
            sx = (source.naturalWidth - sw) / 2;
            sy = 0;
          } else {
            sw = source.naturalWidth;
            sh = sw / boxRatio;
            sx = 0;
            sy = 0;
          }
          ctx.drawImage(source, sx, sy, sw, sh, 0, 0, canvasW, canvasH);
          img.parentNode?.replaceChild(c, img);
          resolve();
        };
        source.onerror = () => resolve();
        source.src = safeDataUrl;
      });
    })
  );
};

/**
 * Convert an HTMLCanvasElement to a PNG Blob cleanly across desktop and mobile browsers.
 */
export const canvasToPngBlob = (canvas) =>
  new Promise((resolve, reject) => {
    try {
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
              return;
            }
            try {
              const dataUrl = canvas.toDataURL('image/png', 1.0);
              const bytes = atob(dataUrl.split(',')[1]);
              const arr = new Uint8Array(bytes.length);
              for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
              resolve(new Blob([arr], { type: 'image/png' }));
            } catch (err) {
              reject(err);
            }
          },
          'image/png',
          1.0
        );
      } else {
        const dataUrl = canvas.toDataURL('image/png', 1.0);
        const bytes = atob(dataUrl.split(',')[1]);
        const arr = new Uint8Array(bytes.length);
        for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
        resolve(new Blob([arr], { type: 'image/png' }));
      }
    } catch (err) {
      reject(err);
    }
  });

/**
 * Trigger a reliable PNG file download using Blob + saveAs (works for large PNGs on desktop and mobile).
 */
export const downloadCanvasAsPng = async (canvas, filename) => {
  const blob = await canvasToPngBlob(canvas);
  saveAs(blob, sanitizeFilename(filename, 'download.png'));
};
