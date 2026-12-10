import Icon from "./Icon";

// Design system ke buttons. Rang theme tokens se (hardcode nahi).
const VARIANTS = {
  primary:
    "bg-primary text-primary-foreground hover:bg-secondary hover:text-secondary-foreground disabled:hover:bg-primary disabled:hover:text-primary-foreground",
  secondary: "border border-border bg-surface text-text hover:border-primary hover:text-primary",
  ghost: "text-muted hover:bg-surface-muted hover:text-text",
  danger: "bg-danger text-surface hover:opacity-90",
  dangerOutline: "border border-border bg-surface text-danger hover:border-danger",
};

const SIZES = {
  sm: "px-2.5 py-1.5 text-xs gap-1.5",
  md: "px-4 py-2.5 text-sm gap-2",
  icon: "p-2",
};

export default function Button({
  variant = "primary",
  size = "md",
  icon,
  loading = false,
  className = "",
  children,
  type = "button",
  disabled,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center rounded-theme font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon && <Icon name={icon} size={size === "sm" ? 14 : 18} />
      )}
      {children}
    </button>
  );
}
