// Photo ki file ke naam se product pehchano: "targa-super-100ml.jpg" -> "Targa Super".
// Product naam ke shabd file naam mein jitne zyada milein, utna pakka. Barabari ho to kisi ko nahi.

const words = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "") // extension
    .split(/[^a-z0-9ऀ-ॿ]+/)
    .filter((w) => w.length > 1);

/** products: [{ id, name, brand? }] -> product id ya null */
export default function matchPhotoFile(fileName, products) {
  const fileWords = new Set(words(fileName));
  if (!fileWords.size) return null;
  let best = null;
  let bestScore = 0;
  let tie = false;
  for (const p of products) {
    const nameWords = words(p.name);
    if (!nameWords.length) continue;
    const hits = nameWords.filter((w) => fileWords.has(w)).length;
    if (hits === 0) continue;
    // Naam ke saare shabd = 1; brand mile to thoda aage (do "Super" products mein farak)
    const brandHit = words(p.brand?.name).some((w) => fileWords.has(w)) ? 0.1 : 0;
    const score = hits / nameWords.length + brandHit;
    if (score > bestScore) {
      best = p.id;
      bestScore = score;
      tie = false;
    } else if (score === bestScore) tie = true;
  }
  // Aadhe se kam shabd mile ya do barabar: user khud chune
  return bestScore >= 0.5 && !tie ? best : null;
}
