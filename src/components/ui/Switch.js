/** Chalu / band switch (44px touch). labelledBy: likhe hue naam ka id */
export default function Switch({ checked, onChange, disabled = false, labelledBy }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-labelledby={labelledBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex h-11 w-14 shrink-0 touch-manipulation items-center justify-center disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className={`flex h-7 w-12 items-center rounded-full p-0.5 transition-colors ${checked ? "bg-primary" : "bg-border"}`}>
        <span className={`h-6 w-6 rounded-full bg-surface shadow-card transition-transform ${checked ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}
