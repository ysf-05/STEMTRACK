import {
  roleCategories,
  type RoleCategory,
} from '@/lib/opportunities/role-category';

export function RoleCategoryLabel({ category }: { category?: RoleCategory }) {
  if (!category) return null;
  return (
    <span className="role-category-label" data-role-category={category}>
      {roleCategories[category]}
    </span>
  );
}
