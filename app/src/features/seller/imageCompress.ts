/**
 * 上傳圖片先在瀏覽器壓縮（4 號，2026-12-04）。
 * 手機拍的照片常常 2–5 MB，直接存會塞爆本機儲存與雲端（每本書資料上限約 1.5 MB）。
 * 所以接受最大 MAX_UPLOAD_BYTES 的原始檔，縮到長邊 maxSide 像素、轉成 JPEG，
 * 再逐步降低畫質直到不超過 maxBytes。原始檔不會上傳或保存。
 */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

export interface CompressOptions { maxSide: number; maxBytes: number }

/** data URL 實際佔用的位元組（base64 約 4:3） */
export function dataUrlBytes(url: string): number {
  const i = url.indexOf(',');
  return Math.floor((url.length - i - 1) * 3 / 4);
}

/** 依長邊等比例縮小，不放大 */
export function fitSize(w: number, h: number, maxSide: number): { w: number; h: number } {
  const scale = Math.min(1, maxSide / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
    img.src = url;
  });
}

/** 讀不到或壓不下來就丟錯，由畫面顯示錯誤訊息 */
export async function compressImage(file: File, { maxSide, maxBytes }: CompressOptions): Promise<string> {
  const img = await loadImage(file);
  let side = maxSide;
  for (let round = 0; round < 4; round++) {
    const { w, h } = fitSize(img.naturalWidth, img.naturalHeight, side);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.fillStyle = '#fff'; // 透明背景（PNG）轉 JPEG 時填白
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    for (const q of [0.85, 0.75, 0.65, 0.55, 0.45]) {
      const url = canvas.toDataURL('image/jpeg', q);
      if (url.startsWith('data:image/jpeg') && dataUrlBytes(url) <= maxBytes) return url;
    }
    side = Math.round(side * 0.75); // 還是太大：再縮小一點
  }
  throw new Error('too-large');
}
