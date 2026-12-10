import { initials } from "@/lib/format";

/** Shop ka logo, na ho to naam ke akshar */
export default function ShopAvatar({ shop, size = 40, className = "" }) {
  const style = { width: size, height: size };
  if (shop.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- logo backend/Cloudinary URL se (next/image config nahi chahiye)
      <img
        src={shop.logoUrl}
        alt=""
        width={size}
        height={size}
        style={style}
        className={`shrink-0 rounded-theme border border-border bg-surface object-contain ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden
      style={{ ...style, fontSize: size * 0.36 }}
      className={`flex shrink-0 items-center justify-center rounded-theme bg-surface-tint font-semibold text-primary ${className}`}
    >
      {initials(shop.name)}
    </span>
  );
}
