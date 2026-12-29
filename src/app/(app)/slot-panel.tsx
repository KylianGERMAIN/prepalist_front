import Link from "next/link";
import { useState, type Ref } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MealSummary, PlanSlot } from "@/lib/models";
import { AssignDialog, type NextSlotInfo } from "./assign-dialog";
import { ServingsStepper, servingsLabel } from "./servings-stepper";
import { cookHref } from "./meals/cook-href";

export function SlotPanel({
  ref,
  slot,
  when,
  next,
  canCreateMeals,
  suggesting,
  moving,
  onSuggest,
  onServings,
  onToggleMove,
  onClear,
  onAssign,
  onAway,
}: {
  ref?: Ref<HTMLElement>;
  slot: PlanSlot;
  /** « Ce soir », « Demain midi »… */
  when: string;
  next?: NextSlotInfo;
  canCreateMeals: boolean;
  suggesting: boolean;
  moving: boolean;
  onSuggest: () => void;
  onServings: (servings: number) => void;
  onToggleMove: () => void;
  onClear: () => void;
  onAssign: (slot: PlanSlot, meal: MealSummary, servings: number, alsoNext: boolean) => void;
  onAway: (slot: PlanSlot, alsoNext: boolean) => void;
}) {
  const [showMore, setShowMore] = useState(false);
  const { meal, servings } = slot;
  const planned = !!meal || slot.away;

  const choose = (
    <AssignDialog
      // Sans clé, la modale garderait le repas du créneau précédent.
      key={slot.id}
      slot={slot}
      when={when}
      next={next}
      canCreateMeals={canCreateMeals}
      onAssign={onAssign}
      onAway={onAway}
      trigger={
        <Button size="xl" variant={planned ? "outline" : "default"} className="max-sm:flex-1">
          {planned ? "Choisir" : "Choisir un repas"}
        </Button>
      }
    />
  );

  return (
    <section
      ref={ref}
      aria-label="Repas sélectionné"
      className="flex scroll-mt-20 flex-col gap-3 rounded-xl border bg-card p-4 sm:px-6 sm:py-5"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-0 flex-[1_1_18rem]">
          <div aria-live="polite">
            <p className="font-medium text-accent">{when}</p>
            <h2 className="text-[1.375rem] leading-tight font-semibold tracking-tight wrap-break-word sm:text-[1.625rem]">
              {meal?.name ?? (slot.away ? "Dehors" : "Rien de prévu")}
            </h2>
          </div>
          {meal ? (
            <p className="text-muted-foreground">
              {[servingsLabel(servings), meal.rating ? `${meal.rating}/5` : null, meal.tags[0]].filter(Boolean).join(" · ")}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:gap-1.5">
          {meal ? (
            <Link
              href={cookHref(meal.id, servings)}
              aria-label={`Cuisiner ${meal.name}`}
              className={cn(buttonVariants({ size: "xl" }), "max-sm:w-full")}
            >
              Cuisiner
            </Link>
          ) : null}
          {choose}
          <Button
            size="xl"
            variant="outline"
            className="max-sm:flex-1"
            disabled={suggesting}
            onClick={onSuggest}
          >
            {meal ? "Autre idée" : "Trouver une idée"}
          </Button>
          {planned ? (
            <Button
              size="icon-xl"
              variant="outline"
              aria-label="Plus d’options"
              aria-expanded={showMore}
              onClick={() => {
                // Refermé, le bouton qui annule le déplacement ne serait plus visible.
                if (moving) onToggleMove();
                setShowMore((v) => !v);
              }}
            >
              •••
            </Button>
          ) : null}
        </div>
      </div>
      {planned && showMore ? (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          {meal ? (
            // Les portions partent avec le repas affiché, périmé dès qu'une idée est en cours de tirage.
            <ServingsStepper value={servings} onChange={onServings} disabled={suggesting} />
          ) : null}
          <Button
            size="xl"
            variant="outline"
            className={cn(moving && "border-accent ring-1 ring-accent")}
            aria-pressed={moving}
            onClick={onToggleMove}
          >
            Déplacer
          </Button>
          <Button size="xl" variant="outline" onClick={onClear}>
            Retirer
          </Button>
        </div>
      ) : null}
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {moving ? "Choisis le créneau où le mettre, ou « Déplacer » pour annuler." : ""}
      </p>
    </section>
  );
}
