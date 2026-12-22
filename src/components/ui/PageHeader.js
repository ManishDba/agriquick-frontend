"use client";

import { createPortal } from "react-dom";
import { usePageSlots } from "@/components/dashboard/PageSlots";

// Har dashboard page ka heading, chhota parichay aur actions (buttons).
// Dashboard mein: header ki baayen taraf (heading) + profile se pehle (buttons) -> page mein poori jagah content ki.
// Dashboard ke bahar: pehle jaisa page ke upar.
export default function PageHeader({ eyebrow, title, description, actions }) {
  const slots = usePageSlots();

  if (slots) {
    // Shell ke andar: header ki jagah bante hi wahan (pehle render par kuch nahi, taaki heading "kude" nahi)
    if (!slots.titleEl) return null;
    return (
      <>
        {createPortal(
          <div className="min-w-0">
            <h1 className="truncate font-heading text-[22px] font-bold leading-tight tracking-tight sm:text-xl">{title}</h1>
            {description && (
              <p className="truncate text-xs text-muted sm:text-sm" title={typeof description === "string" ? description : undefined}>
                {description}
              </p>
            )}
          </div>,
          slots.titleEl
        )}
        {actions && slots.actionsEl && createPortal(actions, slots.actionsEl)}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="text-sm font-semibold text-secondary">{eyebrow}</p>}
        <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted sm:text-base">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
