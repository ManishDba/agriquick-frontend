import { useId } from "react";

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

export function TextField({ label, hint, error, required, className = "", ...props }) {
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
