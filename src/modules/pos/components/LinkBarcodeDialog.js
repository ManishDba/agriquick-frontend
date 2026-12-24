"use client";

import { useEffect, useState } from "react";
import { Button, Dialog, ErrorBanner, SearchSelect } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useLinkBarcode, usePosProducts } from "../hooks/usePosQueries";

/** Anjaana barcode: product chuno, barcode us par jud jaata hai (sirf is shop ke liye) aur bill mein aa jaata hai */
export default function LinkBarcodeDialog({ code, shopId, onLinked, onClose }) {
  const { t } = useI18n();
  const link = useLinkBarcode();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState(null);
  useEffect(() => {
    const id = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);
  const products = usePosProducts({ shopId, search });

  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title={t("pos.link.title")}
      description={t("pos.link.description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={link.isPending}>
            {t("common.cancel")}
          </Button>
          <Button icon="plus" disabled={!picked} loading={link.isPending} onClick={() => link.mutate({ variantId: picked.value, barcode: code, shopId }, { onSuccess: (d) => onLinked(d.product) })}>
            {t("pos.link.save")}
          </Button>
        </>
      }
    >
      <div className="min-h-72 space-y-4">
        <p className="rounded-theme bg-surface-muted px-3 py-2 text-center font-mono text-lg font-bold tracking-wider">{code}</p>
        <ErrorBanner error={link.error} />
        <SearchSelect
          label={t("pos.link.product")}
          required
          query={query}
          onQueryChange={setQuery}
          options={(products.data || []).map((p) => ({ value: p.variantId, label: `${p.name} · ${p.pack}`, description: p.sku }))}
          loading={products.isFetching}
          selected={picked}
          onSelect={(o) => {
            setPicked(o);
            link.reset();
          }}
          onClear={() => setPicked(null)}
          placeholder={t("pos.search")}
          emptyText={t("pos.noResults")}
        />
      </div>
    </Dialog>
  );
}
