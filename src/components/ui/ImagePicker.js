"use client";

import { useRef } from "react";
import Button from "./Button";
import { useNotify } from "./Toast";

const TYPES = ["image/png", "image/jpeg", "image/webp"];

/**
 * Image chunne ka button. Galat type/bada size browser mein hi pakda jaata hai
 * (backend phir bhi jaanchta hai: middlewares/upload.js).
 *   <ImagePicker onSelect={(file) => upload.mutate(file)} loading={upload.isPending}>Upload</ImagePicker>
 */
export default function ImagePicker({ onSelect, maxMb = 2, children, ...buttonProps }) {
  const inputRef = useRef(null);
  const notify = useNotify();

  const onChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // wahi file dobara chunne par bhi chale
    if (!file) return;
    if (!TYPES.includes(file.type)) return notify.error({ code: "FILE_TYPE_INVALID" });
    if (file.size > maxMb * 1024 * 1024) return notify.error({ code: "FILE_TOO_LARGE", params: { mb: maxMb } });
    onSelect(file);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={TYPES.join(",")}
        onChange={onChange}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
      />
      <Button size="sm" variant="secondary" icon="upload" {...buttonProps} onClick={() => inputRef.current?.click()}>
        {children}
      </Button>
    </>
  );
}
