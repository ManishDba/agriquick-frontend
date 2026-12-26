"use client";

import { useId, useState } from "react";
import { useI18n } from "@/i18n";
import { FIELD_RULES, fieldProblem } from "@/lib/fieldRules";

// Form fields: label (border ki line mein, .aq-field) + control + hint/error ek jaise har jagah.
export const controlClass =
  "w-full min-h-10.5 rounded-xl border bg-surface px-3.5 py-2.5 text-base text-text outline-none max-sm:py-1.5 sm:min-h-0 sm:rounded-theme sm:text-sm transition-colors duration-150 focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted";

const borderFor = (error) => (error ? "border-danger" : "border-border");

export function Field({ label, hint, error, required, children }) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="aq-field">
      <label htmlFor={id} title={typeof label === "string" ? label : undefined} className="aq-field-label">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": describedBy })}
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

/** rule = "phone" | "email" | "gst" | "pincode" | "upi" | "ifsc" | "account" | "vehicle" | "license": likhte waqt hi jaanch */
export function TextField({ rule, ...props }) {
  return rule && !props.disabled ? <RuleField rule={rule} {...props} /> : <PlainField {...props} />;
}

/** Galat akshar likhne hi nahi deta; box chhodte hi (ya poora bharte hi) galti turant batata hai. Backend phir bhi jaanchta hai */
function RuleField({ rule, error, onChange, onBlur, maxLength, ...props }) { // maxLength: lambai niyam tay karta hai
  const { t } = useI18n();
  const [touched, setTouched] = useState(false);
  const { clean, full, input } = FIELD_RULES[rule];
  const problem = touched || (full && String(props.value ?? "").length >= full) ? fieldProblem(rule, props.value) : null;
  return (
    <PlainField
      {...input}
      {...props}
      error={problem ? t(`errors.${problem}`) : error}
      onBlur={(e) => {
        setTouched(true);
        onBlur?.(e);
      }}
      onChange={(e) => {
        const el = e.target;
        const next = clean ? clean(el.value) : el.value;
        if (next !== el.value) {
          const caret = clean(el.value.slice(0, el.selectionStart ?? el.value.length)).length; // beech mein likhte waqt cursor wahin rahe
          el.value = next;
          el.setSelectionRange?.(caret, caret);
        }
        onChange?.(e);
      }}
    />
  );
}

function PlainField({ label, hint, error, required, className = "", ...props }) {
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      {(a11y) => <input {...a11y} {...props} className={`${controlClass} ${borderFor(error)} ${className}`} />}
    </Field>
  );
}

export function TextAreaField({ label, hint, error, required, className = "", ...props }) {
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      {(a11y) => (
        <textarea rows={3} {...a11y} {...props} className={`${controlClass} ${borderFor(error)} resize-y ${className}`} />
      )}
    </Field>
  );
}

/** options: [{ value, label, disabled? }] */
export function SelectField({ label, hint, error, required, options, placeholder, className = "", ...props }) {
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      {(a11y) => (
        <select {...a11y} {...props} className={`${controlClass} ${borderFor(error)} ${className}`}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
