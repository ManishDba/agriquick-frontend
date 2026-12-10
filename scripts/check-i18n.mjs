// English aur Hindi (aur aage ki bhashaon) ki keys same hain ya nahi.
// Chalao: npm run check:i18n
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const root = join(import.meta.dirname, "..", "src");

const findFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return findFiles(full);
    return /(^i18n\.js$|\.messages\.js$)/.test(name) ? [full] : [];
  });

const keysOf = (obj, prefix = "") =>
  Object.entries(obj || {}).flatMap(([k, v]) =>
    v && typeof v === "object" ? keysOf(v, `${prefix}${k}.`) : [`${prefix}${k}`]
  );

let problems = 0;
for (const file of findFiles(root)) {
  const dict = (await import(pathToFileURL(file).href)).default;
  const locales = Object.keys(dict);
  const all = new Set(locales.flatMap((l) => keysOf(dict[l])));
  for (const locale of locales) {
    const have = new Set(keysOf(dict[locale]));
    const missing = [...all].filter((k) => !have.has(k));
    if (missing.length) {
      problems += missing.length;
      console.log(`${relative(root, file)} [${locale}] missing: ${missing.join(", ")}`);
    }
  }
  console.log(`${relative(root, file)}: ${locales.join("/")} - ${all.size} keys`);
}

if (problems) {
  console.log(`\n${problems} missing translations`);
  process.exit(1);
}
console.log("\nAll translations complete");
