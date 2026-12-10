// Chhota status label. tone se rang (theme tokens).
const TONES = {
  success: "bg-success-container text-success",
  danger: "bg-danger-container text-danger",
  warning: "bg-accent/25 text-text",
  info: "bg-surface-tint text-primary",
  neutral: "bg-surface-muted text-muted",
};

export default function Badge({ tone = "neutral", mono = false, className = "", children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        mono ? "font-mono" : ""
      } ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
