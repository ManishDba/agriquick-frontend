"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/theme/ThemeProvider";
import { useI18n } from "@/i18n";

const SLIDE_MS = 5000;

/**
 * Theme ke banners (admin ne jo chalu kiye). Ek se zyada ho to apne aap badalte hain,
 * neeche dots se bhi. Banner na ho to kuch nahi dikhta.
 */
export default function ThemeBanners({ className = "" }) {
  const { theme } = useTheme();
  const { t } = useI18n();
  const banners = theme.banners.filter((b) => b.imageUrl);
  const [index, setIndex] = useState(0);
  const count = banners.length;
  const current = count ? index % count : 0;

  useEffect(() => {
    if (count < 2) return undefined;
    // Jo user animation kam chahte hain unke liye apne aap nahi badlega
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = setInterval(() => setIndex((i) => i + 1), SLIDE_MS);
    return () => clearInterval(id);
  }, [count]);

  if (!count) return null;

  return (
    <section aria-roledescription="carousel" className={`relative overflow-hidden rounded-card shadow-card ${className}`}>
      {banners.map((b, i) => {
        const content = (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- admin ka upload kiya banner (storage URL) */}
            <img src={b.imageUrl} alt={b.title || ""} className="aspect-[3/1] w-full object-cover" />
            {(b.title || b.subtitle) && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-5 pb-4 pt-10 text-white">
                {b.title && <p className="font-heading text-lg font-bold sm:text-2xl">{b.title}</p>}
                {b.subtitle && <p className="text-sm opacity-90">{b.subtitle}</p>}
              </div>
            )}
          </>
        );
        return (
          <div key={b.id} aria-hidden={i !== current} className={i === current ? "block" : "hidden"}>
            {b.linkUrl ? (
              <Link href={b.linkUrl} className="relative block">
                {content}
              </Link>
            ) : (
              <div className="relative">{content}</div>
            )}
          </div>
        );
      })}

      {count > 1 && (
        <div className="absolute right-3 top-3 flex gap-1.5">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${t("themeSettings.banners.title")} ${i + 1}`}
              aria-current={i === current}
              className={`h-2 rounded-full transition-all ${i === current ? "w-6 bg-white" : "w-2 bg-white/60"}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
