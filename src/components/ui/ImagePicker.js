"use client";

import { useRef } from "react";
import Button from "./Button";
import { useNotify } from "./Toast";

const TYPES = ["image/png", "image/jpeg", "image/webp"];

/**
 * Image chunne ka button. Galat type/bada size browser mein hi pakda jaata hai
 * (backend phir bhi jaanchta hai: middlewares/upload.js).
 *   <ImagePicker onSelect={(file) => upload.mutate(file)} loading={upload.isPending}>Upload</ImagePicker>
 *   multiple: onSelect(files[]) - sirf sahi files (galat wali par ek message)
 */
export default function ImagePicker({ onSelect, maxMb = 2, multiple = false, children, ...buttonProps }) {
  const inputRef = useRef(null);
  const notify = useNotify();

  const onChange = (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = ""; // wahi file dobara chunne par bhi chale
    if (!files.length) return;
    const wrongType = files.filter((f) => !TYPES.includes(f.type));
    const tooBig = files.filter((f) => TYPES.includes(f.type) && f.size > maxMb * 1024 * 1024);
    if (wrongType.length) notify.error({ code: "FILE_TYPE_INVALID" });
    if (tooBig.length) notify.error({ code: "FILE_TOO_LARGE", params: { mb: maxMb } });
    const ok = files.filter((f) => !wrongType.includes(f) && !tooBig.includes(f));
    if (!ok.length) return;
    onSelect(multiple ? ok : ok[0]);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={TYPES.join(",")}
        multiple={multiple}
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
