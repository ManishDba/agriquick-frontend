"use client";

import Link from "next/link";
import Icon from "@/components/ui/Icon";

// Mobile / tablet ka neeche wala tab bar (ui/pwa_mobile_* jaisa). Badi screen (lg) par nahi - wahan sidebar / header.
// tabs: [{ key, label, icon, href | onClick, active, badge }]. iPhone ke neeche ki patti (safe-area) ke upar.
export default function BottomTabBar({ tabs, label }) {
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(0_0_0/0.06)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-2xl px-1" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((tab) => {
          const body = (
            <>
              <span className="relative inline-flex">
                <span className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${tab.active ? "bg-surface-tint" : ""}`}>
                  <Icon name={tab.icon} size={22} strokeWidth={tab.active ? 2.4 : 2} />
                </span>
                {tab.badge > 0 && (
                  <span className="absolute right-1.5 -top-1 h-[18px] min-w-[18px] rounded-full bg-danger px-1 text-center text-[11px] font-bold leading-[18px] tabular-nums text-surface">
                    {tab.badge > 9 ? "9+" : tab.badge}
                  </span>
                )}
              </span>
              <span className="max-w-full truncate text-xs font-semibold leading-tight">{tab.label}</span>
            </>
          );
          const cls = `flex min-h-14 w-full touch-manipulation flex-col items-center justify-center gap-0.5 px-1 py-1.5 transition-[color,transform] active:scale-95 ${tab.active ? "text-primary" : "text-muted hover:text-text"}`;
          return (
            <li key={tab.key}>
              {tab.href ? (
                <Link href={tab.href} aria-current={tab.active ? "page" : undefined} className={cls}>
                  {body}
                </Link>
              ) : (
                <button type="button" onClick={tab.onClick} aria-expanded={tab.expanded} className={cls}>
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
