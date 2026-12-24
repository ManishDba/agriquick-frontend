"use client";

import { useEffect, useEffectEvent } from "react";
import { createKeyBuffer } from "../scanner/keyBuffer";

const isTextBox = (el) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;

/** React ke controlled input ki value wapas rakho (onChange bhi chale) */
const restore = (el, value) => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

/**
 * USB / Bluetooth barcode scanner: page par kahin bhi focus ho, scan pakda jaata hai.
 * Kisi khaane (ginti, chhoot, khoj) mein focus ho to wahan barcode ke ank nahi rehte, aur Enter form submit nahi karta.
 */
export function useUsbScanner(onCode) {
  const emit = useEffectEvent((code) => onCode(code));
  useEffect(() => {
    const buffer = createKeyBuffer();
    let field = null; // { el, value } scan shuru hone se pehle
    const onKeyDown = (e) => {
      if (e.isComposing) return;
      const { started, code } = buffer.push(e, e.timeStamp);
      if (started) field = isTextBox(e.target) ? { el: e.target, value: e.target.value } : null;
      if (!code) return;
      e.preventDefault();
      e.stopPropagation();
      if (field && field.el === e.target) restore(field.el, field.value);
      field = null;
      emit(code);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);
}
