"use client";

import Link from "next/link";
import { DetailCard } from "@/components/ui";
import { useAuth } from "@/modules/auth";
import { useI18n } from "@/i18n";
import { useProductReviews } from "../hooks/useReviews";
import { reviewsHref } from "../config/navigation";
import RatingSummary from "./RatingSummary";

/** Admin ka product details: rating ka saar + is product ke reviews (shop admin / super admin) */
export default function ProductRatingCard({ productId }) {
  const { t } = useI18n();
  const { canAny } = useAuth();
  const reviews = useProductReviews(productId, { limit: 1 });
  const summary = reviews.data?.summary;
  return (
    <DetailCard
      title={t("reviews.title")}
      icon="star"
      action={
        canAny("review.reply", "review.moderate") && summary?.count > 0 ? (
          <Link href={reviewsHref.manageProduct(productId)} className="text-sm font-semibold text-primary hover:underline">
            {t("reviews.manage.viewAll")}
          </Link>
        ) : null
      }
    >
      {reviews.isPending ? <p className="h-24 animate-pulse rounded-theme bg-surface-muted" /> : <RatingSummary summary={summary} />}
    </DetailCard>
  );
}
