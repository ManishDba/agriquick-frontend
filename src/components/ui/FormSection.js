/** Lambe form ka hissa (Contact, Address, Tax...): heading + 2 column grid (mobile par 1) */
export default function FormSection({ title, children }) {
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-secondary">{title}</legend>
      {children}
    </fieldset>
  );
}
