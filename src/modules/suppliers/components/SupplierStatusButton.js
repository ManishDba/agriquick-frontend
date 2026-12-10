"use client";

import { useState } from "react";
import { Button, ConfirmDialog, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useSetSupplierStatus } from "../hooks/useSupplierQueries";

/** Chalu turant; band karne se pehle "pakka?" (nayi kharid band ho jaati hai) */
export default function SupplierStatusButton({ supplier, size = "md", variant }) {
  const { t } = useI18n();
  const notify = useNotify();
  const setStatus = useSetSupplierStatus();
  const [confirm, setConfirm] = useState(false);
  const active = supplier.status === "active";

  const change = (status) =>
    setStatus.mutateAsync({ id: supplier.id, status }).then(() => notify.success(t("suppliers.statusChanged")));

  return (
    <>
      <Button
        size={size}
        variant={variant || (active ? "dangerOutline" : "primary")}
        icon="power"
        loading={!confirm && setStatus.isPending}
        onClick={() => (active ? setConfirm(true) : change("active").catch(notify.error))}
      >
        {active ? t("suppliers.deactivate") : t("suppliers.activate")}
      </Button>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        danger
        title={t("suppliers.confirmDeactivateTitle")}
        message={t("suppliers.confirmDeactivate", { name: supplier.name })}
        confirmLabel={t("suppliers.deactivate")}
        onConfirm={() => change("inactive")}
      />
    </>
  );
}
