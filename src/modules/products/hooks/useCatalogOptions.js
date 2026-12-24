"use client";

import { useMemo } from "react";
import { parentOptions, useCategoryTree } from "@/modules/categories";
import { useBrands } from "@/modules/brands";
import { useSuppliers } from "@/modules/suppliers";
import { isFeatureEnabled } from "@/config/features";

/**
 * Product form / filter ke options: category (ped, aage khiski hui), brand, supplier.
 *   targetShopId: product kis shop ka (null = global catalog)
 * Niyam backend jaise: global product -> sirf global category/brand, supplier nahi;
 * shop product -> global + usi shop ke, aur usi shop ke supplier.
 */
export default function useCatalogOptions({ targetShopId, isPlatform }) {
  const tree = useCategoryTree(isPlatform ? targetShopId : null);
  const brandsOn = isFeatureEnabled("brands");
  const brands = useBrands(
    {
      status: "active",
      limit: 100,
      scope: targetShopId ? "all" : "global",
      shopId: isPlatform && targetShopId ? targetShopId : "",
    },
    { enabled: brandsOn }
  );
  const suppliers = useSuppliers(
    { status: "active", limit: 100, shopId: isPlatform && targetShopId ? targetShopId : "" },
    { enabled: Boolean(targetShopId) && isFeatureEnabled("suppliers") }
  );

  const categories = useMemo(
    () => parentOptions(tree.data?.tree || [], { targetShopId, maxDepth: Infinity }),
    [tree.data, targetShopId]
  );

  return {
    categories,
    brands: (brands.data?.brands || []).map((b) => ({ value: String(b.id), label: b.name })),
    suppliers: targetShopId ? (suppliers.data?.suppliers || []).map((s) => ({ value: String(s.id), label: s.name })) : [],
    loading: tree.isPending || (brandsOn && brands.isPending),
  };
}
