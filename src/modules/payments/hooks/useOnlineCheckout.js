"use client";

import { useCallback, useState } from "react";
import * as paymentsService from "../services/payments.service";
import { useRefreshPayments } from "./usePaymentQueries";

// Online pay: backend se gateway order -> gateway ka checkout -> backend par verify.
//   razorpay: unki checkout.js (card / UPI unke page par; hamare server tak kabhi nahi aata)
//   mock (sirf dev): hamara test dialog (mock state)
// Kiska paisa: default order. Doosra module apna "via" de sakta hai (jaise khata): { start(target), verify, fail, mockComplete }
// Webhook bhi aata hai: browser band ho jaye to bhi payment pakka hota hai.

const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";
let razorpayScript;
const loadRazorpay = () => {
  if (typeof window !== "undefined" && window.Razorpay) return Promise.resolve();
  razorpayScript ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = RAZORPAY_SRC;
    s.async = true;
    s.onload = resolve;
    s.onerror = () => {
      razorpayScript = null;
      reject(Object.assign(new Error("Could not load payment page"), { code: "GATEWAY_LOAD_FAILED" }));
    };
    document.body.appendChild(s);
  });
  return razorpayScript;
};

const ORDER = { start: paymentsService.startOnline, verify: paymentsService.verifyOnline, fail: paymentsService.failOnline, mockComplete: paymentsService.mockComplete };

export function useOnlineCheckout({ shopName, onSuccess, onFailure }) {
  const refresh = useRefreshPayments();
  const [busy, setBusy] = useState(false);
  const [mock, setMock] = useState(null); // { paymentId, amount, via } -> MockGatewayDialog

  const fail = useCallback(
    async (via, paymentId, reason, error) => {
      await via.fail({ id: paymentId, reason }).catch(() => {});
      refresh();
      onFailure?.(error);
    },
    [refresh, onFailure],
  );

  const start = useCallback(
    async (target, { via = ORDER, shopName: name = shopName } = {}) => {
      setBusy(true);
      try {
        const { checkout } = await via.start(target);
        if (checkout.gateway === "mock") {
          setMock({ paymentId: checkout.paymentId, amount: checkout.amount / 100, via });
          return;
        }
        await loadRazorpay();
        const rzp = new window.Razorpay({
          key: checkout.keyId,
          order_id: checkout.gatewayOrderId,
          amount: checkout.amount,
          currency: checkout.currency,
          name: name || "AgriQuick",
          description: checkout.description,
          prefill: checkout.prefill,
          handler: async (r) => {
            try {
              await via.verify({
                paymentId: checkout.paymentId,
                gatewayOrderId: r.razorpay_order_id,
                gatewayPaymentId: r.razorpay_payment_id,
                signature: r.razorpay_signature,
              });
              refresh();
              onSuccess?.();
            } catch (err) {
              refresh();
              onFailure?.(err);
            }
          },
          modal: { ondismiss: () => fail(via, checkout.paymentId, "Checkout closed") },
        });
        rzp.on("payment.failed", (r) => fail(via, checkout.paymentId, r?.error?.description || "Payment failed"));
        rzp.open();
      } catch (err) {
        refresh();
        onFailure?.(err);
      } finally {
        setBusy(false);
      }
    },
    [shopName, refresh, onSuccess, onFailure, fail],
  );

  /** Mock dialog ka jawab (sirf dev) */
  const finishMock = useCallback(
    async (outcome) => {
      if (!mock) return;
      setBusy(true);
      try {
        const { payment } = await mock.via.mockComplete({ paymentId: mock.paymentId, outcome });
        refresh();
        if (payment.status === "SUCCESS") onSuccess?.();
        else onFailure?.(null);
      } catch (err) {
        onFailure?.(err);
      } finally {
        setMock(null);
        setBusy(false);
      }
    },
    [mock, refresh, onSuccess, onFailure],
  );

  const closeMock = useCallback(() => {
    if (mock) fail(mock.via, mock.paymentId, "Checkout closed");
    setMock(null);
  }, [mock, fail]);

  return { start, busy, mock, finishMock, closeMock };
}
