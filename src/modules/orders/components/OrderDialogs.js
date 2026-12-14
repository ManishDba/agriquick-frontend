"use client";

import { useState } from "react";
import { Button, Dialog, ErrorBanner, TextAreaField, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors, formatMoney } from "@/lib/format";
import { useCancelOrder, useChangeOrderStatus, useSetOrderDiscount } from "../hooks/useOrderQueries";
import { statusKey } from "../config/orderOptions";

/** Dialog ka saancha: form + Cancel/Confirm (mutation pending mein band) */
function FormDialog({ open, onClose, title, description, busy, onSubmit, confirmLabel, danger = false, children }) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="order-dialog-form" variant={danger ? "danger" : "primary"} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <form
        id="order-dialog-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="space-y-4"
      >
        {children}
      </form>
    </Dialog>
  );
}

/** Shop: agla status (note marzi) */
export function StatusDialog({ order, status, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const change = useChangeOrderStatus();
  const [note, setNote] = useState("");
  const { fields, rest } = formErrors(change.error, t);
  const label = status ? t(statusKey(status, order.fulfillment)) : "";
  return (
    <FormDialog
      open={Boolean(status)}
      onClose={onClose}
      title={t("orders.dialog.statusTitle", { status: label })}
      description={status === "OUT_FOR_DELIVERY" || (status === "DELIVERED" && !order.stockDeducted) ? t("orders.dialog.stockOutNote") : null}
      busy={change.isPending}
      confirmLabel={label}
      onSubmit={() =>
        change.mutate(
          { id: order.id, status, note },
          {
            onSuccess: () => {
              notify.success(t("orders.dialog.statusDone", { status: label }));
              onClose();
            },
          }
        )
      }
    >
      <ErrorBanner error={rest} />
      <TextAreaField label={t("orders.dialog.note")} hint={t("orders.dialog.noteHint")} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} error={fields.note} />
    </FormDialog>
  );
}

/** Cancel (customer / shop): wajah marzi; rakha stock wapas */
export function CancelDialog({ order, open, onClose }) {
  const { t } = useI18n();
  const notify = useNotify();
  const cancel = useCancelOrder();
  const [reason, setReason] = useState("");
  const { fields, rest } = formErrors(cancel.error, t);
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={t("orders.dialog.cancelTitle", { number: order.orderNumber })}
      description={t("orders.dialog.cancelMessage")}
      busy={cancel.isPending}
      confirmLabel={t("orders.dialog.cancelConfirm")}
      danger
      onSubmit={() =>
        cancel.mutate(
          { id: order.id, reason },
          {
            onSuccess: () => {
              notify.success(t("orders.dialog.cancelled"));
              onClose();
            },
          }
        )
      }
    >
      <ErrorBanner error={rest} />
      <TextAreaField label={t("orders.dialog.reason")} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} error={fields.reason} />
    </FormDialog>
  );
}

/** Shop: poore order par discount (rupaye); lines mein baant kar GST dobara */
export function DiscountDialog({ order, open, onClose }) {
  const { t, locale } = useI18n();
  const notify = useNotify();
  const save = useSetOrderDiscount();
  const [discount, setDiscount] = useState(String(order.totals.discountTotal || ""));
  const { fields, rest } = formErrors(save.error, t);
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={t("orders.dialog.discountTitle")}
      description={t("orders.dialog.discountHint", { subtotal: formatMoney(order.totals.subtotal, locale) })}
      busy={save.isPending}
      confirmLabel={t("orders.dialog.save")}
      onSubmit={() =>
        save.mutate(
          { id: order.id, discount: discount || "0" },
          {
            onSuccess: () => {
              notify.success(t("orders.dialog.discountSaved"));
              onClose();
            },
          }
        )
      }
    >
      <ErrorBanner error={rest} />
      <TextField label={t("orders.dialog.discount")} inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} error={fields.discount} />
    </FormDialog>
  );
}
