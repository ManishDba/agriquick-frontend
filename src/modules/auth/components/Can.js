"use client";

import { useAuth } from "../context/AuthProvider";

// Permission ke hisaab se UI dikhana (permission ka naam backend se aata hai):
//   <Can permission="product.create"><AddProductButton /></Can>
//   <Can anyOf={["order.view", "order.manage"]}>...</Can>
export default function Can({ permission, anyOf, fallback = null, children }) {
  const { can, canAny } = useAuth();
  const allowed = permission ? can(permission) : anyOf ? canAny(...anyOf) : false;
  return allowed ? children : fallback;
}
