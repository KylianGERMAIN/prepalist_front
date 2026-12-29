import type { components } from "./api-types";

// Module purement typé, sans runtime : importable côté Server comme côté Client.

/** Porte les `ingredients`, contrairement à `MealSummary`. */
export type Meal = components["schemas"]["MealDto"];
/** Items de la liste GET /meals, sans les `ingredients`. */
export type MealSummary = components["schemas"]["MealSummaryDto"];
/** Recette proposée, avec les noms proches déjà au catalogue. */
export type PendingMeal = components["schemas"]["PendingMealDto"];
export type MealIngredient = components["schemas"]["MealIngredient"];
export type Ingredient = components["schemas"]["Ingredient"];
export type CreateMealInput = components["schemas"]["CreateMealDto"];
export type UpdateMealInput = components["schemas"]["UpdateMealDto"];
export type MealIngredientInput = components["schemas"]["MealIngredientDto"];
/** Note : propre au compte connecté, pas à la recette. */
export type UpdateMealStateInput = components["schemas"]["UpdateMealStateDto"];
export type TagCount = components["schemas"]["TagCountDto"];

export type Me = components["schemas"]["MeDto"];

/** Un seul par utilisateur. */
export type Plan = components["schemas"]["PlanDto"];
/** `meal` est un résumé : les créneaux ne portent pas les `ingredients`. */
export type PlanSlot = components["schemas"]["PlanSlotDto"];

export type ShoppingList = components["schemas"]["ShoppingListDto"];
export type ShoppingListItem = components["schemas"]["ShoppingListItemDto"];
/** DERIVED = issu d'un plat, MANUAL = ajouté à la main. */
export type ShoppingItemSource = ShoppingListItem["source"];
export type AddShoppingItemInput = components["schemas"]["CreateShoppingListItemDto"];
export type UpdateShoppingItemInput = components["schemas"]["UpdateShoppingListItemDto"];
