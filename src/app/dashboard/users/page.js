import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { UsersManager } from "@/modules/access";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Users | AgriQuick" };

// Page sirf "user.view" wale ko (backend bhi har API par yahi jaanchta hai). ?role= -> Suspense (cacheComponents)
export default function UsersPage() {
  return (
    <ProtectedRoute permission="user.view">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <UsersManager />
      </Suspense>
    </ProtectedRoute>
  );
}
