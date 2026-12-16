"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as service from "../services/delivery.service";

// Delivery ka server data (TanStack Query). Assign / delivery ka kadam -> orders + inventory (stock) bhi taaze.

export const usePartners = (params) => useQuery({ queryKey: ["delivery", "partners", params], queryFn: () => service.listPartners(params), placeholderData: keepPreviousData });
export const usePartner = (id) => useQuery({ queryKey: ["delivery", "partner", id], queryFn: () => service.getPartner(id), enabled: id != null, select: (d) => d.partner });
export const usePartnerOrders = (id, params) =>
  useQuery({ queryKey: ["delivery", "partnerOrders", id, params], queryFn: () => service.partnerOrders(id, params), enabled: id != null, placeholderData: keepPreviousData });
export const useAssignable = (orderId, { enabled = true } = {}) =>
  useQuery({ queryKey: ["delivery", "assignable", orderId], queryFn: () => service.assignablePartners(orderId), select: (d) => d.partners, enabled: enabled && orderId != null });
export const useAssignmentBoard = (params) =>
  useQuery({ queryKey: ["delivery", "board", params], queryFn: () => service.getBoard(params), select: (d) => d.board, refetchInterval: 30_000 });
export const useAssignments = (params, { enabled = true } = {}) =>
  useQuery({ queryKey: ["delivery", "assignments", params], queryFn: () => service.listAssignments(params), placeholderData: keepPreviousData, enabled });
export const useMyAssignments = () => useQuery({ queryKey: ["delivery", "myAssignments"], queryFn: service.myAssignments, select: (d) => d.assignments, refetchInterval: 30_000 });
export const useMyProfile = () => useQuery({ queryKey: ["delivery", "me"], queryFn: service.getMe, select: (d) => d.partner });
export const useMyOrders = (params, { enabled = true } = {}) =>
  useQuery({ queryKey: ["delivery", "myOrders", params], queryFn: () => service.myOrders(params), placeholderData: keepPreviousData, enabled });

const useDeliveryMutation = (mutationFn, { touchesOrders = false } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["delivery"] });
      if (touchesOrders) {
        queryClient.invalidateQueries({ queryKey: ["orders"] });
        queryClient.invalidateQueries({ queryKey: ["inventory"] });
        queryClient.invalidateQueries({ queryKey: ["invoices"] });
      }
    },
  });
};

/** { id?, data } -> id ho to badlo, warna naya partner */
export const useSavePartner = () => useDeliveryMutation(({ id, data }) => (id ? service.updatePartner(id, data) : service.createPartner(data)));
export const useSetPartnerStatus = () => useDeliveryMutation(({ id, status }) => service.setStatus(id, status));
export const useSetVerification = () => useDeliveryMutation(({ id, ...data }) => service.setVerification(id, data));
export const useSetAvailability = () => useDeliveryMutation(({ id, availability }) => service.setAvailability(id, availability));
export const useUploadPhoto = () => useDeliveryMutation(({ id, file }) => service.uploadPhoto(id, file));
export const useRemovePhoto = () => useDeliveryMutation((id) => service.removePhoto(id));
/** { orderId, partnerId?, note?, reason? } -> partnerId ho to assign / reassign, warna hatao */
export const useAssignOrder = () =>
  useDeliveryMutation(({ orderId, partnerId, note, reason }) => (partnerId ? service.assignOrder(orderId, partnerId, note) : service.unassignOrder(orderId, reason)), { touchesOrders: true });
export const useRespondAssignment = () =>
  useDeliveryMutation(({ id, accept, reason }) => (accept ? service.acceptAssignment(id) : service.rejectAssignment(id, reason)), { touchesOrders: true });
export const useSetMyAvailability = () => useDeliveryMutation((availability) => service.setMyAvailability(availability));

// ---------- tracking ----------
/** Order ki tracking; raste mein (live) har refreshSec par taaza, warna 60 sec */
export const useTracking = (orderId) =>
  useQuery({
    queryKey: ["delivery", "tracking", orderId],
    queryFn: () => service.getTracking(orderId),
    enabled: orderId != null,
    select: (d) => d.tracking,
    refetchInterval: (query) => {
      const tr = query.state.data?.tracking;
      if (!tr || ["DELIVERED", "CANCELLED"].includes(tr.order.status)) return false;
      return ["live", "stale", "waiting"].includes(tr.liveState) ? tr.refreshSec * 1000 : 60_000;
    },
  });
export const useDeliveryStep = () => useDeliveryMutation(({ assignmentId, ...data }) => service.updateDeliveryStatus(assignmentId, data), { touchesOrders: true });
export const useLocationSharing = () => useDeliveryMutation((enabled) => service.setLocationSharing(enabled));
export const useDropLocation = () => useDeliveryMutation(({ orderId, point }) => (point ? service.setDropLocation(orderId, point) : service.removeDropLocation(orderId)));

// ---------- delivery proof ----------
/** Proof (shop: poora, customer: confirmation). Proof na ho (404) to dobara koshish nahi. */
export const useProof = (orderId, { enabled = true } = {}) =>
  useQuery({ queryKey: ["delivery", "proof", orderId], queryFn: () => service.getProof(orderId), select: (d) => d.proof, enabled: enabled && orderId != null, retry: false });
export const useConfirmDelivery = () => useDeliveryMutation(({ assignmentId, ...data }) => service.confirmDelivery(assignmentId, data), { touchesOrders: true });
export const useRegenerateOtp = () => useDeliveryMutation((orderId) => service.regenerateOtp(orderId));
export const useResendOtp = () => useDeliveryMutation((assignmentId) => service.resendOtpToCustomer(assignmentId));
