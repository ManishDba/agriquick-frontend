"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/theme/ThemeProvider";
import { useI18n } from "@/i18n";

const SLIDE_MS = 5000;

/**
 * Theme ke banners (admin ne jo chalu kiye). Ek se zyada ho to apne aap badalte hain,
 * dots se bhi, phone par ungli se sarka kar bhi. Banner na ho to kuch nahi dikhta.
 *   imageClassName: tasveer ka aakaar (dukaan ke hero mein phone par lamba)
 */
export const activeThemeBanners = (theme) => (theme?.banners || []).filter((b) => b.imageUrl && b.active !== false);

export default function ThemeBanners({ className = "", imageClassName = "aspect-[3/1]" }) {
  const { theme } = useTheme();
  const { t } = useI18n();
  const banners = activeThemeBanners(theme);
  const [index, setIndex] = useState(0);
  const touchX = useRef(null);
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

  // Phone: baayein / daayein sarkao -> agla / pichhla
  const onTouchStart = (e) => (touchX.current = e.touches[0].clientX);
  const onTouchEnd = (e) => {
    if (touchX.current == null || count < 2) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 40) setIndex((i) => (i % count) + (dx < 0 ? 1 : count - 1));
  };

  return (
    <section aria-roledescription="carousel" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} className={`relative overflow-hidden rounded-card shadow-card ${className}`}>
      {banners.map((b, i) => {
        const content = (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- admin ka upload kiya banner (storage URL) */}
            <img src={b.imageUrl} alt={b.title || ""} className={`${imageClassName} w-full object-cover`} />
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
