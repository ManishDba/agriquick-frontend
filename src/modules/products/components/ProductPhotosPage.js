"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Button,
  EmptyState,
  ErrorBanner,
  Icon,
  ImagePicker,
  PageHeader,
  Pagination,
  SegmentedControl,
  SelectField,
  SkeletonRows,
  TextField,
  Thumb,
  controlClass,
  useNotify,
} from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { useAddProductImage, useProducts } from "../hooks/useProductQueries";
import { BULK_PHOTO_LIMIT, IMAGE_LICENSES, LIMITS } from "../config/productOptions";
import { productHref } from "../config/navigation";
import matchPhotoFile from "../utils/matchPhotoFile";

const PAGE_SIZE = 100;
let seq = 0;

/** Asli photo hai? (AgriQuick ki banayi illustration photo nahi maani jaati) */
const realPhoto = (p) => p.images.find((i) => !i.generated);

/**
 * Product photos ek jagah: kai photos ek saath (file naam se product apne aap),
 * har photo ke saath haq (license) + source; bina photo wale products ki list.
 * Shop admin: apne products; platform admin: catalog + sab.
 */
export default function ProductPhotosPage() {
  const { t, tError } = useI18n();
  const notify = useNotify();
  const { user: me } = useAuth();
  const isPlatform = me.role.scope === "platform";
  const add = useAddProductImage();

  // Photo ka haq: sab uploads par lagta hai
  const [licenseKind, setLicenseKind] = useState("own");
  const [licenseText, setLicenseText] = useState("");
  const [source, setSource] = useState("");

  const [show, setShow] = useState("missing");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  const products = useProducts({
    scope: isPlatform ? "all" : "shop",
    photo: show === "missing" ? "missing" : "",
    search,
    sort: "name_asc",
    page,
    limit: PAGE_SIZE,
  });
  const list = useMemo(() => products.data?.products || [], [products.data]);

  // Line mein lagi photos: { key, file, url, productId, status: ready|uploading|done|error, error? }
  const [queue, setQueue] = useState([]);
  const [running, setRunning] = useState(false);
  useEffect(() => () => queue.forEach((q) => URL.revokeObjectURL(q.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const license = licenseKind === "other" ? licenseText.trim() : IMAGE_LICENSES.find((l) => l.value === licenseKind).text;
  const sourceOk = !source.trim() || /^https?:\/\/\S+$/i.test(source.trim());
  const rightsOk = Boolean(license) && sourceOk;
  const meta = () => ({ license, source: source.trim() || undefined });

  const productOptions = list
    .filter((p) => p.canEdit)
    .map((p) => ({ value: String(p.id), label: p.brand ? `${p.name} (${p.brand.name})` : p.name }));
  const labelFor = (id) => productOptions.find((o) => o.value === id)?.label || "";

  const addFiles = (files) => {
    const room = BULK_PHOTO_LIMIT - queue.filter((q) => q.status !== "done").length;
    if (files.length > room) notify.error({ code: "PHOTO_BATCH_LIMIT", params: { max: BULK_PHOTO_LIMIT } });
    const rows = files.slice(0, Math.max(0, room)).map((file) => {
      const productId = String(matchPhotoFile(file.name, list.filter((p) => p.canEdit)) ?? "");
      return { key: `f${(seq += 1)}`, file, url: URL.createObjectURL(file), productId, productLabel: labelFor(productId), status: "ready" };
    });
    setQueue((q) => [...q, ...rows]);
  };
  // Product chuna: naam bhi line mein (upload ke baad wo "bina photo" list se hat jaata hai)
  const pickProduct = (key, productId) => patchRow(key, { productId, productLabel: labelFor(productId), status: "ready" });
  const patchRow = (key, patch) => setQueue((q) => q.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const dropRow = (key) =>
    setQueue((q) => {
      const row = q.find((r) => r.key === key);
      if (row) URL.revokeObjectURL(row.url);
      return q.filter((r) => r.key !== key);
    });
  const clearDone = () =>
    setQueue((q) => {
      q.filter((r) => r.status === "done").forEach((r) => URL.revokeObjectURL(r.url));
      return q.filter((r) => r.status !== "done");
    });

  const ready = queue.filter((r) => r.status !== "done" && r.productId);
  const unmatched = queue.filter((r) => r.status !== "done" && !r.productId).length;

  // Ek-ek karke (server par bojh kam, har line ka apna haal)
  const uploadAll = async () => {
    setRunning(true);
    let done = 0;
    for (const row of ready) {
      patchRow(row.key, { status: "uploading", error: null });
      try {
        await add.mutateAsync({ id: Number(row.productId), file: row.file, meta: meta() });
        patchRow(row.key, { status: "done" });
        done += 1;
      } catch (err) {
        patchRow(row.key, { status: "error", error: err });
      }
    }
    setRunning(false);
    if (done) notify.success(t("products.photos.uploaded", { count: done }));
  };

  const uploadOne = (product) => (file) => {
    if (!rightsOk) return notify.error({ code: "IMAGE_LICENSE_REQUIRED" });
    add.mutate(
      { id: product.id, file, meta: meta() },
      { onSuccess: () => notify.success(t("products.photos.uploadedOne", { name: product.name })), onError: notify.error }
    );
  };

  const statusBadge = (row) => {
    if (row.status === "done") return <Badge tone="success">{t("products.photos.status.done")}</Badge>;
    if (row.status === "uploading") return <Badge tone="info">{t("products.photos.status.uploading")}</Badge>;
    if (row.status === "error") return <Badge tone="danger">{t("products.photos.status.error")}</Badge>;
    return row.productId ? <Badge tone="info">{t("products.photos.status.ready")}</Badge> : <Badge tone="warning">{t("products.photos.status.choose")}</Badge>;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("products.photos.title")}
        description={isPlatform ? t("products.photos.platformDescription") : t("products.photos.shopDescription")}
        actions={
          <Link href={productHref.list} className="inline-flex items-center gap-2 rounded-theme border border-border px-4 py-2.5 text-sm font-semibold hover:bg-surface-muted">
            <Icon name="package" />
            {t("products.nav")}
          </Link>
        }
      />

      {/* 1. Photo ka haq */}
      <section className="space-y-4 rounded-theme border border-border bg-surface p-5 shadow-card">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-tint text-primary">
            <Icon name="shieldCheck" />
          </span>
          <div>
            <h2 className="font-heading text-base font-bold">{t("products.photos.rightsTitle")}</h2>
            <p className="text-sm text-muted">{t("products.photos.rightsHint")}</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <SelectField
            label={t("products.photos.license")}
            value={licenseKind}
            onChange={(e) => setLicenseKind(e.target.value)}
            options={IMAGE_LICENSES.map((l) => ({ value: l.value, label: t(`products.photos.licenses.${l.value}`) }))}
          />
          {licenseKind === "other" && (
            <TextField
              label={t("products.photos.licenseText")}
              value={licenseText}
              maxLength={200}
              required
              onChange={(e) => setLicenseText(e.target.value)}
              error={!licenseText.trim() ? t("errors.IMAGE_LICENSE_REQUIRED") : undefined}
            />
          )}
          <TextField
            label={t("products.photos.source")}
            hint={t("products.photos.sourceHint")}
            placeholder="https://"
            value={source}
            maxLength={500}
            onChange={(e) => setSource(e.target.value)}
            error={sourceOk ? undefined : t("errors.IMAGE_SOURCE_INVALID")}
          />
        </div>
      </section>

      {/* 2. Kai photos ek saath */}
      <section className="space-y-4 rounded-theme border border-border bg-surface p-5 shadow-card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-heading text-base font-bold">{t("products.photos.bulkTitle")}</h2>
            <p className="text-sm text-muted">{t("products.photos.bulkHint", { max: BULK_PHOTO_LIMIT })}</p>
          </div>
          <ImagePicker multiple icon="imagePlus" disabled={running} onSelect={addFiles}>
            {t("products.photos.choose")}
          </ImagePicker>
        </div>

        {queue.length > 0 && (
          <>
            <ul className="divide-y divide-border rounded-theme border border-border">
              {queue.map((row) => (
                <li key={row.key} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Thumb url={row.url} size={56} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold" title={row.file.name}>
                        {row.file.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {statusBadge(row)}
                        {row.status === "error" && <span className="text-xs text-danger">{tError(row.error)}</span>}
                      </div>
                    </div>
                  </div>
                  <select
                    aria-label={t("products.photos.product")}
                    value={row.productId}
                    disabled={running || row.status === "done" || row.status === "uploading"}
                    onChange={(e) => pickProduct(row.key, e.target.value)}
                    className={`${controlClass} border-border sm:w-80`}
                  >
                    <option value="">{t("products.photos.pickProduct")}</option>
                    {(row.productId && !productOptions.some((o) => o.value === row.productId)
                      ? [{ value: row.productId, label: row.productLabel }, ...productOptions]
                      : productOptions
                    ).map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="icon"
                    variant="ghost"
                    icon="close"
                    aria-label={t("products.photos.remove")}
                    disabled={running && row.status === "uploading"}
                    onClick={() => dropRow(row.key)}
                  />
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">
                {unmatched > 0 ? t("products.photos.unmatched", { count: unmatched }) : t("products.photos.allMatched")}
              </p>
              <div className="flex gap-2">
                {queue.some((r) => r.status === "done") && (
                  <Button variant="ghost" size="sm" onClick={clearDone} disabled={running}>
                    {t("products.photos.clearDone")}
                  </Button>
                )}
                <Button icon="upload" loading={running} disabled={!ready.length || !rightsOk} onClick={uploadAll}>
                  {t("products.photos.uploadAll", { count: ready.length })}
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* 3. Products: bina photo wale pehle */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SegmentedControl
            label={t("products.photos.show")}
            value={show}
            onChange={(v) => {
              setShow(v);
              setPage(1);
            }}
            options={[
              { value: "missing", label: t("products.photos.showMissing"), icon: "imagePlus" },
              { value: "all", label: t("products.photos.showAll"), icon: "package" },
            ]}
          />
          <div className="relative sm:w-72">
            <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              aria-label={t("products.photos.search")}
              placeholder={t("products.photos.search")}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className={`${controlClass} border-border pl-9`}
            />
          </div>
        </div>

        {products.isError ? (
          <ErrorBanner error={products.error} onRetry={() => products.refetch()} />
        ) : products.isLoading ? (
          <SkeletonRows rows={4} />
        ) : list.length === 0 ? (
          <div className="rounded-theme border border-border bg-surface">
            <EmptyState
              icon={show === "missing" ? "badgeCheck" : "search"}
              title={show === "missing" && !search ? t("products.photos.noneMissing") : t("products.photos.noResults")}
              message={isPlatform ? undefined : t("products.photos.catalogNote")}
            />
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {list.map((p) => {
              const photo = realPhoto(p);
              const full = p.images.length >= LIMITS.images;
              return (
                <li key={p.id} className="flex gap-3 rounded-theme border border-border bg-surface p-3 shadow-card">
                  <Thumb url={photo?.url || p.images[0]?.url} size={72} fit="contain" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <Link href={productHref.edit(p.id)} className="truncate text-sm font-semibold hover:text-primary" title={p.name}>
                      {p.name}
                    </Link>
                    <p className="truncate text-xs text-muted">{[p.brand?.name, p.category?.name].filter(Boolean).join(" · ")}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      {photo ? (
                        <Badge tone="success">{t("products.photos.hasPhoto", { count: p.images.filter((i) => !i.generated).length })}</Badge>
                      ) : (
                        <Badge tone="warning">{p.images.length ? t("products.photos.onlyIllustration") : t("products.photos.noPhoto")}</Badge>
                      )}
                    </div>
                    {p.canEdit && !full && (
                      <div>
                        <ImagePicker size="sm" variant="ghost" icon="imagePlus" disabled={add.isPending || running} onSelect={uploadOne(p)}>
                          {t("products.photos.addOne")}
                        </ImagePicker>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {products.data?.pagination && products.data.pagination.pages > 1 && (
          <Pagination pagination={products.data.pagination} onPageChange={setPage} />
        )}
      </section>
    </div>
  );
}
