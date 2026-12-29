import { Badge } from "@/components/ui/badge";
import type { MealSummary } from "@/lib/models";

/** Rien sur une recette du catalogue, sauf dans « Mes recettes », où l'auteur suit la sienne. */
export function MealStatusBadge({
  meal,
  mine = false,
}: {
  meal: Pick<MealSummary, "status" | "reviewNote">;
  mine?: boolean;
}) {
  if (meal.status === "PUBLISHED") return mine ? <Badge>Publiée</Badge> : null;
  if (meal.status === "PENDING") return <Badge variant="warning">En attente</Badge>;
  if (meal.reviewNote) return <Badge variant="destructive">Refusée</Badge>;
  return <Badge variant="secondary">Privée</Badge>;
}
