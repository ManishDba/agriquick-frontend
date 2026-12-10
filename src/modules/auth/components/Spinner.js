export default function Spinner({ label, className = "" }) {
  return (
    <span role="status" className={`inline-flex items-center gap-2 text-muted ${className}`}>
      <span
        aria-hidden
        className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent"
      />
      {label && <span className="text-sm">{label}</span>}
    </span>
  );
}
