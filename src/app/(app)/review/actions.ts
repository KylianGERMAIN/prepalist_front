"use server";

import { revalidatePath } from "next/cache";
import { serverApi } from "@/lib/api";
import { type ActionResult, errorText } from "@/lib/action-result";
import type { Aisle } from "@/lib/aisles";

// Le compteur du menu vit dans le layout : il se relit avec la page.
function settle(error: unknown): ActionResult {
  if (error) return { ok: false, error: errorText(error) };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** `submittedAt` lu à l'écran : l'API refuse si l'auteur a changé la recette depuis. */
export async function approveMeal(id: string, submittedAt: string): Promise<ActionResult> {
  const api = await serverApi();
  const { error } = await api.POST("/meals/{id}/approve", {
    params: { path: { id } },
    body: { submittedAt },
  });
  return settle(error);
}

export async function rejectMeal(id: string, submittedAt: string, note: string): Promise<ActionResult> {
  const api = await serverApi();
  const { error } = await api.POST("/meals/{id}/reject", {
    params: { path: { id } },
    body: { submittedAt, note },
  });
  return settle(error);
}

export async function approveIngredient(id: string, name: string, aisle: Aisle): Promise<ActionResult> {
  const api = await serverApi();
  const { error } = await api.POST("/ingredients/{id}/approve", {
    params: { path: { id } },
    body: { name, aisle },
  });
  return settle(error);
}

export async function replaceIngredient(id: string, ingredientId: string): Promise<ActionResult> {
  const api = await serverApi();
  const { error } = await api.POST("/ingredients/{id}/replace", {
    params: { path: { id } },
    body: { ingredientId },
  });
  return settle(error);
}
