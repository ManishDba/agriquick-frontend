import Icon from "./Icon";

// Details pages (shop, supplier, aage product/customer) ke card aur jaankari ke dabbe.

/** Heading (icon ke saath) + optional button + andar ka content */
export function DetailCard({ title, icon, action, children }) {
  return (
    <section className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold sm:text-base">
          <Icon name={icon} className="text-primary" />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Ek jaankari: label + value (khaali ho to emptyText, halka) */
export function DetailItem({ label, value, mono = false, emptyText = "-" }) {
  return (
    <div className="rounded-theme bg-surface-muted px-3 py-2.5">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className={`mt-0.5 break-words text-sm font-medium ${mono ? "font-mono" : ""} ${value ? "" : "text-muted"}`}>
        {value || emptyText}
      </dd>
    </div>
  );
}
