"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { AisleSelect } from "@/components/aisle-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action-result";
import type { Aisle } from "@/lib/aisles";
import type { Ingredient, PendingMeal } from "@/lib/models";
import { formatQuantity } from "@/lib/quantity";
import { formatUnit } from "@/lib/units";
import { IngredientCombobox } from "../meals/ingredient-combobox";
import { MealDetailsDialog } from "../meals/meal-details-dialog";
import { MealDialog } from "../meals/meal-dialog";
import { approveIngredient, approveMeal, rejectMeal, replaceIngredient } from "./actions";

function useAction() {
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>, success: string) =>
    startTransition(async () => {
      const res = await action();
      if (res.ok) toast.success(success);
      else toast.error(res.error);
    });
  return [pending, run] as const;
}

export function ReviewCard({ meal }: { meal: PendingMeal }) {
  const [pending, run] = useAction();
  const [rejecting, setRejecting] = useState(false);
  const submittedAt = meal.submittedAt ?? "";
  // Personnel à l'auteur : absent du catalogue, donc à régler avant d'accepter.
  const unknown = meal.ingredients.filter((line) => line.ingredient.userId !== null);

  return (
    <li className="space-y-5 rounded-xl border bg-card p-4">
      <div className="space-y-1">
        <h2 className="text-lg leading-tight font-medium wrap-break-word">{meal.name}</h2>
        {meal.tags.length > 0 ? <p className="text-sm text-muted-foreground">{meal.tags.join(" · ")}</p> : null}
        {meal.similar.length > 0 ? (
          <div className="flex flex-wrap items-center gap-x-3 text-sm">
            <span>Déjà au catalogue :</span>
            {meal.similar.map(({ id, name }) => (
              <MealDetailsDialog
                key={id}
                mealId={id}
                trigger={
                  <button type="button" className="min-h-11 underline underline-offset-4">
                    {name}
                  </button>
                }
              />
            ))}
          </div>
        ) : null}
      </div>

      <section className="space-y-1.5">
        <h3 className="font-semibold">
          Ingrédients <span className="font-normal text-muted-foreground">pour une portion</span>
        </h3>
        <ul className="divide-y">
          {meal.ingredients.map((line) => (
            <li key={line.id} className="space-y-3 py-2">
              <div className="flex justify-between gap-4">
                <span className="wrap-break-word">{line.ingredient.name}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {formatQuantity(line.quantity)} {formatUnit(line.quantity, line.unit)}
                </span>
              </div>
              {line.ingredient.userId !== null ? <UnknownIngredient ingredient={line.ingredient} /> : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-1.5">
        <h3 className="font-semibold">Préparation</h3>
        <p className="wrap-break-word whitespace-pre-line text-muted-foreground">{meal.description}</p>
      </section>

      {rejecting ? (
        <form
          className="space-y-2"
          // Pas `action` : React y vide les champs même quand l'envoi échoue.
          onSubmit={(e) => {
            e.preventDefault();
            const note = String(new FormData(e.currentTarget).get("note"));
            run(() => rejectMeal(meal.id, submittedAt, note), "Recette refusée");
          }}
        >
          <Label htmlFor={`note-${meal.id}`}>Motif, lu par l’auteur</Label>
          <Textarea id={`note-${meal.id}`} name="note" required maxLength={500} autoFocus />
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" size="xl" variant="outline" onClick={() => setRejecting(false)}>
              Annuler
            </Button>
            <Button type="submit" size="xl" variant="destructive" disabled={pending}>
              Envoyer le refus
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-2">
          {unknown.length > 0 ? (
            <p className="text-sm text-muted-foreground">Règle les ingrédients inconnus avant d’accepter.</p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button size="xl" variant="outline" onClick={() => setRejecting(true)} disabled={pending}>
              Refuser
            </Button>
            <MealDialog
              mode="edit"
              mealId={meal.id}
              meal={meal}
              trigger={
                <Button size="xl" variant="outline">
                  Corriger
                </Button>
              }
            />
            <Button
              size="xl"
              disabled={pending || unknown.length > 0}
              onClick={() => run(() => approveMeal(meal.id, submittedAt), "Recette publiée")}
            >
              Accepter
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

function UnknownIngredient({ ingredient }: { ingredient: Ingredient }) {
  const [pending, run] = useAction();
  const [target, setTarget] = useState<Ingredient | null>(null);

  return (
    <div className="space-y-3 rounded-lg bg-muted p-3">
      <p className="text-sm">Ingrédient inconnu : ajoute-le au catalogue, ou remplace-le.</p>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          run(
            () => approveIngredient(ingredient.id, String(data.get("name")), data.get("aisle") as Aisle),
            "Ingrédient ajouté au catalogue",
          );
        }}
      >
        <Input
          name="name"
          aria-label="Nom de l’ingrédient"
          defaultValue={ingredient.name}
          required
          maxLength={120}
          className="h-11 min-w-40 flex-1 bg-card pointer-coarse:h-11"
        />
        <AisleSelect
          name="aisle"
          placeholder="Rayon"
          defaultValue={ingredient.aisle ?? ""}
          required
          className="min-w-40 flex-1"
          selectClassName="h-11 bg-card pointer-coarse:h-11"
        />
        <Button type="submit" size="xl" disabled={pending}>
          Ajouter
        </Button>
      </form>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <IngredientCombobox
            value={target?.id}
            label={target?.name ?? "Remplacer par…"}
            canCreate={false}
            size="xl"
            onSelect={setTarget}
          />
        </div>
        {target ? (
          <ConfirmDialog
            title={`Remplacer « ${ingredient.name} » par « ${target.name} » ?`}
            description="Le remplacement vaut pour toutes les recettes de l’auteur, sans retour possible."
            confirmLabel="Remplacer"
            onConfirm={async () => {
              const res = await replaceIngredient(ingredient.id, target.id);
              if (res.ok) toast.success("Ingrédient remplacé");
              else toast.error(res.error);
            }}
            trigger={
              <Button size="xl" disabled={pending}>
                Remplacer
              </Button>
            }
          />
        ) : null}
      </div>
    </div>
  );
}
