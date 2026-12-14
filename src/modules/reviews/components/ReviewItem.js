"use client";

import { useState } from "react";
import { Badge, Dialog, Icon } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { StarRating } from "./Stars";

/**
 * Ek review dikhana (product page, mere reviews, admin list): tare, title, likha, pack, tasveerein (bada karke),
 * shop ka jawab. author: dikhane wala naam; meta: upar extra (jaise product / order); actions: neeche buttons.
 */
export default function ReviewItem({ review, author, meta, actions, children }) {
  const { t, locale } = useI18n();
  const [zoom, setZoom] = useState(null);
  return (
    <article className="space-y-2">
      {meta}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StarRating value={review.rating} size="sm" />
        {review.title && <h3 className="font-semibold">{review.title}</h3>}
        {review.status === "HIDDEN" && (
          <Badge tone="danger">
            <Icon name="eyeOff" size={12} />
            {t("reviews.status.HIDDEN")}
          </Badge>
        )}
      </div>
      <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
        {author && <span className="font-semibold text-text">{author}</span>}
        <span className="inline-flex items-center gap-1 text-success">
          <Icon name="badgeCheck" size={12} />
          {t("reviews.verified")}
        </span>
        {review.variantName && <span>· {t("reviews.pack", { pack: review.variantName })}</span>}
        <span>· {formatDate(review.createdAt, locale)}</span>
        {review.editedAt && <span>· {t("reviews.edited")}</span>}
      </p>
      {review.comment && <p className="whitespace-pre-line text-sm leading-relaxed">{review.comment}</p>}
      {review.images?.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {review.images.map((img, i) => (
            <li key={img.id}>
              <button type="button" onClick={() => setZoom(img.url)} className="block overflow-hidden rounded-theme border border-border focus:outline-none focus:ring-2 focus:ring-primary" aria-label={t("reviews.photoOpen", { n: i + 1 })}>
                {/* eslint-disable-next-line @next/next/no-img-element -- upload ki hui tasveer (storage URL) */}
                <img src={img.url} alt="" className="h-20 w-20 object-cover" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {review.reply && (
        <div className="rounded-theme border-l-4 border-primary bg-surface-tint/60 px-3 py-2 text-sm">
          <p className="flex flex-wrap items-center gap-x-2 text-xs font-semibold text-primary">
            <Icon name="reply" size={12} />
            {t("reviews.replyFrom", { shop: review.reply.shopName || review.shop?.name || t("reviews.theShop") })}
            {review.reply.at && <span className="font-normal text-muted">· {formatDate(review.reply.at, locale)}</span>}
          </p>
          <p className="mt-1 whitespace-pre-line">{review.reply.text}</p>
        </div>
      )}
      {children}
      {actions && <div className="flex flex-wrap items-center gap-2 pt-1">{actions}</div>}
      <Dialog open={Boolean(zoom)} onClose={() => setZoom(null)} title={t("reviews.photo")} size="lg">
        {/* eslint-disable-next-line @next/next/no-img-element -- upload ki hui tasveer (storage URL) */}
        {zoom && <img src={zoom} alt="" className="mx-auto max-h-[70vh] w-auto rounded-theme" />}
      </Dialog>
    </article>
  );
}
