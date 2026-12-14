"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Button, DetailCard, Icon } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { useAssignments } from "../hooks/useDeliveryQueries";
import {
  ASSIGNABLE_STATUSES,
  ASSIGNMENT_TONE,
} from "../config/deliveryOptions";
import { deliveryHref } from "../config/navigation";
import { AssignDialog, UnassignDialog } from "./AssignmentDialogs";
import { AssignmentHistoryRow } from "./AssignmentBoard";
import { DeliveryStatusBadge } from "./TrackingParts";
import { DeliveryProofCard } from "./ProofParts";

/**
 * Order details mein (sirf ghar delivery): kaun partner + assignment ki haalat (jawab ka intezaar / maana).
 * Shop (delivery.assign): dena / badalna / hatana (maal nikalne se pehle) + is order ka assignment itihaas.
 * Customer: partner ka naam + phone.
 */
export default function OrderDeliveryCard({ order }) {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const manager = can("delivery.assign");
  const [dialog, setDialog] = useState(null); // "assign" | "unassign"
  const [showHistory, setShowHistory] = useState(false);
  const history = useAssignments(
    { orderId: order.id, limit: 20 },
    { enabled: manager && order.fulfillment === "delivery" },
  );
  if (order.fulfillment !== "delivery") return null;

  const rows = history.data?.assignments || [];
  const current = rows.find(
    (a) => a.status === "PENDING" || a.status === "ACCEPTED",
  );
  const partner = order.deliveryPartner;
  const changeable = manager && ASSIGNABLE_STATUSES.includes(order.status);
  // Tracking: order confirm hone ke baad (customer: apna; shop: delivery.assign)
  const trackable =
    order.status !== "PENDING" && (manager || can("order.create"));

  return (
    <>
      <DetailCard
        title={t("delivery.assign.title")}
        icon="truck"
        action={
          trackable && (
            <Link
              href={deliveryHref.track(order.id)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-theme border border-border px-3 text-sm font-semibold text-primary hover:bg-surface-tint"
            >
              <Icon name="navigation" size={16} />
              {t("delivery.track.open")}
            </Link>
          )
        }
      >
        {partner ? (
          <div className="space-y-3">
            <div>
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {can("delivery.manage") ? (
                  <Link
                    href={deliveryHref.details(partner.id)}
                    className="hover:text-primary"
                  >
                    {partner.name}
                  </Link>
                ) : (
                  partner.name
                )}
                {current?.status === "PENDING" && (
                  <Badge tone={ASSIGNMENT_TONE.PENDING}>
                    {t("delivery.assignmentStatus.PENDING")}
                  </Badge>
                )}
                {current?.status === "ACCEPTED" && (
                  <DeliveryStatusBadge status={current.deliveryStatus} />
                )}
              </p>
              {partner.phone && (
                <a
                  href={`tel:${partner.phone}`}
                  className="inline-flex items-center gap-1 font-mono text-sm text-primary hover:underline"
                >
                  <Icon name="phone" size={14} />
                  {partner.phone}
                </a>
              )}
            </div>
            {changeable && current && (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setDialog("assign")}
                >
                  {t("delivery.assign.change")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon="close"
                  onClick={() => setDialog("unassign")}
                >
                  {t("delivery.assign.remove")}
                </Button>
              </div>
            )}
          </div>
        ) : changeable ? (
          <div className="space-y-2">
            <p className="text-sm text-muted">{t("delivery.assign.pick")}</p>
            <Button size="sm" icon="send" onClick={() => setDialog("assign")}>
              {t("delivery.assign.assign")}
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted">
            {t(
              order.status === "PENDING"
                ? "delivery.assign.notYet"
                : "delivery.assign.noneAssigned",
            )}
          </p>
        )}

        {manager && rows.length > 0 && (
          <div className="mt-3 border-t border-border pt-2">
            <button
              type="button"
              onClick={() => setShowHistory((s) => !s)}
              aria-expanded={showHistory}
              className="text-xs font-semibold text-primary hover:underline"
            >
              {t(
                showHistory
                  ? "delivery.assign.hideHistory"
                  : "delivery.assign.showHistory",
                { count: rows.length },
              )}
            </button>
            {showHistory && (
              <ul className="mt-1 divide-y divide-border">
                {rows.map((a) => (
                  <AssignmentHistoryRow
                    key={a.id}
                    a={a}
                    locale={locale}
                    showOrder={false}
                  />
                ))}
              </ul>
            )}
          </div>
        )}

        {dialog === "assign" && (
          <AssignDialog
            order={order}
            currentPartnerId={current?.partner?.id}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog === "unassign" && (
          <UnassignDialog order={order} onClose={() => setDialog(null)} />
        )}
      </DetailCard>
      {order.status === "DELIVERED" && <DeliveryProofCard orderId={order.id} />}
    </>
  );
}
