"use client";

import Link from "next/link";
import { useRef, useState, useTransition, type ReactElement } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { MealStatusBadge } from "@/components/meal-status-badge";
import { formatUnit } from "@/lib/units";
import type { Meal } from "@/lib/models";
import { formatQuantity } from "@/lib/quantity";
import { copyMeal, getMeal, submitMeal, withdrawMeal } from "./actions";
import { cookHref } from "./cook-href";

export function MealDetailsDialog({
  mealId,
  servings,
  trigger,
}: {
  mealId: string;
  /** Portions reprises en mode cuisine ; la fiche reste pour une portion. */
  servings?: number;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [meal, setMeal] = useState<Meal | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();
  const requested = useRef<string | null>(null);

  // Chargée à l'ouverture : la liste ne porte qu'un résumé, sans ingrédients.
  async function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return;
    const id = mealId;
    requested.current = id;
    setFailed(false);
    setCopied(false);
    const full = await getMeal(id).catch(() => null);
    // Réponse d'une ouverture précédente, arrivée après celle-ci.
    if (requested.current !== id) return;
    setMeal(full);
    setFailed(!full);
  }

  function copy() {
    startTransition(async () => {
      const res = await copyMeal(mealId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setCopied(true);
      toast.success("Copiée dans tes recettes");
    });
  }

  function moderate(action: typeof submitMeal, success: string) {
    startTransition(async () => {
      const res = await action(mealId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setMeal(res.meal);
      toast.success(success);
    });
  }

  const loading = open && !failed && meal?.id !== mealId;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{meal?.id === mealId ? meal.name : "Fiche repas"}</DialogTitle>
          {meal?.id === mealId && meal.tags.length > 0 ? (
            <DialogDescription>{meal.tags.join(" · ")}</DialogDescription>
          ) : null}
        </DialogHeader>
        {failed ? (
          <p className="text-sm text-destructive">Repas introuvable.</p>
        ) : loading || !meal ? (
          <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Chargement…
          </div>
        ) : (
          <div className="space-y-5">
            {meal.userId !== null ? (
              <div className="space-y-1.5">
                <MealStatusBadge meal={meal} />
                {meal.reviewNote ? <p className="whitespace-pre-line">{meal.reviewNote}</p> : null}
              </div>
            ) : null}
            <section className="space-y-1.5">
              <h3 className="font-semibold">
                Ingrédients <span className="font-normal text-muted-foreground">pour une portion</span>
              </h3>
              {meal.ingredients.length === 0 ? (
                <p className="text-muted-foreground">Aucun ingrédient pour l’instant.</p>
              ) : (
                <ul className="divide-y">
                  {meal.ingredients.map((line) => (
                    <li key={line.id} className="flex justify-between gap-4 py-2">
                      <span>{line.ingredient.name}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {formatQuantity(line.quantity)} {formatUnit(line.quantity, line.unit)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {meal.description ? (
              <section className="space-y-1.5">
                <h3 className="font-semibold">Préparation</h3>
                <p className="whitespace-pre-line text-muted-foreground">{meal.description}</p>
              </section>
            ) : null}
            {meal.status === "PRIVATE" ? (
              <p className="text-sm text-muted-foreground">
                Une fois acceptée, une recette proposée est visible de tous et tu ne peux plus la modifier.
              </p>
            ) : null}
            <DialogFooter>
              {copied ? (
                <Link
                  href="/meals?mine=true"
                  onClick={() => setOpen(false)}
                  className={buttonVariants({ variant: "outline", size: "xl" })}
                >
                  Voir mes recettes
                </Link>
              ) : meal.userId === null ? (
                <Button size="xl" variant="outline" onClick={copy} disabled={pending}>
                  {pending ? "Copie…" : "Adapter chez moi"}
                </Button>
              ) : meal.status === "PENDING" ? (
                <Button size="xl" variant="outline" onClick={() => moderate(withdrawMeal, "Proposition retirée")} disabled={pending}>
                  Retirer
                </Button>
              ) : (
                <Button
                  size="xl"
                  variant="outline"
                  onClick={() => moderate(submitMeal, "Proposée : un admin va la relire")}
                  disabled={pending}
                >
                  Proposer à tous
                </Button>
              )}
              <Link href={cookHref(meal.id, servings)} className={buttonVariants({ size: "xl" })}>
                Cuisiner
              </Link>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
