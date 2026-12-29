"use client";

import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { MealSummary, UpdateMealStateInput } from "@/lib/models";
import { deleteMeal, setMealState } from "./actions";
import { MealDialog } from "./meal-dialog";
import { MealDetailsDialog } from "./meal-details-dialog";
import { MealStatusBadge } from "@/components/meal-status-badge";
import { IncompleteBadge } from "@/components/incomplete-badge";
import { NativeSelect } from "@/components/ui/native-select";

const RATINGS = [1, 2, 3, 4, 5];

type StatePatch = { mealId: string; patch: UpdateMealStateInput };

function stateReducer(meals: MealSummary[], { mealId, patch }: StatePatch): MealSummary[] {
  return meals.map((meal) => (meal.id === mealId ? { ...meal, ...patch } : meal));
}

export function MealsList({
  meals,
  isAdmin,
  mine = false,
}: {
  meals: MealSummary[];
  isAdmin: boolean;
  mine?: boolean;
}) {
  const [optimisticMeals, patchOptimistic] = useOptimistic(meals, stateReducer);
  const [, startTransition] = useTransition();

  function updateState(mealId: string, patch: UpdateMealStateInput) {
    startTransition(async () => {
      patchOptimistic({ mealId, patch });
      const res = await setMealState(mealId, patch);
      if (!res.ok) toast.error(res.error);
    });
  }

  if (optimisticMeals.length === 0) {
    return (
      <p className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
        {mine
          ? "Aucune recette à toi ici. Crée un repas, ou ouvre une fiche et adapte-la."
          : "Aucun repas ici. Change la recherche, ou crée un repas."}
      </p>
    );
  }

  return (
    <ul className="grid items-start gap-2 md:grid-cols-2 md:gap-3 lg:grid-cols-3">
      {optimisticMeals.map((meal) => (
        <MealCard
          key={meal.id}
          meal={meal}
          isAdmin={isAdmin}
          mine={mine}
          onRate={(rating) => updateState(meal.id, { rating })}
        />
      ))}
    </ul>
  );
}

function MealCard({
  meal,
  isAdmin,
  mine,
  onRate,
}: {
  meal: MealSummary;
  isAdmin: boolean;
  mine: boolean;
  onRate: (rating: number | null) => void;
}) {
  const [showMore, setShowMore] = useState(false);
  // L'API ne sert à un compte que le catalogue, sans propriétaire, et ses recettes.
  const isOwn = meal.userId !== null;
  const canEdit = isOwn ? meal.status !== "PENDING" : isAdmin;
  const details = [meal.rating ? `${meal.rating}/5` : null, ...meal.tags].filter(Boolean).join(" · ");

  return (
    <li className="rounded-xl border bg-card transition-colors hover:border-muted-foreground">
      <div className="flex items-center">
        <MealDetailsDialog
          mealId={meal.id}
          trigger={
            <button
              type="button"
              className="flex min-h-16 min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-xl py-2.5 pl-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="leading-tight font-medium wrap-break-word">{meal.name}</span>
              {details ? <span className="text-sm text-muted-foreground">{details}</span> : null}
              <span className="mt-1 flex flex-wrap gap-1.5 empty:hidden">
                <MealStatusBadge meal={meal} mine={mine} />
                {meal.ingredientCount === 0 ? <IncompleteBadge /> : null}
              </span>
              {meal.reviewNote ? (
                <span className="mt-1 line-clamp-2 text-sm wrap-break-word text-muted-foreground">{meal.reviewNote}</span>
              ) : null}
            </button>
          }
        />
        <Button
          variant="ghost"
          size="icon-xl"
          className="mx-1 text-muted-foreground"
          aria-label={`Options pour ${meal.name}`}
          aria-expanded={showMore}
          onClick={() => setShowMore((v) => !v)}
        >
          •••
        </Button>
      </div>
      {showMore ? (
        <div className="flex flex-wrap items-center gap-2 border-t px-4 py-3">
          <NativeSelect
            aria-label={`Note de ${meal.name}`}
            className="w-28"
            selectClassName="h-11 pointer-coarse:h-11"
            value={meal.rating ?? ""}
            onChange={(e) => onRate(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Non noté</option>
            {RATINGS.map((value) => (
              <option key={value} value={value}>
                {value}/5
              </option>
            ))}
          </NativeSelect>
          {canEdit ? (
            <>
              <MealDialog mode="edit" mealId={meal.id} trigger={<Button size="xl" variant="outline">Modifier</Button>} />
              <ConfirmDialog
                title="Supprimer ce repas ?"
                description={`« ${meal.name} » sera définitivement supprimé.`}
                confirmLabel="Supprimer"
                onConfirm={async () => {
                  const res = await deleteMeal(meal.id);
                  if (res.ok) toast.success("Repas supprimé");
                  else toast.error(res.error);
                }}
                trigger={<Button size="xl" variant="destructive">Supprimer</Button>}
              />
            </>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
