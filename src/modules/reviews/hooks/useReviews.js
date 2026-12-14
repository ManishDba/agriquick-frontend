"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isFeatureEnabled } from "@/config/features";
import * as service from "../services/reviews.service";

// Reviews ka server data. Kuch bhi badla -> saare reviews + rating (catalog cards bhi) taaze.
export const useProductReviews = (productId, params) =>
  useQuery({ queryKey: ["reviews", "product", productId, params], queryFn: () => service.productReviews(productId, params), placeholderData: keepPreviousData, enabled: productId != null });

/** Catalog cards: { [productId]: { average, count } } (reviews band ho to kuch nahi) */
export const useRatingSummaries = (productIds) =>
  useQuery({
    queryKey: ["reviews", "summary", productIds],
    queryFn: () => service.ratingSummaries(productIds),
    select: (d) => d.summaries,
    enabled: isFeatureEnabled("reviews") && productIds.length > 0,
    staleTime: 60_000,
  });

export const useEligible = (productId, { enabled = true } = {}) =>
  useQuery({ queryKey: ["reviews", "eligible", productId ?? "all"], queryFn: () => service.eligible(productId), select: (d) => d.purchases, enabled });
export const useMyReviews = (params) => useQuery({ queryKey: ["reviews", "mine", params], queryFn: () => service.mine(params), placeholderData: keepPreviousData });
export const useManageReviews = (params) => useQuery({ queryKey: ["reviews", "manage", params], queryFn: () => service.manageReviews(params), placeholderData: keepPreviousData });

const useChange = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reviews"] }) });
};
export const useCreateReview = () => useChange(service.createReview);
export const useUpdateReview = () => useChange(service.updateReview);
export const useDeleteReview = () => useChange(service.deleteReview);
export const useReply = () => useChange(service.reply);
export const useRemoveReply = () => useChange(service.removeReply);
export const useModerate = () => useChange(service.moderate);
