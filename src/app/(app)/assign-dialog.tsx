"use client";

import { useRef, useState, type ReactElement } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { MealSummary, PlanSlot } from "@/lib/models";
import { ServingsStepper } from "./servings-stepper";
import { MealCombobox } from "./meal-combobox";
import { MealDetailsDialog } from "./meals/meal-details-dialog";
import { readAlsoNext, writeAlsoNext } from "./planner-utils";

export type NextSlotInfo = {
  label: string;
  occupant: Pick<MealSummary, "id" | "name"> | null;
  away: boolean;
};

export function AssignDialog({
  slot,
  when,
  next,
  canCreateMeals = false,
  onAssign,
  onAway,
  trigger,
}: {
  slot: PlanSlot;
  /** « Ce soir », « Demain midi »… */
  when: string;
  canCreateMeals?: boolean;
  /** Absent : dernier créneau du plan, rien après. */
  next?: NextSlotInfo;
  onAssign: (slot: PlanSlot, meal: MealSummary, servings: number, alsoNext: boolean) => void;
  onAway: (slot: PlanSlot, alsoNext: boolean) => void;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<MealSummary | null>(slot.meal ?? null);
  const [servings, setServings] = useState(slot.servings);
  const [alsoNext, setAlsoNext] = useState(true);
  const submitRef = useRef<HTMLButtonElement>(null);

  function reset() {
    setSelected(slot.meal ?? null);
    setServings(slot.servings);
    setAlsoNext(readAlsoNext());
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reset();
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent initialFocus={(type) => (selected && type !== "touch" ? submitRef.current : true)}>
        <DialogHeader>
          <DialogTitle>Choisir un repas</DialogTitle>
          <DialogDescription>{when}</DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!selected) return;
            setOpen(false);
            onAssign(slot, selected, servings, alsoNext && !!next);
          }}
        >
          <div className="space-y-2">
            <Label>Repas</Label>
            <MealCombobox
              value={selected?.id}
              label={selected?.name}
              onSelect={setSelected}
              focusAfterSelect={submitRef}
              canCreate={canCreateMeals}
            />
            {selected ? (
              <MealDetailsDialog
                mealId={selected.id}
                servings={servings}
                trigger={
                  <button type="button" className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground pointer-coarse:py-2">
                    Voir la fiche
                  </button>
                }
              />
            ) : null}
          </div>
          <ServingsStepper value={servings} onChange={setServings} />
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={alsoNext && !!next}
              disabled={!next}
              onChange={(e) => {
                setAlsoNext(e.target.checked);
                writeAlsoNext(e.target.checked);
              }}
              className="size-5 shrink-0 accent-accent"
            />
            <span className={cn(!next && "text-muted-foreground")}>
              {next ? (
                <>
                  Aussi {next.label}
                  {next.away && <span className="text-muted-foreground"> (prévu dehors)</span>}
                  {next.occupant && (
                    <span className="text-muted-foreground">
                      {next.occupant.id === selected?.id
                        ? " (déjà prévu)"
                        : ` (remplace ${next.occupant.name})`}
                    </span>
                  )}
                </>
              ) : (
                "Dernier créneau du plan : rien après"
              )}
            </span>
          </label>

          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              size="xl"
              variant="outline"
              onClick={() => {
                setOpen(false);
                onAway(slot, alsoNext && !!next);
              }}
              disabled={slot.away}
            >
              Je mange dehors
            </Button>
            <Button size="xl" ref={submitRef} type="submit" className="focus:ring-3 focus:ring-ring/50" disabled={!selected}>
              Enregistrer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
