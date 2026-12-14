import { Suspense } from "react";
import { ProtectedRoute } from "@/modules/auth";
import { InvoiceDetailsPage } from "@/modules/invoices";
import { SkeletonRows } from "@/components/ui";

export const metadata = { title: "Invoice | AgriQuick" };

// ?id= URL se aata hai (useSearchParams) -> Suspense zaroori (Next.js cacheComponents)
export default function Page() {
  return (
    <ProtectedRoute permission="invoice.view">
      <Suspense fallback={<SkeletonRows rows={6} />}>
        <InvoiceDetailsPage />
      </Suspense>
    </ProtectedRoute>
  );
}
