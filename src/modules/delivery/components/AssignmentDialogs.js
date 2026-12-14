"use client";

import { useState } from "react";
import { Badge, Button, Dialog, ErrorBanner, TextAreaField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { useAssignable, useAssignOrder, useRespondAssignment } from "../hooks/useDeliveryQueries";
import { AVAILABILITY_TONE } from "../config/deliveryOptions";
import { PartnerAvatar } from "./PartnersManager";

/** Footer wala dialog (form ke bina) */
export function ActionDialog({ title, description, busy, confirmLabel, danger, disabled, onConfirm, onClose, children }) {
  const { t } = useI18n();
  return (
    <Dialog
      open
      onClose={busy ? () => {} : onClose}
      title={title}
      description={description}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button variant={danger ? "danger" : "primary"} loading={busy} disabled={disabled} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}

/** Shop: partner chuno (assign / reassign). Khaali pehle, kam kaam wale pehle; bhara hua (capacity) band. */
export function AssignDialog({ order, currentPartnerId, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const options = useAssignable(order.id);
  const assign = useAssignOrder();
  const [partnerId, setPartnerId] = useState(null);
  const [note, setNote] = useState("");
  const { fields, rest } = formErrors(assign.error, t);
  const list = options.data || [];

  return (
    <ActionDialog
      title={t(currentPartnerId ? "delivery.assignDialog.reassignTitle" : "delivery.assignDialog.title", { number: order.orderNumber })}
      description={t(currentPartnerId ? "delivery.assignDialog.reassignHint" : "delivery.assignDialog.hint")}
      busy={assign.isPending}
      disabled={!partnerId}
      confirmLabel={t("delivery.assignDialog.confirm")}
      onClose={onClose}
      onConfirm={() =>
        assign.mutate(
          { orderId: order.id, partnerId, note },
          {
            onSuccess: () => {
              notify.success(t("delivery.assignDialog.done"));
              onClose();
            },
          }
        )
      }
    >
      <div className="space-y-4">
        <ErrorBanner error={rest || options.error} />
        {options.isPending ? (
          <p className="h-24 animate-pulse rounded-theme bg-surface-muted" />
        ) : !list.length ? (
          <p className="rounded-theme bg-surface-muted p-3 text-sm text-muted">{t("delivery.assign.none")}</p>
        ) : (
          <div role="radiogroup" aria-label={t("delivery.assignDialog.partners")} className="max-h-72 space-y-2 overflow-y-auto">
            {list.map((p) => {
              const disabled = p.current || p.atCapacity;
              return (
                <label key={p.id} className={`flex items-center gap-3 rounded-theme border-2 p-3 ${partnerId === p.id ? "border-primary bg-surface-tint" : "border-border"} ${disabled ? "opacity-60" : "cursor-pointer hover:border-primary/60"}`}>
                  <input type="radio" name="partner" className="sr-only" disabled={disabled} checked={partnerId === p.id} onChange={() => setPartnerId(p.id)} />
                  <PartnerAvatar partner={p} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                      <Badge tone={AVAILABILITY_TONE[p.availability]}>{t(`delivery.availability.${p.availability}`)}</Badge>
                      {t("delivery.assign.activeCount", { count: p.active })}
                      {p.vehicleNumber && <span className="font-mono">· {p.vehicleNumber}</span>}
                    </span>
                  </span>
                  {p.current && <Badge>{t("delivery.assign.current")}</Badge>}
                  {!p.current && p.atCapacity && <Badge tone="warning">{t("delivery.assignDialog.full")}</Badge>}
                </label>
              );
            })}
          </div>
        )}
        {fields.partnerId && <p className="text-xs text-danger">{fields.partnerId}</p>}
        <TextAreaField label={t("delivery.assignDialog.note")} hint={t("delivery.assignDialog.noteHint")} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} error={fields.note} />
      </div>
    </ActionDialog>
  );
}

/** Shop: partner hatao (order phir khaali) */
export function UnassignDialog({ order, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const assign = useAssignOrder();
  const [reason, setReason] = useState("");
  const { fields, rest } = formErrors(assign.error, t);
  return (
    <ActionDialog
      title={t("delivery.unassignDialog.title", { number: order.orderNumber })}
      description={t("delivery.unassignDialog.hint")}
      busy={assign.isPending}
      danger
      confirmLabel={t("delivery.assign.remove")}
      onClose={onClose}
      onConfirm={() => assign.mutate({ orderId: order.id, partnerId: null, reason }, { onSuccess: () => { notify.success(t("delivery.assign.removed")); onClose(); } })}
    >
      <div className="space-y-3">
        <ErrorBanner error={rest} />
        <TextAreaField label={t("delivery.unassignDialog.reason")} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} error={fields.reason} />
      </div>
    </ActionDialog>
  );
}

/** Partner: mana (wajah zaroori) */
export function RejectDialog({ assignment, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const respond = useRespondAssignment();
  const [reason, setReason] = useState("");
  const { fields, rest } = formErrors(respond.error, t);
  return (
    <ActionDialog
      title={t("delivery.rejectDialog.title", { number: assignment.order.orderNumber })}
      description={t("delivery.rejectDialog.hint")}
      busy={respond.isPending}
      danger
      confirmLabel={t("delivery.rejectDialog.confirm")}
      onClose={onClose}
      onConfirm={() => respond.mutate({ id: assignment.id, accept: false, reason }, { onSuccess: () => { notify.success(t("delivery.rejectDialog.done")); onClose(); } })}
    >
      <div className="space-y-3">
        <ErrorBanner error={rest} />
        <TextAreaField label={t("delivery.rejectDialog.reason")} required maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} error={fields.reason} />
      </div>
    </ActionDialog>
  );
}
