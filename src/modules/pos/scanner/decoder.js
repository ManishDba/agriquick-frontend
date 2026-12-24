// Camera ki tasveer -> barcode. Android Chrome mein browser ka apna BarcodeDetector (tez);
// iPhone / Firefox / desktop mein nahi hota -> @zxing/library (sirf zaroorat par download).
// QR jaanbujh kar nahi: pack par EAN ke bagal mein company ke link ka QR hota hai, wo galat scan hota.
const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"];
const MAX_WIDTH = 960;

const nativeDecoder = async () => {
  if (!("BarcodeDetector" in window)) return null;
  try {
    const supported = await window.BarcodeDetector.getSupportedFormats();
    if (!supported.includes("ean_13")) return null;
    const detector = new window.BarcodeDetector({ formats: FORMATS.filter((f) => supported.includes(f)) });
    return async (video) => (await detector.detect(video))[0]?.rawValue || null;
  } catch {
    return null;
  }
};

/** Beech ki patti (jahan nishaan dikhta hai) ka grey rang; poori tasveer se tez aur sahi */
const greyStrip = (ctx, video) => {
  const scale = Math.min(1, MAX_WIDTH / video.videoWidth);
  const width = Math.round(video.videoWidth * scale);
  const height = Math.round(video.videoHeight * scale * 0.5);
  ctx.canvas.width = width;
  ctx.canvas.height = height;
  ctx.drawImage(video, 0, video.videoHeight * 0.25, video.videoWidth, video.videoHeight * 0.5, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  const grey = new Uint8ClampedArray(width * height);
  for (let i = 0, j = 0; i < grey.length; i += 1, j += 4) grey[i] = (data[j] * 306 + data[j + 1] * 601 + data[j + 2] * 117) >> 10;
  return { grey, width, height };
};

const zxingDecoder = async () => {
  const z = await import("@zxing/library");
  const F = z.BarcodeFormat;
  const reader = new z.MultiFormatReader();
  reader.setHints(
    new Map([
      [z.DecodeHintType.POSSIBLE_FORMATS, [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128, F.CODE_39, F.ITF]],
      [z.DecodeHintType.TRY_HARDER, true],
    ]),
  );
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  return async (video) => {
    if (!video.videoWidth) return null;
    const { grey, width, height } = greyStrip(ctx, video);
    try {
      return reader.decodeWithState(new z.BinaryBitmap(new z.HybridBinarizer(new z.RGBLuminanceSource(grey, width, height)))).getText();
    } catch {
      return null; // is frame mein barcode nahi
    } finally {
      reader.reset();
    }
  };
};

/** (video) => Promise<code | null> */
export const createDecoder = async () => (await nativeDecoder()) || zxingDecoder();
