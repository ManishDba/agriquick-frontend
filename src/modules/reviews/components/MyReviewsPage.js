"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, ConfirmDialog, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SkeletonRows, useNotify } from "@/components/ui";
import { cartHref } from "@/modules/cart/config/navigation";
import { orderHref } from "@/modules/orders/config/navigation";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { useDeleteReview, useEligible, useMyReviews } from "../hooks/useReviews";
import ReviewItem from "./ReviewItem";
import ReviewFormDialog from "./ReviewFormDialog";

const PAGE_SIZE = 10;

// Customer: "Review baaki" (poore hue orders ke products) + apne likhe reviews (chhupe bhi, wajah ke saath).
export default function MyReviewsPage() {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [removing, setRemoving] = useState(null);
  const pending = useEligible(undefined);
  const mine = useMyReviews({ page, limit: PAGE_SIZE });
  const del = useDeleteReview();
  const purchases = pending.data || [];

  const confirmDelete = () =>
    del.mutate(removing.id, {
      onSuccess: () => {
        setRemoving(null);
        notify.success(t("reviews.deleted"));
      },
      onError: (err) => notify.error(err),
    });

  return (
    <div className="space-y-6">
      <PageHeader title={t("reviews.mine.title")} description={t("reviews.mine.description")} />

      <section className="rounded-card border border-border bg-surface shadow-card">
        <h2 className="border-b border-border px-4 py-3 font-heading text-base font-bold sm:px-5">
          {t("reviews.mine.pendingTitle")} {purchases.length > 0 && <span className="text-muted">({purchases.length})</span>}
        </h2>
        {pending.error && (
          <div className="p-4">
            <ErrorBanner error={pending.error} onRetry={() => pending.refetch()} />
          </div>
        )}
        {pending.isPending ? (
          <SkeletonRows rows={2} />
        ) : !purchases.length ? (
          <p className="px-4 py-6 text-center text-sm text-muted sm:px-5">{t("reviews.mine.pendingEmpty")}</p>
        ) : (
          <ul className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
            {purchases.map((p) => (
              <li key={`${p.orderId}-${p.productId}`} className="flex gap-3 rounded-theme border border-border p-3">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-theme bg-surface-muted text-primary">
                  {/* eslint-disable-next-line @next/next/no-img-element -- product ki tasveer (storage URL) */}
                  {p.image ? <img src={p.image} alt="" className="h-full w-full object-cover" /> : <Icon name="package" size={24} />}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="truncate font-semibold">{p.productName}</p>
                  <p className="truncate text-xs text-muted">
                    {p.variantName} · #{p.orderNumber} · {formatDate(p.completedAt, locale)}
                  </p>
                  <Button size="sm" icon="star" className="mt-auto self-start" onClick={() => setForm({ purchase: p })}>
                    {t("reviews.write")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-card border border-border bg-surface shadow-card">
        <h2 className="border-b border-border px-4 py-3 font-heading text-base font-bold sm:px-5">{t("reviews.mine.writtenTitle")}</h2>
        {mine.error && (
          <div className="p-4">
            <ErrorBanner error={mine.error} onRetry={() => mine.refetch()} />
          </div>
        )}
        {mine.isPending ? (
          <SkeletonRows rows={3} />
        ) : !mine.data?.reviews.length ? (
          <EmptyState icon="star" title={t("reviews.mine.emptyTitle")} message={t("reviews.mine.emptyMessage")} />
        ) : (
          <ul className={`divide-y divide-border ${mine.isPlaceholderData ? "opacity-60" : ""}`}>
            {mine.data.reviews.map((r) => (
              <li key={r.id} className="px-4 py-4 sm:px-5">
                <ReviewItem
                  review={{ ...r, reply: r.reply && { ...r.reply, shopName: r.shop?.name } }}
                  meta={
                    <p className="flex flex-wrap items-center gap-x-2 text-sm">
                      <Link href={cartHref.product(r.productId, r.shop?.id)} className="font-semibold text-primary hover:underline">
                        {r.product?.name}
                      </Link>
                      <span className="text-xs text-muted">
                        · {r.shop?.name} ·{" "}
                        <Link href={orderHref.details(r.order.id)} className="hover:underline">
                          #{r.order.orderNumber}
                        </Link>
                      </span>
                    </p>
                  }
                  actions={
                    <>
                      <Button size="sm" variant="secondary" icon="edit" onClick={() => setForm({ review: r })}>
                        {t("reviews.edit")}
                      </Button>
                      <Button size="sm" variant="dangerOutline" icon="trash" onClick={() => setRemoving(r)}>
                        {t("reviews.delete")}
                      </Button>
                    </>
                  }
                >
                  {r.status === "HIDDEN" && <p className="text-xs text-danger">{t("reviews.hiddenNote", { reason: t(`reviews.hideReason.${r.hiddenReason}`) })}</p>}
                </ReviewItem>
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={mine.data?.pagination} onPageChange={setPage} disabled={mine.isPlaceholderData} />
      </section>

      {form && <ReviewFormDialog open onClose={() => setForm(null)} purchase={form.purchase} review={form.review} />}
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={confirmDelete} danger title={t("reviews.deleteTitle")} message={t("reviews.deleteMessage")} confirmLabel={t("reviews.delete")} />
    </div>
  );
}
