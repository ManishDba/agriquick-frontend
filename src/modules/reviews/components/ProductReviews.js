"use client";

import { useState } from "react";
import { Button, ConfirmDialog, EmptyState, ErrorBanner, Icon, Pagination, SkeletonRows, controlClass, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { useDeleteReview, useEligible, useProductReviews } from "../hooks/useReviews";
import { SORTS } from "../config/reviewOptions";
import RatingSummary from "./RatingSummary";
import ReviewItem from "./ReviewItem";
import ReviewFormDialog from "./ReviewFormDialog";

const PAGE_SIZE = 10;

/**
 * Product page ka "Ratings & reviews": saar (bar par click = filter), likhne ka button (sirf jisne khareeda aur
 * order poora hua), filters (rating, tasveer wale), sorting, pages. Apna review: badlo / mitao.
 */
export default function ProductReviews({ productId }) {
  const { t } = useI18n();
  const { can } = useAuth();
  const notify = useNotify();
  const isCustomer = can("review.create");
  const [rating, setRating] = useState(null);
  const [withImages, setWithImages] = useState(false);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // { purchase } | { review }
  const [removing, setRemoving] = useState(null);
  const reviews = useProductReviews(productId, { rating, withImages, sort, page, limit: PAGE_SIZE });
  const eligible = useEligible(productId, { enabled: isCustomer });
  const del = useDeleteReview();
  const data = reviews.data;
  const purchases = eligible.data || [];
  const filtered = Boolean(rating || withImages);

  const set = (setter) => (v) => {
    setter(v);
    setPage(1);
  };
  const confirmDelete = () =>
    del.mutate(removing.id, {
      onSuccess: () => {
        setRemoving(null);
        notify.success(t("reviews.deleted"));
      },
      onError: (err) => notify.error(err),
    });

  return (
    <section aria-labelledby="reviews-title" className="space-y-5 rounded-card border border-border bg-surface p-4 shadow-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="reviews-title" className="font-heading text-lg font-bold sm:text-xl">
          {t("reviews.title")}
        </h2>
        {purchases.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {purchases.slice(0, 2).map((p) => (
              <Button key={p.orderId} size="sm" icon="star" onClick={() => setForm({ purchase: p })}>
                {purchases.length > 1 ? t("reviews.writeForOrder", { order: p.orderNumber }) : t("reviews.write")}
              </Button>
            ))}
          </div>
        )}
      </div>

      {reviews.error && <ErrorBanner error={reviews.error} onRetry={() => reviews.refetch()} />}
      {reviews.isPending ? (
        <SkeletonRows rows={3} />
      ) : (
        data &&
        // Abhi koi review nahi (aur filter nahi): khaali taare / filter / bada khaali dabba nahi - ek chhoti line
        (!data.summary?.count && !filtered ? (
          <div className="flex items-center gap-3 rounded-theme bg-surface-muted px-3 py-3 text-sm">
            <Icon name="star" size={18} className="shrink-0 text-primary" />
            <span>
              <span className="block font-semibold">{t("reviews.emptyTitle")}</span>
              <span className="block text-xs text-muted">{isCustomer && !purchases.length && !eligible.isPending ? t("reviews.onlyBuyers") : t("reviews.emptyMessage")}</span>
            </span>
          </div>
        ) : (
          <>
            <RatingSummary summary={data.summary} active={rating} onPick={set(setRating)} />
            {isCustomer && !purchases.length && !eligible.isPending && <p className="text-xs text-muted">{t("reviews.onlyBuyers")}</p>}

            <div className="flex flex-col gap-2 border-y border-border py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={withImages}
                  onClick={() => set(setWithImages)(!withImages)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${withImages ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:border-primary"}`}
                >
                  <Icon name="imagePlus" size={14} />
                  {t("reviews.filters.withPhotos")}
                </button>
                {rating && (
                  <button type="button" onClick={() => set(setRating)(null)} className="inline-flex items-center gap-1 rounded-full border border-primary bg-surface-tint px-3 py-1.5 text-xs font-semibold text-primary">
                    {t("reviews.filters.starsOnly", { rating })}
                    <Icon name="close" size={12} />
                  </button>
                )}
              </div>
              <label className="aq-field">
                <span className="aq-field-label">{t("reviews.filters.sort")}</span>
                <select value={sort} onChange={(e) => set(setSort)(e.target.value)} className={`${controlClass} border-border py-1.5 sm:w-44`}>
                  {SORTS.map((s) => (
                    <option key={s} value={s}>
                      {t(`reviews.sort.${s}`)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {data.reviews.length === 0 ? (
              <EmptyState icon="star" title={t(filtered ? "reviews.emptyFiltered" : "reviews.emptyTitle")} message={filtered ? null : t("reviews.emptyMessage")} />
            ) : (
              <ul aria-busy={reviews.isFetching} className={`divide-y divide-border ${reviews.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
                {data.reviews.map((r) => (
                  <li key={r.id} className="py-4 first:pt-0">
                    <ReviewItem
                      review={r}
                      author={r.mine ? t("reviews.you") : r.author || t("reviews.customer")}
                      actions={
                        r.mine && (
                          <>
                            <Button size="sm" variant="secondary" icon="edit" onClick={() => setForm({ review: { ...r, product: data.product } })}>
                              {t("reviews.edit")}
                            </Button>
                            <Button size="sm" variant="dangerOutline" icon="trash" onClick={() => setRemoving(r)}>
                              {t("reviews.delete")}
                            </Button>
                          </>
                        )
                      }
                    >
                      {r.mine && r.status === "HIDDEN" && <p className="text-xs text-danger">{t("reviews.hiddenNote", { reason: t(`reviews.hideReason.${r.hiddenReason}`) })}</p>}
                    </ReviewItem>
                  </li>
                ))}
              </ul>
            )}
            <Pagination pagination={data.pagination} onPageChange={setPage} disabled={reviews.isPlaceholderData} />
          </>
        ))
      )}

      {form && <ReviewFormDialog open onClose={() => setForm(null)} purchase={form.purchase} review={form.review} />}
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={confirmDelete}
        danger
        title={t("reviews.deleteTitle")}
        message={t("reviews.deleteMessage")}
        confirmLabel={t("reviews.delete")}
      />
    </section>
  );
}
