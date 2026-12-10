"use client";

import { useEffect, useMemo } from "react";
import Button from "./Button";
import ImagePicker from "./ImagePicker";
import { Thumb } from "./RecordBadges";

/**
 * Form ka image hissa (category, brand, aage product).
 *   naya record: file chuno -> preview -> save ke BAAD upload (pendingFile / onPendingChange)
 *   edit:        chunte hi upload (onUpload) / onRemove
 * labels = { title, hint, choose, change, remove, pending }
 */
export default function ImageField({
  labels,
  imageUrl,
  icon = "imagePlus",
  isEdit,
  pendingFile,
  onPendingChange,
  onUpload,
  onRemove,
  uploading = false,
  removing = false,
  disabled = false,
}) {
  // Chuni file ka preview (browser memory; badalne/band hone par chhodo)
  const previewUrl = useMemo(() => (pendingFile ? URL.createObjectURL(pendingFile) : null), [pendingFile]);
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  const shown = previewUrl || imageUrl;
  const busy = disabled || uploading || removing;

  return (
    <div className="flex flex-col items-start gap-2">
      <span className="text-xs font-semibold tracking-wide">{labels.title}</span>
      <Thumb url={shown} icon={icon} size={112} fit="contain" />
      <div className="flex flex-wrap gap-1">
        <ImagePicker
          disabled={busy}
          loading={isEdit && uploading}
          onSelect={(file) => (isEdit ? onUpload(file) : onPendingChange(file))}
        >
          {shown ? labels.change : labels.choose}
        </ImagePicker>
        {isEdit && imageUrl && (
          <Button size="sm" variant="ghost" icon="trash" loading={removing} disabled={busy} onClick={onRemove}>
            {labels.remove}
          </Button>
        )}
        {!isEdit && pendingFile && (
          <Button size="sm" variant="ghost" icon="trash" onClick={() => onPendingChange(null)}>
            {labels.remove}
          </Button>
        )}
      </div>
      <span className="max-w-40 text-xs text-muted">{!isEdit && pendingFile ? labels.pending : labels.hint}</span>
    </div>
  );
}
