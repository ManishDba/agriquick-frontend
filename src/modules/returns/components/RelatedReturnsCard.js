"use client";

import Link from "next/link";
import { DetailCard, Icon } from "@/components/ui";
import { isFeatureEnabled } from "@/config/features";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { useReturns } from "../hooks/useReturnQueries";
import { returnHref } from "../config/navigation";
import { ReturnRow } from "./ReturnsManager";

/**
 * Order / purchase details mein: is bill ki wapsiyan + "Wapsi karein".
 *   <RelatedReturnsCard type="sales" from={{ orderId: 5 }} />   <RelatedReturnsCard type="purchases" from={{ purchaseId: 3 }} />
 */
export default function RelatedReturnsCard({ type, from }) {
  const { t } = useI18n();
  const { can } = useAuth();
  const visible = isFeatureEnabled("returns") && can("return.view");
  const { data } = useReturns(type, { ...from, limit: 20 }, { enabled: visible });
  if (!visible) return null;
  const list = data?.returns || [];
  return (
    <DetailCard title={t("returns.title")} icon="undo">
      {list.length > 0 && (
        <ul className="mb-3 divide-y divide-border rounded-theme border border-border">
          {list.map((r) => (
            <li key={r.id}>
              <ReturnRow type={type} record={r} />
            </li>
          ))}
        </ul>
      )}
      {can("return.manage") && (
        <Link href={returnHref.create(type, from)} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-theme border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:text-primary">
          <Icon name="undo" size={18} />
          {t(`returns.${type}.start`)}
        </Link>
      )}
    </DetailCard>
  );
}
