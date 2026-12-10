"use client";

import ProtectedRoute from "./ProtectedRoute";
import AccountSummary from "./AccountSummary";
import { rolesForDashboard } from "../config/roleRoutes";

// Role-wise dashboard ka khaka. Kaun dekh sakta hai, ye roleRoutes config se aata hai.
// titleKey/descriptionKey = i18n keys (Hindi/English).
// Baad mein products/orders/delivery modules apne widgets yahan children mein denge.
export default function RoleDashboard({ path, titleKey, descriptionKey, children }) {
  return (
    <ProtectedRoute roles={rolesForDashboard(path)}>
      <div className="space-y-8">
        <AccountSummary titleKey={titleKey} descriptionKey={descriptionKey} />
        {children}
      </div>
    </ProtectedRoute>
  );
}
