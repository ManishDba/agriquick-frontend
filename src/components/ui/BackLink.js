"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePageSlots } from "@/components/dashboard/PageSlots";
import Icon from "./Icon";

/**
 * Page ka "wapas" link - ek hi jagah dikhe:
 *   staff dhancha (header mein back button hai): page par kuch nahi, header ka back isi href / label par jaata hai
 *   customer / guest (StoreShell, header mein back nahi): page mein hi link
 */
export default function BackLink({ href, children, className = "" }) {
  const slots = usePageSlots();
  const setBack = slots?.setBack;
  const label = typeof children === "string" ? children : null;

  useEffect(() => {
    if (!setBack) return undefined;
    setBack({ href, label });
    return () => setBack(null);
  }, [setBack, href, label]);

  if (setBack) return null;
  return (
    <Link href={href} className={`inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline ${className}`}>
      <Icon name="arrowLeft" size={16} />
      {children}
    </Link>
  );
}
