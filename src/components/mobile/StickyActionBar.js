"use client";

// Phone / tablet (lg se neeche): mukhya kaam ka button neeche chipka (tab bar ke theek upar) - app jaisa.
// Badi screen par kuch nahi (wahan page ka apna button). Neeche khaali jagah bhi deta hai taaki content na chhupe.
//   <StickyActionBar><Price/> <Button size="bar" className="flex-1">Checkout</Button></StickyActionBar>
export default function StickyActionBar({ children, aboveTabs = true }) {
  return (
    <>
      <div aria-hidden className="h-16 lg:hidden" />
      <div
        className={`fixed inset-x-0 z-20 border-t border-border bg-surface/95 px-4 py-2.5 shadow-[0_-4px_16px_rgb(0_0_0/0.06)] backdrop-blur lg:hidden ${
          aboveTabs ? "bottom-[calc(3.6rem+env(safe-area-inset-bottom))]" : "bottom-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
        }`}
      >
        <div className="mx-auto flex max-w-2xl items-center gap-3">{children}</div>
      </div>
    </>
  );
}
