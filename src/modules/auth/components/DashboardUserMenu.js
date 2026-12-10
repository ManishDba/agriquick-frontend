"use client";

import { useAuth } from "../context/AuthProvider";
import UserMenu from "./UserMenu";

// Header mein user menu sirf login hone par (layout ko auth check nahi karna padta)
export default function DashboardUserMenu() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <UserMenu /> : <span aria-hidden className="h-9" />;
}
