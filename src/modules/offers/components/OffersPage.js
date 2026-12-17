"use client";

import { useEffect, useState } from "react";
import { CollapsibleFilters, Badge, Button, ConfirmDialog, Dialog, EmptyState, ErrorBanner, Icon, PageHeader, Pagination, SelectField, SkeletonRows, TextAreaField, TextField, controlClass, useNotify } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { ShopFilterSelect } from "@/modules/shops";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney, formErrors } from "@/lib/format";
import { useDeleteOffer, useOffers, useSaveOffer } from "../api";
import { STATE_TONE } from "../config/navigation";

const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const plus = (iso, d) => {
  const x = new Date(`${iso}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + d);
  return x.toISOString().slice(0, 10);
};

// Offers / promotions: super admin sab shops ke (ya sab ke liye ek), shop admin apni shop ke. Banana, badalna,
// band karna, hatana. Customer ko chalu offers catalog mein dikhte hain.
export default function OffersPage() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const notify = useNotify();
  const isPlatform = user.role.scope === "platform";
  const [filters, setFilters] = useState({ state: "", shopId: "", scope: "" });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const offers = useOffers({ ...filters, search, page, limit: 20 });
  const del = useDeleteOffer();
  const list = offers.data?.offers || [];

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const setFilter = (k) => (v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };
  const discount = (o) => (o.discountType === "PERCENT" ? `${o.discountValue}%` : formatMoney(o.discountValue, locale));

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("offers.title")}
        description={t(isPlatform ? "offers.descriptionPlatform" : "offers.description")}
        actions={
          <Button size="sm" icon="plus" onClick={() => setEditing({})}>
            {t("offers.add")}
          </Button>
        }
      />
      <p className="flex items-center gap-2 text-xs text-muted">
        <Icon name="alert" size={14} />
        {t("offers.checkoutNote")}
      </p>
      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border bg-surface-muted/60 p-4 lg:flex-row lg:flex-wrap lg:items-center">
          <label className="relative min-w-0 flex-1 lg:min-w-56">
            <span className="sr-only">{t("common.search")}</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t("offers.search")} className={`${controlClass} border-border pl-10`} />
          </label>
          <CollapsibleFilters>
          <select aria-label={t("offers.state.label")} value={filters.state} onChange={(e) => setFilter("state")(e.target.value)} className={`${controlClass} border-border lg:w-40`}>
            <option value="">{t("offers.state.all")}</option>
            {["active", "scheduled", "expired", "inactive"].map((s) => (
              <option key={s} value={s}>
                {t(`offers.state.${s}`)}
              </option>
            ))}
          </select>
          {isPlatform && (
            <>
              <select aria-label={t("offers.scope.label")} value={filters.scope} onChange={(e) => setFilter("scope")(e.target.value)} className={`${controlClass} border-border lg:w-44`}>
                <option value="">{t("offers.scope.any")}</option>
                <option value="platform">{t("offers.scope.platform")}</option>
              </select>
              {!filters.scope && <ShopFilterSelect value={filters.shopId} onChange={setFilter("shopId")} />}
            </>
          )}
          </CollapsibleFilters>
        </div>
        {offers.error && (
          <div className="p-4">
            <ErrorBanner error={offers.error} onRetry={() => offers.refetch()} />
          </div>
        )}
        {offers.isPending ? (
          <SkeletonRows />
        ) : !list.length ? (
          <EmptyState icon="star" title={t("offers.emptyTitle")} message={t("offers.emptyMessage")} />
        ) : (
          <ul className={`divide-y divide-border ${offers.isPlaceholderData ? "opacity-60" : ""}`}>
            {list.map((o) => (
              <li key={o.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                <span aria-hidden className="flex h-12 w-16 shrink-0 items-center justify-center rounded-theme bg-accent/20 font-heading text-sm font-bold">
                  {discount(o)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{o.title}</span>
                    <Badge tone={STATE_TONE[o.state]}>{t(`offers.state.${o.state}`)}</Badge>
                    {o.code && <Badge mono>{o.code}</Badge>}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {o.shop ? o.shop.name : t("offers.allShops")} · {formatDate(o.startsAt, locale)} – {formatDate(o.endsAt, locale)}
                    {o.minOrderAmount > 0 && ` · ${t("offers.minOrder", { amount: formatMoney(o.minOrderAmount, locale) })}`}
                  </p>
                </div>
                <span className="flex gap-1">
                  <Button size="icon" variant="ghost" icon="edit" aria-label={t("offers.edit")} title={t("offers.edit")} onClick={() => setEditing(o)} />
                  <Button size="icon" variant="ghost" icon="trash" aria-label={t("offers.delete")} title={t("offers.delete")} onClick={() => setRemoving(o)} />
                </span>
              </li>
            ))}
          </ul>
        )}
        <Pagination pagination={offers.data?.pagination} onPageChange={setPage} disabled={offers.isPlaceholderData} />
      </section>
      {editing && <OfferDialog offer={editing.id ? editing : null} isPlatform={isPlatform} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() => del.mutate(removing.id, { onSuccess: () => { setRemoving(null); notify.success(t("offers.deleted")); }, onError: (e) => notify.error(e) })}
        danger
        title={t("offers.deleteTitle")}
        message={t("offers.deleteMessage", { title: removing?.title || "" })}
        confirmLabel={t("offers.delete")}
      />
    </div>
  );
}

function OfferDialog({ offer, isPlatform, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const save = useSaveOffer();
  const today = todayIst();
  const [v, setV] = useState({
    title: offer?.title || "",
    description: offer?.description || "",
    code: offer?.code || "",
    discountType: offer?.discountType || "PERCENT",
    discountValue: offer ? String(offer.discountValue) : "",
    minOrderAmount: offer?.minOrderAmount ? String(offer.minOrderAmount) : "",
    maxDiscount: offer?.maxDiscount ? String(offer.maxDiscount) : "",
    startsAt: offer?.startsAt || today,
    endsAt: offer?.endsAt || plus(today, 7),
    active: offer?.active ?? true,
    shopId: "",
  });
  const { fields, rest } = formErrors(save.error, t, { OFFER_CODE_TAKEN: "code" });
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    const { shopId, ...body } = v;
    const payload = { ...body, code: body.code || null, maxDiscount: body.maxDiscount || null, ...(offer ? { id: offer.id } : isPlatform && shopId ? { shopId } : {}) };
    save.mutate(payload, { onSuccess: () => { notify.success(t(offer ? "offers.updated" : "offers.created")); onClose(); }, onError: (err) => !err.errors && err.code !== "OFFER_CODE_TAKEN" && notify.error(err) });
  };
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={t(offer ? "offers.editTitle" : "offers.addTitle")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="offer-form" icon="badgeCheck" loading={save.isPending}>
            {t("offers.save")}
          </Button>
        </>
      }
    >
      <form id="offer-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        {rest && <div className="sm:col-span-2"><ErrorBanner error={rest} /></div>}
        {isPlatform && !offer && (
          <div className="sm:col-span-2">
            <p className="mb-1.5 text-sm font-semibold">{t("offers.forShop")}</p>
            <ShopFilterSelect value={v.shopId} onChange={(id) => setV((x) => ({ ...x, shopId: id }))} />
            <p className="mt-1 text-xs text-muted">{t("offers.forShopHint")}</p>
          </div>
        )}
        <div className="sm:col-span-2">
          <TextField label={t("offers.f.title")} required value={v.title} maxLength={120} error={fields.title} onChange={set("title")} />
        </div>
        <div className="sm:col-span-2">
          <TextAreaField label={t("offers.f.description")} rows={2} value={v.description} maxLength={500} error={fields.description} onChange={set("description")} />
        </div>
        <SelectField label={t("offers.f.type")} value={v.discountType} onChange={set("discountType")} options={[{ value: "PERCENT", label: t("offers.type.PERCENT") }, { value: "FLAT", label: t("offers.type.FLAT") }]} />
        <TextField label={t(v.discountType === "PERCENT" ? "offers.f.percent" : "offers.f.amount")} required inputMode="decimal" value={v.discountValue} error={fields.discountValue} onChange={set("discountValue")} />
        <TextField label={t("offers.f.minOrder")} inputMode="decimal" value={v.minOrderAmount} error={fields.minOrderAmount} onChange={set("minOrderAmount")} />
        {v.discountType === "PERCENT" && <TextField label={t("offers.f.maxDiscount")} inputMode="decimal" value={v.maxDiscount} error={fields.maxDiscount} onChange={set("maxDiscount")} />}
        <TextField label={t("offers.f.code")} hint={t("offers.f.codeHint")} value={v.code} maxLength={20} error={fields.code} onChange={(e) => setV((x) => ({ ...x, code: e.target.value.toUpperCase() }))} />
        <TextField label={t("offers.f.starts")} type="date" required value={v.startsAt} error={fields.startsAt} onChange={set("startsAt")} />
        <TextField label={t("offers.f.ends")} type="date" required value={v.endsAt} error={fields.endsAt} onChange={set("endsAt")} />
        <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
          <input type="checkbox" checked={v.active} onChange={(e) => setV((x) => ({ ...x, active: e.target.checked }))} className="h-4 w-4 accent-[var(--aq-primary)]" />
          {t("offers.f.active")}
        </label>
      </form>
    </Dialog>
  );
}
