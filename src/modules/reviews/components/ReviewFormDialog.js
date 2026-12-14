"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Dialog, ErrorBanner, Icon, TextAreaField, TextField, useNotify } from "@/components/ui";
import { useI18n } from "@/i18n";
import { formErrors } from "@/lib/format";
import { compressImage } from "@/lib/image";
import { useCreateReview, useUpdateReview } from "../hooks/useReviews";
import { StarInput } from "./Stars";
import { LIMITS } from "../config/reviewOptions";

const CODE_FIELDS = { REVIEW_IMAGE_LIMIT: "images", FILE_TOO_LARGE: "images", FILE_TOO_MANY: "images", FILE_TYPE_INVALID: "images" };

/**
 * Review likhna (purchase = { orderId, orderNumber, productId, productName, variantName }) ya badalna (review).
 * Tare zaroori; title / likha / 3 tak tasveer marzi se. Tasveer upload se pehle chhoti (camera ki badi photo bhi chale).
 * Dialog band = component hatta hai (key se), isliye har baar naya form.
 */
export default function ReviewFormDialog({ open, onClose, purchase, review }) {
  const { t } = useI18n();
  const notify = useNotify();
  const editing = Boolean(review);
  const create = useCreateReview();
  const update = useUpdateReview();
  const mutation = editing ? update : create;
  const [rating, setRating] = useState(review?.rating || 0);
  const [title, setTitle] = useState(review?.title || "");
  const [comment, setComment] = useState(review?.comment || "");
  const [removed, setRemoved] = useState([]); // purani tasveerein jo hatani hain
  const [files, setFiles] = useState([]); // nayi (chhoti ki hui)
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState(null);
  const inputRef = useRef(null);
  const { fields, rest } = formErrors(mutation.error, t, CODE_FIELDS);

  const kept = (review?.images || []).filter((i) => !removed.includes(i.id));
  const room = LIMITS.images - kept.length - files.length;
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const pick = async (e) => {
    const chosen = [...(e.target.files || [])].slice(0, Math.max(0, room));
    e.target.value = "";
    if (!chosen.length) return;
    setBusy(true);
    try {
      const small = await Promise.all(chosen.map((f) => compressImage(f).catch(() => f)));
      setFiles((list) => [...list, ...small].slice(0, LIMITS.images));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (!rating) {
      setLocalError(t("errors.RATING_REQUIRED"));
      return;
    }
    setLocalError(null);
    const body = { rating, title: title.trim(), comment: comment.trim(), images: files };
    const done = {
      onSuccess: () => {
        notify.success(t(editing ? "reviews.form.updated" : "reviews.form.created"));
        onClose();
      },
      onError: (err) => !err.errors && !CODE_FIELDS[err.code] && notify.error(err),
    };
    if (editing) update.mutate({ id: review.id, ...body, removeImageIds: removed }, done);
    else create.mutate({ orderId: purchase.orderId, productId: purchase.productId, ...body }, done);
  };

  const product = review?.product?.name || purchase?.productName;
  const pack = review?.variantName || purchase?.variantName;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t(editing ? "reviews.form.editTitle" : "reviews.form.title")}
      description={[product, pack].filter(Boolean).join(" · ")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="review-form" icon="badgeCheck" loading={mutation.isPending} disabled={busy}>
            {t(editing ? "reviews.form.save" : "reviews.form.submit")}
          </Button>
        </>
      }
    >
      <form id="review-form" onSubmit={submit} className="space-y-4" noValidate>
        {rest && <ErrorBanner error={rest} />}
        <StarInput label={t("reviews.form.rating")} value={rating} onChange={setRating} error={localError || fields.rating} />
        <TextField label={t("reviews.form.headline")} hint={t("reviews.form.optional")} value={title} maxLength={LIMITS.title} error={fields.title} onChange={(e) => setTitle(e.target.value)} />
        <TextAreaField
          label={t("reviews.form.comment")}
          hint={t("reviews.form.commentHint", { count: comment.length, max: LIMITS.comment })}
          rows={5}
          value={comment}
          maxLength={LIMITS.comment}
          error={fields.comment}
          placeholder={t("reviews.form.commentPlaceholder")}
          onChange={(e) => setComment(e.target.value)}
        />
        <div>
          <p className="mb-1.5 text-sm font-semibold">{t("reviews.form.photos")}</p>
          <p className="mb-2 text-xs text-muted">{t("reviews.form.photosHint", { max: LIMITS.images })}</p>
          <ul className="flex flex-wrap gap-2">
            {kept.map((img) => (
              <Thumb key={img.id} src={img.url} label={t("reviews.form.removePhoto")} onRemove={() => setRemoved((r) => [...r, img.id])} />
            ))}
            {previews.map((src, i) => (
              <Thumb key={src} src={src} label={t("reviews.form.removePhoto")} onRemove={() => setFiles((list) => list.filter((_, j) => j !== i))} />
            ))}
            {room > 0 && (
              <li>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={busy}
                  className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-theme border-2 border-dashed border-border text-xs font-semibold text-muted transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
                >
                  {busy ? <span aria-hidden className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Icon name="imagePlus" size={22} />}
                  {t("reviews.form.addPhoto")}
                </button>
              </li>
            )}
          </ul>
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={pick} />
          {fields.images && <p className="mt-1 text-xs font-semibold text-danger">{fields.images}</p>}
        </div>
      </form>
    </Dialog>
  );
}

function Thumb({ src, label, onRemove }) {
  return (
    <li className="relative">
      {/* eslint-disable-next-line @next/next/no-img-element -- chuni hui / upload ki hui tasveer */}
      <img src={src} alt="" className="h-20 w-20 rounded-theme border border-border object-cover" />
      <button type="button" onClick={onRemove} aria-label={label} title={label} className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-danger shadow-card">
        <Icon name="close" size={14} />
      </button>
    </li>
  );
}
