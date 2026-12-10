"use client";

import { useEffect, useState } from "react";
import { getHealth } from "../services/health.service";
import { useI18n } from "@/i18n";

export default function HealthStatus() {
  const { t, tError } = useI18n();
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    getHealth()
      .then((data) => setState({ loading: false, ok: true, data }))
      .catch((error) => setState({ loading: false, ok: false, error }));
  }, []);

  if (state.loading) {
    return <p className="text-muted">{t("health.checking")}</p>;
  }

  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-card">
      <p className={`font-semibold ${state.ok ? "text-success" : "text-danger"}`}>
        {t("health.backend")}: {state.ok ? t("health.connected") : t("health.unreachable")}
      </p>
      <p className="text-sm text-muted">
        {t("health.database")}: {state.ok ? t(`health.${state.data.db}`) : tError(state.error)}
      </p>
    </div>
  );
}
