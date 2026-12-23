/* Makes a photo ready for the web before it is sent: at most 1600 px on its long side, as WebP, or JPEG in
   browsers that cannot write WebP (Safari). A picture with see-through parts, such as a logo, stays a PNG there. */
const LONG_SIDE = 1600;
const QUALITY = 0.82;

export const fitWithin = (w: number, h: number, max = LONG_SIDE): { w: number; h: number } => {
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
};

const save = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, QUALITY));

/** Every fourth byte of the pixels is how solid that pixel is; 255 is fully. */
export const seeThrough = (pixels: Uint8ClampedArray): boolean => {
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 255) return true;
  return false;
};

export async function prepare(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => {
    throw new Error(`"${file.name}" cannot be opened as a photo. Try a JPG or PNG.`);
  });
  const { w, h } = fitWithin(picture.width, picture.height);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot prepare photos. Try Chrome or Edge.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture, 0, 0, w, h);
  picture.close();
  const first = await save(canvas, 'image/webp');   // Safari answers with a PNG
  const heavy = first?.type !== 'image/webp' && !seeThrough(ctx.getImageData(0, 0, w, h).data);
  const blob = heavy ? await save(canvas, 'image/jpeg') : first;
  if (!blob) throw new Error(`"${file.name}" could not be prepared. Try another photo.`);
  return blob;
}
