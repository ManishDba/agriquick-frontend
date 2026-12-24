"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { useI18n } from "@/i18n";
import SourcePicker from "./SourcePicker";
import SalesReturnForm from "./SalesReturnForm";
import PurchaseReturnForm from "./PurchaseReturnForm";

/** /dashboard/returns/new?type=sales|purchases[&invoiceId= | &orderId= | &purchaseId=] (useSearchParams -> page Suspense mein) */
export default function ReturnFormPage() {
  const { t } = useI18n();
  const params = useSearchParams();
  const type = params.get("type") === "purchases" ? "purchases" : "sales";
  const fromUrl = (type === "sales" ? ["invoiceId", "orderId"] : ["purchaseId"]).map((key) => [key, Number(params.get(key))]).find(([, id]) => Number.isInteger(id) && id > 0);
  const [from, setFrom] = useState(fromUrl ? Object.fromEntries([fromUrl]) : null);
  const Form = type === "sales" ? SalesReturnForm : PurchaseReturnForm;

  return (
    <div className="space-y-6">
      <PageHeader title={t(`returns.${type}.newTitle`)} description={t(`returns.${type}.newDescription`)} />
      {from ? (
        <Form key={JSON.stringify(from)} from={from} onChangeSource={() => setFrom(null)} />
      ) : (
        <SourcePicker type={type} onPick={(id) => setFrom(type === "sales" ? { invoiceId: id } : { purchaseId: id })} />
      )}
    </div>
  );
}
