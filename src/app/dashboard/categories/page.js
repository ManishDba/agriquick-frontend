import { ProtectedRoute } from "@/modules/auth";
import { CategoriesManager } from "@/modules/categories";

export const metadata = { title: "Categories | AgriQuick" };

// Platform admin: global + sab shops. Shop admin: global padhe, apni badle (backend bhi yahi jaanchta hai)
export default function CategoriesPage() {
  return (
    <ProtectedRoute permission="category.manage">
      <CategoriesManager />
    </ProtectedRoute>
  );
}