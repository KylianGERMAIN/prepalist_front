export function cookHref(mealId: string, servings = 1): string {
  return `/meals/${mealId}/cook?servings=${servings}`;
}
