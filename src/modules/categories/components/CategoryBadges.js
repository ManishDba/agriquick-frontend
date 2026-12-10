"use client";

import { OwnerBadge, StatusBadge, Thumb } from "@/components/ui";

// Categories ke badges: shared components (@/components/ui/RecordBadges) par
export const TypeBadge = ({ category }) => <OwnerBadge record={category} />;
export { StatusBadge };
export const CategoryThumb = ({ category, size = 40 }) => <Thumb url={category.imageUrl} icon="folderTree" size={size} />;
