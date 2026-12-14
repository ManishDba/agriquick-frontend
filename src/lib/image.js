// Phone camera ki photo (4-8 MB) ko upload se pehle chhota karo: lambi taraf max 1600px, JPEG ~80%.
// Backend 2 MB tak leta hai (UPLOAD_MAX_IMAGE_MB); isse aam taur par 300-600 KB. EXIF (GPS samet) bhi hat jaata hai.
export const compressImage = async (file, { maxSide = 1600, quality = 0.8 } = {}) => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error("compress failed");
  return new File([blob], (file.name || "photo").replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
};
