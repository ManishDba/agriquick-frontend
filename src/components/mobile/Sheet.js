"use client";

// Phone par dropdown ki jagah "bottom sheet" (app jaisa): neeche se upar aata panel + peeche andhera.
// Badi screen (sm+) par wahi panel purane dropdown jaisa (desktop jaisa tha waisa hi).
//   <SheetBackdrop onClose={...} />   <div className={sheetClass("sm:absolute sm:right-0 ...")}>  <SheetHandle /> ...

/** Panel ki class: phone = neeche chipka sheet (gol upar ke kone, safe-area), sm+ = jo `desktop` mein diya */
export const sheetClass = (desktop = "") =>
  `aq-sheet fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-hidden rounded-t-[20px] border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] text-text shadow-raised motion-safe:animate-[aq-sheet-up_220ms_cubic-bezier(.2,.8,.2,1)] sm:inset-x-auto sm:bottom-auto sm:z-40 sm:max-h-none sm:rounded-card sm:border sm:pb-0 sm:motion-safe:animate-none ${desktop}`;

/** Peeche ka andhera (sirf phone): chhoone par band */
export function SheetBackdrop({ onClose, label }) {
  return <button type="button" aria-label={label} onClick={onClose} className="fixed inset-0 z-50 bg-black/40 motion-safe:animate-[aq-fade-in_150ms_ease-out] sm:hidden" />;
}

/** Sheet ke upar ki chhoti patti (pakadne ka nishaan) - sirf phone */
export function SheetHandle() {
  return <span aria-hidden className="mx-auto mt-2 mb-1 block h-1.5 w-10 rounded-full bg-border sm:hidden" />;
}
