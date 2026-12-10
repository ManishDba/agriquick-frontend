import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { SupplierDetailsPage } from "@/modules/suppliers";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Supplier details | AgriQuick" };

// ?id= URL se aata hai (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function SupplierDetailsRoute() {
  return (
    <ProtectedRoute permission="supplier.manage">
      <Suspense fallback={<SkeletonRows rows={5} />}>
        <SupplierDetailsPage />
      </Suspense>
    </ProtectedRoute>
  );
}