"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Badge,
  Button,
  DetailCard,
  DetailItem,
  EmptyState,
  ErrorBanner,
  Icon,
  OwnerBadge,
  SkeletonRows,
  StatusBadge,
  useNotify,
} from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { formatMoney } from "@/lib/format";
import { useProduct, useSetProductStatus } from "../hooks/useProductQueries";
import { productHref } from "../config/navigation";
import { isFeatureEnabled } from "@/config/features";
import { ProductRatingCard } from "@/modules/reviews";
import ShopPriceDialog from "./ShopPriceDialog";

/** /dashboard/products/details?id=5 (useSearchParams -> page Suspense mein) */
export default function ProductDetailsPage() {
  const { t } = useI18n();
  const id = Number(useSearchParams().get("id"));
  if (!Number.isInteger(id) || id < 1) return <EmptyState icon="package" title={t("errors.PRODUCT_NOT_FOUND")} />;
  return <ProductDetails key={id} productId={id} />;
}

function ProductDetails({ productId }) {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const notify = useNotify();
  const { data: p, error, isPending, refetch } = useProduct(productId);
  const setStatus = useSetProductStatus();
  const [activeImage, setActiveImage] = useState(0);
  const [priceFor, setPriceFor] = useState(null);

  if (isPending) return <SkeletonRows rows={6} />;
  if (error) return <ErrorBanner error={error} onRetry={() => refetch()} />;

  const canEdit = p.canEdit && can("product.update");
  const image = p.images[Math.min(activeImage, p.images.length - 1)];
  const toggle = () =>
    setStatus.mutate(
      { id: p.id, status: p.status === "active" ? "inactive" : "active" },
      { onSuccess: () => notify.success(t("products.statusChanged")), onError: notify.error }
    );

  return (
    <div className="space-y-6">
      <Link href={productHref.list} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrowLeft" size={16} />
        {t("products.title")}
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{p.name}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <OwnerBadge record={p} />
            <StatusBadge status={p.status} />
          </div>
        </div>
        {canEdit && (
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href={productHref.edit(p.id)}
              className="inline-flex items-center gap-2 rounded-theme border border-border bg-surface px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
            >
              <Icon name="edit" />
              {t("products.detail.edit")}
            </Link>
            <Button variant={p.status === "active" ? "dangerOutline" : "primary"} icon="power" loading={setStatus.isPending} onClick={toggle}>
              {p.status === "active" ? t("products.deactivate") : t("products.activate")}
            </Button>
          </div>
        )}
      </header>

      {p.status === "inactive" && (
        <p role="status" className="rounded-theme bg-accent/25 px-4 py-2.5 text-sm font-medium">
          {t("products.detail.inactiveBanner")}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* Tasveeren */}
        <section className="space-y-3">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element -- upload kiya hua image (storage URL)
            <img src={image.url} alt={image.altText || p.name} className="aspect-square w-full rounded-card border border-border bg-surface object-contain" />
          ) : (
            <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-card bg-surface-muted text-muted">
              <Icon name="package" size={48} />
              <span className="text-sm">{t("products.detail.noImages")}</span>
            </div>
          )}
          {p.images.length > 1 && (
            <ul className="flex gap-2 overflow-x-auto">
              {p.images.map((img, i) => (
                <li key={img.id}>
                  <button
                    type="button"
                    onClick={() => setActiveImage(i)}
                    aria-current={img.id === image?.id}
                    className={`h-16 w-16 overflow-hidden rounded-theme border-2 ${img.id === image?.id ? "border-primary" : "border-border"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- chhoti tasveer */}
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <DetailCard title={t("products.detail.info")} icon="package">
            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label={t("products.detail.category")} value={p.category?.name} emptyText={t("products.detail.none")} />
              <DetailItem label={t("products.detail.brand")} value={p.brand?.name} emptyText={t("products.detail.none")} />
              <DetailItem label={t("products.detail.supplier")} value={p.supplier?.name} emptyText={t("products.detail.none")} />
              <DetailItem
                label={t("products.detail.gst")}
                value={
                  p.gstRate === null
                    ? t("products.gstNotSetLong")
                    : t("products.detail.gstValue", {
                        rate: p.gstRate,
                        mode: p.taxInclusive ? t("products.detail.inclusive") : t("products.detail.exclusive"),
                      })
                }
              />
              {p.manufacturer && <DetailItem label={t("products.detail.manufacturer")} value={p.manufacturer} />}
            </dl>
            {p.description && <p className="mt-4 whitespace-pre-line text-sm text-muted">{p.description}</p>}
          </DetailCard>
          <ProductFacts product={p} />
          {isFeatureEnabled("reviews") && <ProductRatingCard productId={p.id} />}
        </div>
      </div>

      {/* Pack sizes aur daam */}
      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <h2 className="border-b border-border p-4 font-heading text-base font-semibold">{t("products.detail.variants")}</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="border-b border-border bg-surface-muted">
              <tr>
                {["colPack", "colSku", "colBuy", "colSell", "colAvailable"].map((k) => (
                  <th key={k} scope="col" className={`px-4 py-3 text-xs font-semibold text-muted ${["colBuy", "colSell"].includes(k) ? "text-right" : "text-left"}`}>
                    {t(`products.detail.${k}`)}
                  </th>
                ))}
                {p.canSetShopPrice && <th scope="col" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {p.variants.map((v) => (
                <tr key={v.id} className={v.status !== "active" || !v.available ? "opacity-60" : ""}>
                  <td className="px-4 py-3 font-semibold">{v.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {v.sku}
                    {v.barcode && <span className="block text-muted">{v.barcode}</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums">{formatMoney(v.purchasePrice, locale)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold tabular-nums">
                    {v.sellingPrice === null ? <span className="font-sans text-xs font-normal text-muted">{t("products.priceNotSet")}</span> : formatMoney(v.sellingPrice, locale)}
                    {v.hasShopPrice && v.sellingPrice !== v.catalogPrice.sellingPrice && (
                      <span className="block text-[11px] font-normal text-muted">
                        {t("products.detail.catalogPrice", { price: formatMoney(v.catalogPrice.sellingPrice, locale) })}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {!v.available ? (
                      <Badge tone="neutral">{t("products.detail.notSold")}</Badge>
                    ) : (
                      <span className="flex flex-wrap gap-1">
                        <StatusBadge status={v.status} />
                        {v.hasShopPrice && <Badge tone="info">{t("products.detail.yourPrice")}</Badge>}
                      </span>
                    )}
                  </td>
                  {p.canSetShopPrice && (
                    <td className="px-4 py-3 text-right">
                      {can("product.update") && (
                        <Button size="sm" variant="secondary" icon="rupee" onClick={() => setPriceFor(v)}>
                          {t("products.detail.setPrice")}
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ShopPriceDialog product={p} variant={priceFor} onClose={() => setPriceFor(null)} />
    </div>
  );
}

/** Asli catalog ki jaankari: specs, source, tasveer ka license (sab manufacturer page se; khaali ho to kuch nahi) */
export function ProductFacts({ product: p, showManufacturer = false }) {
  const { t } = useI18n();
  const img = p.images?.[0];
  if (!p.specifications?.length && !p.sourceUrl && !img?.license) return null;
  const rows = [...(showManufacturer && p.manufacturer ? [{ label: t("products.detail.manufacturer"), value: p.manufacturer }] : []), ...(p.specifications || [])];
  return (
    <DetailCard title={t("products.detail.specs")} icon="fileText">
      {rows.length > 0 && (
        <dl className="divide-y divide-border text-sm">
          {rows.map((s, i) => (
            <div key={`${s.label}-${i}`} className="grid gap-1 py-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4">
              <dt className="text-muted">{s.label}</dt>
              <dd className="font-medium">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-3 space-y-1 text-xs text-muted">
        {p.sourceUrl && (
          <p>
            {t("products.detail.source")}{" "}
            <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="break-all font-semibold text-primary hover:underline">
              {p.sourceUrl.replace(/^https?:\/\//, "").slice(0, 70)}
            </a>
          </p>
        )}
        <p>{t("products.detail.labelNote")}</p>
        {img?.license && (
          <p>
            {t("products.detail.imageLicense", { license: img.license })}
            {img.attribution ? ` · ${img.attribution}` : ""}
          </p>
        )}
      </div>
    </DetailCard>
  );
}
