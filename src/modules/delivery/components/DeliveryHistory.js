"use client";

import { PageHeader } from "@/components/ui";
import { useI18n } from "@/i18n";
import { DeliveryOrders } from "./PartnerParts";

// Delivery partner: pehle ki deliveries (pahunchaye / radd) - wahi list, "Delivered" se shuru
export default function DeliveryHistory() {
  const { t } = useI18n();
  return (
    <div className="space-y-6">
      <PageHeader title={t("delivery.history.title")} description={t("delivery.history.description")} />
      <DeliveryOrders title={t("delivery.history.list")} mine linkToOrder={false} initialGroup="delivered" />
    </div>
  );
}
