"use client";

import { useEffect, useId, useRef, useState } from "react";
import Icon from "./Icon";
import { controlClass } from "./Field";
import VoiceSearchButton from "./VoiceSearchButton";
import { useI18n } from "@/i18n";

/**
 * Search wala dropdown (combobox). Data lana parent ka kaam (khoj text -> options), ye sirf dikhata/chunta hai.
 *   <SearchSelect label="Customer" query={q} onQueryChange={setQ} options={[{ value, label, description?, disabled?, badge? }]}
 *                 loading={isFetching} selected={opt} onSelect={setOpt} onClear={() => setOpt(null)} />
 * Keyboard: ↑ ↓ chunna, Enter lena, Esc band. Screen reader: role combobox / listbox.
 */
export default function SearchSelect({
  label,
  hint,
  error,
  required,
  query,
  onQueryChange,
  options,
  loading = false,
  selected,
  onSelect,
  onClear,
  placeholder,
  emptyText,
  footer,
  disabled = false,
}) {
  const { t } = useI18n();
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);

  // Bahar click -> band
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const choose = (option) => {
    if (!option || option.disabled) return;
    onSelect(option);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (!enabled.length) return;
      const pos = enabled.indexOf(active);
      const next = e.key === "ArrowDown" ? enabled[(pos + 1) % enabled.length] : enabled[(pos - 1 + enabled.length) % enabled.length];
      setActive(next);
      document.getElementById(`${id}-opt-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && open && active >= 0) {
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation(); // dialog band na ho
      setOpen(false);
    }
  };

  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div ref={wrapRef} className={`aq-field ${selected ? "[--aq-field-bg:var(--aq-surface-tint)]" : ""}`}>
      <label htmlFor={id} className="aq-field-label">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>

      {selected ? (
        <div className={`flex items-center gap-3 rounded-theme border bg-surface-tint px-3 py-2 ${error ? "border-danger" : "border-primary/40"}`}>
          <Icon name="badgeCheck" className="text-primary" />
          <div className="min-w-0 flex-1">
            <p id={id} className="truncate text-sm font-semibold">
              {selected.label}
            </p>
            {selected.description && <p className="truncate text-xs text-muted">{selected.description}</p>}
          </div>
          {!disabled && (
            <button
              type="button"
              onClick={() => {
                onClear();
                setTimeout(() => inputRef.current?.focus(), 0);
              }}
              aria-label={t("common.clearSelection", { label: selected.label })}
              className="rounded-theme p-1 text-muted hover:bg-surface-muted hover:text-text"
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
      ) : (
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            ref={inputRef}
            id={id}
            type="text"
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={open && active >= 0 ? `${id}-opt-${active}` : undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            disabled={disabled}
            value={query}
            placeholder={placeholder}
            onChange={(e) => {
              onQueryChange(e.target.value);
              setOpen(true);
              setActive(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            className={`${controlClass} ${error ? "border-danger" : "border-border"} pl-10 pr-11`}
          />
          {loading && <span aria-hidden className="absolute right-11 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-primary border-t-transparent" />}
          {!disabled && (
            <VoiceSearchButton
              onResult={(text) => {
                onQueryChange(text);
                setOpen(true);
                setActive(-1);
              }}
            />
          )}
        </div>
      )}

      {open && !selected && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-theme border border-border bg-surface shadow-raised">
          <ul id={listId} role="listbox" aria-label={label} className="max-h-64 overflow-y-auto py-1">
            {options.map((o, i) => (
              <li
                key={o.value}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={active === i}
                aria-disabled={o.disabled || undefined}
                onMouseDown={(e) => e.preventDefault()} // input ka focus na jaye
                onClick={() => choose(o)}
                onMouseEnter={() => !o.disabled && setActive(i)}
                className={`flex items-center justify-between gap-3 px-3 py-2 text-sm ${
                  o.disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                } ${active === i ? "bg-surface-muted" : ""}`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{o.label}</span>
                  {o.description && <span className="block truncate text-xs text-muted">{o.description}</span>}
                </span>
                {o.badge && <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-muted">{o.badge}</span>}
              </li>
            ))}
            {!options.length && (
              <li role="presentation" className="px-3 py-3 text-sm text-muted">
                {loading ? t("common.loading") : emptyText}
              </li>
            )}
          </ul>
          {footer && <div className="border-t border-border bg-surface-muted/60 px-3 py-2 text-xs text-muted">{footer}</div>}
        </div>
      )}

      {error ? (
        <p id={`${id}-error`} className="text-xs text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
