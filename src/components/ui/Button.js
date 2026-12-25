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

// Phone (sm se neeche): app jaisa - chhota par ungli se dabne layak. 1rem = 13px (globals.css): md 34px, sm 31px, icon 34x34. Badi screen: pehle jaisa.
const SIZES = {
  sm: "min-h-9.5 px-3 py-1 text-sm gap-1.5 sm:min-h-0 sm:px-2.5 sm:py-1.5 sm:text-xs",
  md: "min-h-10.5 px-3.5 py-1.5 text-sm gap-1.5 sm:min-h-0 sm:gap-2 sm:px-4 sm:py-2.5",
  icon: "min-h-10.5 min-w-10.5 p-2 sm:min-h-0 sm:min-w-0",
  // Product card ka "Add" (ghani grid): 33px, chhota likha
  compact: "min-h-10 px-3 py-1.5 text-sm gap-1.5",
  // Neeche chipki patti (StickyActionBar) ka mukhya button: 36px (anguthe ke liye kaafi), chhota likha
  bar: "min-h-11 px-4 py-2 text-sm gap-1.5",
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
      className={`inline-flex touch-manipulation items-center justify-center rounded-xl font-semibold transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] sm:rounded-theme disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon && <Icon name={icon} size={size === "sm" ? 14 : size === "compact" || size === "bar" ? 16 : 18} className="max-sm:h-3.5 max-sm:w-3.5" />
      )}
      {children}
    </button>
  );
}
