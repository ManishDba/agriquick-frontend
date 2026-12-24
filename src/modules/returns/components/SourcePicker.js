"use client";

import { useEffect, useState } from "react";
import { DetailCard, ErrorBanner, SearchSelect } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { formatDate, formatMoney } from "@/lib/format";
import { useReturnSources } from "../hooks/useReturnQueries";

/** Pehla kadam: asli bill (sales) ya kharid (purchases) khojo aur chuno */
export default function SourcePicker({ type, onPick }) {
  const { t, locale } = useI18n();
  const { user: me } = useAuth();
  const isPlatform = me.role.scope === "platform";
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);
  const sources = useReturnSources(type, { search, limit: 20 });

  return (
    <DetailCard title={t(`returns.${type}.pickTitle`)} icon={type === "sales" ? "fileText" : "cart"}>
      {sources.error && <ErrorBanner error={sources.error} onRetry={() => sources.refetch()} />}
      <SearchSelect
        label={t(`returns.${type}.pickLabel`)}
        hint={t(`returns.${type}.pickHint`)}
        placeholder={t(`returns.${type}.pickPlaceholder`)}
        emptyText={t(`returns.${type}.pickEmpty`)}
        query={query}
        onQueryChange={setQuery}
        loading={sources.isFetching}
        options={(sources.data || []).map((s) => ({
          value: s.id,
          label: `${s.number} · ${s.party}`,
          description: [formatDate(s.date, locale), formatMoney(s.total, locale), s.orderNumber || s.billNo, s.phone, isPlatform && s.shop.name].filter(Boolean).join(" · "),
          badge: s.returned > 0 ? t("returns.returnedBadge", { amount: formatMoney(s.returned, locale) }) : null,
        }))}
        selected={null}
        onSelect={(o) => onPick(o.value)}
      />
    </DetailCard>
  );
}
