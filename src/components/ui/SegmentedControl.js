/**
 * Kuch options mein se ek (radio buttons, button jaise dikhte hain).
 *   <SegmentedControl label="Spacing" value={v} onChange={setV} options={[{ value, label, icon? }]} />
 */
import Icon from "./Icon";

export default function SegmentedControl({ label, value, onChange, options, className = "" }) {
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex flex-wrap gap-1 rounded-theme bg-surface-muted p-1 ${className}`}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-theme px-3 py-1.5 text-sm font-semibold transition-colors duration-150 sm:min-h-0 ${
              active ? "bg-surface text-text shadow-card" : "text-muted hover:text-text"
            }`}
          >
            {o.icon && <Icon name={o.icon} size={16} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
