"use server";

import { revalidatePath } from "next/cache";
import { serverApi } from "@/lib/api";
import { type ActionResult, errorText } from "@/lib/action-result";
import type {
  CreateMealInput,
  TagCount,
  Ingredient,
  Meal,
  UpdateMealInput,
  UpdateMealStateInput,
} from "@/lib/models";
import type { Unit } from "@/lib/units";

export async function getMeal(id: string): Promise<Meal | null> {
  const api = await serverApi();
  const { data } = await api.GET("/meals/{id}", { params: { path: { id } } });
  return data ?? null;
}

export async function createMeal(input: CreateMealInput): Promise<ActionResult> {
  const api = await serverApi();
  const { error } = await api.POST("/meals", { body: input });
  if (error) return { ok: false, error: errorText(error) };
  revalidatePath("/meals");
  return { ok: true };
}

/** Copie privée d'une recette du catalogue. */
export async function copyMeal(id: string): Promise<ActionResult> {
  const api = await serverApi();
  const { error } = await api.POST("/meals/{id}/copy", { params: { path: { id } } });
  if (error) return { ok: false, error: errorText(error) };
  revalidatePath("/meals");
  return { ok: true };
}

export async function updateMeal(id: string, input: UpdateMealInput): Promise<ActionResult> {
  const api = await serverApi();
  const { error } = await api.PATCH("/meals/{id}", { params: { path: { id } }, body: input });
  if (error) return { ok: false, error: errorText(error) };
  revalidatePath("/meals");
  revalidatePath("/review");
  return { ok: true };
}

export async function deleteMeal(id: string): Promise<ActionResult> {
  const api = await serverApi();
  const { error } = await api.DELETE("/meals/{id}", { params: { path: { id } } });
  if (error) return { ok: false, error: errorText(error) };
  revalidatePath("/meals");
  return { ok: true };
}

type MealResult = { ok: true; meal: Meal } | { ok: false; error: string };

// Le compteur « À valider » de l'admin vit dans le layout.
function moderated(data: Meal | undefined, error: unknown): MealResult {
  if (error || !data) return { ok: false, error: errorText(error) };
  revalidatePath("/", "layout");
  return { ok: true, meal: data };
}

/** Propose sa recette au catalogue. */
export async function submitMeal(id: string): Promise<MealResult> {
  const api = await serverApi();
  const { data, error } = await api.POST("/meals/{id}/submit", { params: { path: { id } } });
  return moderated(data, error);
}

export async function withdrawMeal(id: string): Promise<MealResult> {
  const api = await serverApi();
  const { data, error } = await api.POST("/meals/{id}/withdraw", { params: { path: { id } } });
  return moderated(data, error);
}

export async function setMealState(
  id: string,
  input: UpdateMealStateInput,
): Promise<ActionResult> {
  const api = await serverApi();
  const { error } = await api.PATCH("/meals/{id}/state", {
    params: { path: { id } },
    body: input,
  });
  if (error) return { ok: false, error: errorText(error) };
  revalidatePath("/meals");
  return { ok: true };
}

export async function listTags(): Promise<TagCount[]> {
  const api = await serverApi();
  const { data } = await api.GET("/meals/tags", {});
  return data ?? [];
}

export async function searchIngredients(search: string): Promise<Ingredient[]> {
  const api = await serverApi();
  const { data } = await api.GET("/ingredients", {
    params: { query: search ? { search } : {} },
  });
  return data ?? [];
}

export async function createIngredient(
  name: string,
  defaultUnit?: Unit,
): Promise<{ ok: true; ingredient: Ingredient } | { ok: false; error: string }> {
  const api = await serverApi();
  const { data, error } = await api.POST("/ingredients", { body: { name, defaultUnit } });
  if (error || !data) return { ok: false, error: errorText(error) };
  return { ok: true, ingredient: data };
}
