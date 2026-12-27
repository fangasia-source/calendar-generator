import JSZip from 'jszip';

const OBJECT_URL_REVOKE_DELAY_MS = 60_000;

export interface DownloadFileEntry {
  fileName: string;
  blob: Blob;
}

/**
 * Triggers a browser download for a Blob with a generous revoke delay
 * so slower devices and Safari/iOS can finish reading large PNG/ZIP blobs.
 */
export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, OBJECT_URL_REVOKE_DELAY_MS);
}

/**
 * Packages multiple PNG blobs into a single ZIP file and downloads it once.
 * Avoids browser multi-download blockers and iframe restrictions.
 */
export async function buildZipBlob(
  entries: DownloadFileEntry[],
  onProgress?: (percent: number) => void
): Promise<Blob> {
  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.fileName, entry.blob);
  }
  return zip.generateAsync(
    {
      type: 'blob',
      // PNGs are already compressed; STORE is much faster and uses less RAM on mobile.
      compression: 'STORE',
    },
    (metadata) => {
      if (onProgress) {
        onProgress(Math.round(metadata.percent));
      }
    }
  );
}

/**
 * Converts a Blob into a base64 Data URL (safe fallback for long-press save on iOS).
 */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('圖片轉換失敗'));
      }
    };
    reader.onerror = () => reject(new Error('圖片讀取失敗'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Safely converts an HTMLCanvasElement to a PNG Blob, falling back to toDataURL
 * if toBlob returns null (e.g. older WebKit or memory-constrained mobile browsers).
 */
export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    const fallbackToDataUrl = () => {
      try {
        const dataUrl = canvas.toDataURL('image/png', 1.0);
        const commaIdx = dataUrl.indexOf(',');
        if (commaIdx === -1) {
          reject(new Error('PNG 匯出失敗（檔案為空）'));
          return;
        }
        const binary = atob(dataUrl.slice(commaIdx + 1));
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: 'image/png' });
        if (blob.size > 0) {
          resolve(blob);
        } else {
          reject(new Error('PNG 匯出失敗（檔案為空）'));
        }
      } catch {
        reject(new Error('PNG 匯出失敗（瀏覽器記憶體或權限限制）'));
      }
    };

    if (typeof canvas.toBlob === 'function') {
      try {
        canvas.toBlob(
          (blob) => {
            if (blob && blob.size > 0) {
              resolve(blob);
            } else {
              fallbackToDataUrl();
            }
          },
          'image/png',
          1.0
        );
      } catch {
        fallbackToDataUrl();
      }
    } else {
      fallbackToDataUrl();
    }
  });
}
