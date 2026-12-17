"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CollapsibleFilters, Button, Dialog, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SelectField, SkeletonRows, TextAreaField, controlClass, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { orderHref } from "@/modules/orders/config/navigation";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { useManageReviews, useModerate, useRemoveReply, useReply } from "../hooks/useReviews";
import { HIDE_REASONS, LIMITS, MANAGE_SORTS, RATINGS } from "../config/reviewOptions";
import { reviewsHref } from "../config/navigation";
import ReviewItem from "./ReviewItem";

const PAGE_SIZE = 20;
const EMPTY = { status: "", rating: "", replied: "", sort: "newest", shopId: "" };

// Shop admin: apni shop ke reviews + jawab. Super admin: sab shops, galat review chhupana / wapas dikhana.
// ?product= -> ek product ke reviews (product details page se).
export default function ManageReviewsPage() {
  const { t } = useI18n();
  const { user, can } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const productId = params.get("product") || "";
  const isPlatform = user.role.scope === "platform";
  const canReply = can("review.reply") && !isPlatform;
  const canModerate = can("review.moderate") && isPlatform;
  const [filters, setFilters] = useState(EMPTY);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [hiding, setHiding] = useState(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const reviews = useManageReviews({ ...filters, search, productId, page, limit: PAGE_SIZE });
  const stats = reviews.data?.stats;
  const list = reviews.data?.reviews || [];
  const hasFilters = Boolean(search || productId || filters.status || filters.rating || filters.replied || filters.shopId);

  const setFilter = (key) => (value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const select = (key, label, options) => (
    <select aria-label={label} value={filters[key]} onChange={(e) => setFilter(key)(e.target.value)} className={`${controlClass} border-border lg:w-40`}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
  const clear = () => {
    setFilters(EMPTY);
    setSearchInput("");
    setSearch("");
    setPage(1);
    if (productId) router.replace(reviewsHref.manage);
  };

  return (
    <div className="space-y-5">
      <PageHeader title={t("reviews.manage.title")} description={t(isPlatform ? "reviews.manage.descriptionPlatform" : "reviews.manage.description")} />

      {stats && (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon="star" label={t("reviews.manage.stats.average")} value={stats.total ? stats.average.toFixed(1) : "–"} />
          <Stat icon="fileText" label={t("reviews.manage.stats.total")} value={stats.total} />
          <Stat icon="reply" label={t("reviews.manage.stats.unreplied")} value={stats.unreplied} onClick={canReply ? () => setFilter("replied")("no") : undefined} />
          <Stat icon="eyeOff" label={t("reviews.manage.stats.hidden")} value={stats.hidden} onClick={() => setFilter("status")("HIDDEN")} />
        </dl>
      )}

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-center">
          <label className="relative min-w-0 flex-1 lg:min-w-56">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("reviews.manage.search")} className={`${controlClass} border-border pl-10`} />
          </label>
          <CollapsibleFilters>
          {isPlatform && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
          {select("rating", t("reviews.filters.rating"), [{ value: "", label: t("reviews.filters.allRatings") }, ...RATINGS.map((r) => ({ value: String(r), label: t("reviews.filters.starsOnly", { rating: r }) }))])}
          {select("status", t("reviews.filters.status"), [{ value: "", label: t("reviews.filters.allStatuses") }, { value: "PUBLISHED", label: t("reviews.status.PUBLISHED") }, { value: "HIDDEN", label: t("reviews.status.HIDDEN") }])}
          {select("replied", t("reviews.filters.replied"), [{ value: "", label: t("reviews.filters.anyReply") }, { value: "no", label: t("reviews.filters.notReplied") }, { value: "yes", label: t("reviews.filters.replied") }])}
          {select("sort", t("reviews.filters.sort"), MANAGE_SORTS.map((s) => ({ value: s, label: t(`reviews.sort.${s}`) })))}
          {hasFilters && (
            <Button size="sm" variant="ghost" onClick={clear}>
              {t("reviews.filters.clear")}
            </Button>
          )}
          </CollapsibleFilters>
        </div>
        {productId && list[0]?.product && (
          <p className="flex items-center gap-2 border-b border-border px-4 py-2 text-sm">
            <Icon name="package" size={14} />
            {t("reviews.manage.forProduct", { name: list[0].product.name })}
          </p>
        )}

        {reviews.error && (
          <div className="p-4">
            <ErrorBanner error={reviews.error} onRetry={() => reviews.refetch()} />
          </div>
        )}
        {reviews.isPending ? (
          <SkeletonRows />
        ) : list.length === 0 && !reviews.error ? (
          <EmptyState icon="star" title={t("reviews.manage.emptyTitle")} message={t(hasFilters ? "reviews.emptyFiltered" : "reviews.manage.emptyMessage")} />
        ) : (
          <ul aria-busy={reviews.isFetching} className={`divide-y divide-border ${reviews.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            {list.map((r) => (
              <li key={r.id} className={`px-4 py-4 ${r.status === "HIDDEN" ? "bg-danger-container/30" : ""}`}>
                <ManageItem review={r} isPlatform={isPlatform} canReply={canReply} canModerate={canModerate} onHide={() => setHiding(r)} />
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={reviews.data?.pagination} onPageChange={setPage} disabled={reviews.isPlaceholderData} />
      </section>

      {hiding && <HideDialog review={hiding} onClose={() => setHiding(null)} />}
    </div>
  );
}

function Stat({ icon, label, value, onClick }) {
  const body = (
    <>
      <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-tint text-primary">
        <Icon name={icon} size={18} />
      </span>
      <span className="min-w-0 text-left">
        <dt className="truncate text-xs font-semibold text-muted">{label}</dt>
        <dd className="font-heading text-xl font-bold tabular-nums">{value}</dd>
      </span>
    </>
  );
  const cls = "flex items-center gap-3 rounded-card border border-border bg-surface p-3 shadow-card";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} transition-colors hover:border-primary`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Ek review + shop ka jawab likhna / badalna / hatana, ya (super admin) chhupana / dikhana */
function ManageItem({ review: r, isPlatform, canReply, canModerate, onHide }) {
  const { t } = useI18n();
  const notify = useNotify();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(r.reply?.text || "");
  const reply = useReply();
  const removeReply = useRemoveReply();
  const moderate = useModerate();
  const err = formErrors(reply.error, t).fields;

  const save = () =>
    reply.mutate(
      { id: r.id, reply: text.trim() },
      {
        onSuccess: () => {
          setEditing(false);
          notify.success(t("reviews.manage.replySaved"));
        },
        onError: (e) => !e.errors && notify.error(e),
      }
    );
  const unhide = () => moderate.mutate({ id: r.id, status: "PUBLISHED" }, { onSuccess: () => notify.success(t("reviews.manage.shown")), onError: (e) => notify.error(e) });

  return (
    <ReviewItem
      review={{ ...r, reply: editing ? null : r.reply && { ...r.reply, shopName: r.shop?.name } }}
      author={r.customer?.name}
      meta={
        <p className="flex flex-wrap items-center gap-x-2 text-sm">
          <span className="font-semibold">{r.product?.name}</span>
          <span className="text-xs text-muted">
            {isPlatform && <>{r.shop?.name} · </>}
            <Link href={orderHref.details(r.order.id)} className="hover:underline">
              #{r.order.orderNumber}
            </Link>
          </span>
        </p>
      }
      actions={
        <>
          {canReply && !editing && (
            <Button size="sm" variant={r.reply ? "secondary" : "primary"} icon="reply" onClick={() => { setText(r.reply?.text || ""); setEditing(true); }}>
              {t(r.reply ? "reviews.manage.editReply" : "reviews.manage.reply")}
            </Button>
          )}
          {canReply && r.reply && !editing && (
            <Button size="sm" variant="ghost" icon="trash" loading={removeReply.isPending} onClick={() => removeReply.mutate(r.id, { onSuccess: () => notify.success(t("reviews.manage.replyRemoved")), onError: (e) => notify.error(e) })}>
              {t("reviews.manage.removeReply")}
            </Button>
          )}
          {canModerate &&
            (r.status === "HIDDEN" ? (
              <Button size="sm" variant="secondary" icon="eye" loading={moderate.isPending} onClick={unhide}>
                {t("reviews.manage.show")}
              </Button>
            ) : (
              <Button size="sm" variant="dangerOutline" icon="eyeOff" onClick={onHide}>
                {t("reviews.manage.hide")}
              </Button>
            ))}
        </>
      }
    >
      {r.status === "HIDDEN" && (
        <p className="text-xs text-danger">
          {t("reviews.hiddenNote", { reason: t(`reviews.hideReason.${r.hiddenReason}`) })}
          {r.hiddenNote && <span className="text-muted"> · {r.hiddenNote}</span>}
        </p>
      )}
      {editing && (
        <div className="space-y-2 rounded-theme border border-border p-3">
          <TextAreaField label={t("reviews.manage.replyLabel")} hint={t("reviews.manage.replyHint", { count: text.length, max: LIMITS.reply })} rows={3} maxLength={LIMITS.reply} value={text} error={err.reply} onChange={(e) => setText(e.target.value)} autoFocus />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon="send" loading={reply.isPending} onClick={save}>
              {t("reviews.manage.sendReply")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setEditing(false); reply.reset(); }}>
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      )}
    </ReviewItem>
  );
}

/** Super admin: chhupane ki wajah (zaroori) + note */
function HideDialog({ review, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const moderate = useModerate();
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const { fields, rest } = formErrors(moderate.error, t);
  const submit = (e) => {
    e.preventDefault();
    moderate.mutate(
      { id: review.id, status: "HIDDEN", reason, note: note.trim() || undefined },
      {
        onSuccess: () => {
          notify.success(t("reviews.manage.hidden"));
          onClose();
        },
        onError: (err) => !err.errors && notify.error(err),
      }
    );
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={t("reviews.manage.hideTitle")}
      description={t("reviews.manage.hideDescription")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="hide-form" variant="danger" icon="eyeOff" loading={moderate.isPending}>
            {t("reviews.manage.hide")}
          </Button>
        </>
      }
    >
      <form id="hide-form" onSubmit={submit} className="space-y-4" noValidate>
        {rest && <ErrorBanner error={rest} />}
        <SelectField
          label={t("reviews.manage.reason")}
          required
          placeholder={t("reviews.manage.chooseReason")}
          value={reason}
          error={fields.reason}
          onChange={(e) => setReason(e.target.value)}
          options={HIDE_REASONS.map((r) => ({ value: r, label: t(`reviews.hideReason.${r}`) }))}
        />
        <TextAreaField label={t("reviews.manage.note")} hint={t("reviews.form.optional")} rows={2} maxLength={LIMITS.note} value={note} error={fields.note} onChange={(e) => setNote(e.target.value)} />
      </form>
    </Dialog>
  );
}
