"use client";

import { useId } from "react";
import Icon from "./Icon";
import { controlClass } from "./Field";
import VoiceSearchButton from "./VoiceSearchButton";
import { useI18n } from "@/i18n";

/**
 * List / table ka khoj box: 🔍 + likhna + mic. Har manager page par yahi.
 *   <SearchInput value={q} onChange={setQ} placeholder={t("...")} className="flex-1" />
 */
export default function SearchInput({ value, onChange, placeholder, className = "" }) {
  const { t } = useI18n();
  const id = useId();
  return (
    <div className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        {t("common.search")}
      </label>
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input id={id} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${controlClass} border-border pl-10 pr-11`} />
      <VoiceSearchButton onResult={onChange} />
    </div>
  );
}
