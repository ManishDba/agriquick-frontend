import { DashboardRedirect } from "@/modules/auth";

// /dashboard -> user ke role wala dashboard (login check DashboardRedirect mein)
export default function DashboardIndex() {
  return <DashboardRedirect />;
}
