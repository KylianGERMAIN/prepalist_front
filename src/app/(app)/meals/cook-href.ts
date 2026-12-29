/** Sans portions, le lien part du catalogue : le retour y ramène. */
export function cookHref(mealId: string, servings?: number): string {
  return `/meals/${mealId}/cook?${servings ? `servings=${servings}` : "from=meals"}`;
}
