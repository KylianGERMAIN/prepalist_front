"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ChefHat, CircleAlert, MapPin, Moon, Plus, Shuffle, Star, Sun, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { MealSummary, PlanSlot } from "@/lib/models";
import { MealCombobox } from "./meal-combobox";
import { MealDetailsDialog } from "./meals/meal-details-dialog";
import { cookHref } from "./meals/cook-href";
import { readAlsoNext, writeAlsoNext } from "./planner-utils";
import { NativeSelect } from "@/components/ui/native-select";

const QUICK_ACTION =
  "rounded p-0.5 text-muted-foreground hover:bg-muted [@media(hover:none)]:max-lg:p-2.5 [@media(hover:none)]:lg:p-1.5";
const SLOT_LABEL = { LUNCH: "Midi", DINNER: "Soir" } as const;

export type NextSlotInfo = {
  label: string;
  occupant: Pick<MealSummary, "id" | "name"> | null;
  away: boolean;
};

export function SlotCell({
  slot,
  next,
  canCreateMeals = false,
  moveTargets,
  onAssign,
  onAway,
  onSuggest,
  suggesting = false,
  onMove,
  onClear,
}: {
  slot: PlanSlot;
  canCreateMeals?: boolean;
  /** Absent : dernier créneau du plan, rien après. */
  next?: NextSlotInfo;
  onAssign: (slot: PlanSlot, meal: MealSummary, servings: number, alsoNext: boolean) => void;
  onAway: (slot: PlanSlot, alsoNext: boolean) => void;
  onSuggest: (slot: PlanSlot) => void;
  suggesting?: boolean;
  /** Alternative au glisser-déposer sans glisser : seul moyen de changer de jour sur mobile. */
  moveTargets: { id: string; label: string }[];
  onMove: (slotId: string, targetSlotId: string) => void;
  onClear: (slot: PlanSlot) => void;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<MealSummary | null>(slot.meal ?? null);
  const [servings, setServings] = useState(slot.servings);
  const [alsoNext, setAlsoNext] = useState(true);
  const [moveTo, setMoveTo] = useState("");
  const [showMove, setShowMove] = useState(false);
  const submitRef = useRef<HTMLButtonElement>(null);

  function reset() {
    setSelected(slot.meal ?? null);
    setServings(slot.servings);
    setAlsoNext(readAlsoNext());
    setMoveTo("");
    setShowMove(false);
  }

  const meal = slot.meal;
  const firstTag = meal?.tags[0];
  const MomentIcon = slot.slot === "LUNCH" ? Sun : Moon;

  return (
    <div className="group relative flex min-w-0 flex-1 flex-col">
      {/* Au doigt, la barre est toujours visible : sous la carte, elle ne cache pas le nom. */}
      <div className="absolute right-1 top-1 z-10 flex gap-0.5 rounded-md bg-card/95 p-0.5 opacity-0 shadow-sm ring-1 ring-border backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:static [@media(hover:none)]:order-last [@media(hover:none)]:mt-1 [@media(hover:none)]:max-lg:gap-2 [@media(hover:none)]:self-start [@media(hover:none)]:opacity-100 [@media(hover:none)]:shadow-none [@media(hover:none)]:ring-0">
        {meal && (
          <Link
            href={cookHref(meal.id, slot.servings)}
            aria-label={`Cuisiner ${meal.name}`}
            title="Cuisiner"
            className={cn(QUICK_ACTION, "hover:text-foreground")}
          >
            <ChefHat className="size-3.5" />
          </Link>
        )}
        <button
          type="button"
          aria-label={meal ? "Autre idée" : "Proposer un repas"}
          title={meal ? "Autre idée" : "Proposer un repas"}
          disabled={suggesting}
          onClick={() => onSuggest(slot)}
          className={cn(QUICK_ACTION, "hover:text-foreground disabled:opacity-50")}
        >
          <Shuffle className={cn("size-3.5", suggesting && "motion-safe:animate-pulse")} />
        </button>
        {(meal || slot.away) && (
          <button
            type="button"
            aria-label="Vider le créneau"
            title="Vider"
            onClick={(e) => {
              e.stopPropagation();
              onClear(slot);
            }}
            className={cn(QUICK_ACTION, "hover:text-destructive")}
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (o) reset();
        }}
      >
        <DialogTrigger
          render={
            <button
              type="button"
              className={cn(
                "flex min-h-16 w-full flex-1 flex-col items-start justify-center gap-0.5 rounded-md p-2 text-left text-sm transition-colors",
                slot.away
                  ? "border border-transparent bg-muted text-muted-foreground hover:bg-muted/70"
                  : meal
                    ? "border border-l-4 border-border border-l-accent bg-card shadow-sm hover:bg-muted/40"
                    : "border border-dashed border-border text-muted-foreground hover:border-l-4 hover:border-l-accent hover:bg-muted/40",
              )}
            >
              {slot.away ? (
                <span className="flex flex-wrap items-center gap-1 pr-6">
                  <MomentIcon className="size-3.5 shrink-0" />
                  <MapPin className="size-3.5 shrink-0" />
                  Dehors
                </span>
              ) : meal ? (
                <>
                  <span
                    className="w-full break-words pr-6 font-medium text-foreground"
                    title={meal.name}
                  >
                    {meal.name}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pr-6 text-xs text-muted-foreground">
                    <MomentIcon className="size-3.5 shrink-0" />
                    <span>
                      <span className="tnum">{slot.servings}</span> portion(s)
                    </span>
                    {meal.rating != null && meal.rating > 0 && (
                      <span className="flex items-center gap-0.5">
                        <Star className="size-3 fill-current" />
                        <span className="tnum">{meal.rating}</span>
                      </span>
                    )}
                    {meal.ingredientCount === 0 && (
                      <span title="Ingrédients à compléter" className="text-warning-foreground">
                        <CircleAlert role="img" aria-label="Ingrédients à compléter" className="size-3.5" />
                      </span>
                    )}
                    {firstTag && (
                      <Badge
                        variant="secondary"
                        className="px-1 py-0 text-[10px]"
                      >
                        {firstTag}
                      </Badge>
                    )}
                  </span>
                </>
              ) : (
                <span className="flex items-center gap-1">
                  <MomentIcon className="size-3.5 shrink-0" />
                  <Plus className="size-3.5" />
                  Ajouter
                </span>
              )}
            </button>
          }
        />
        <DialogContent className="sm:max-w-sm" initialFocus={(type) => (selected && type !== "touch" ? submitRef.current : true)}>
          <DialogHeader>
            <DialogTitle>
              {SLOT_LABEL[slot.slot]} — assigner un repas
            </DialogTitle>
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
                    <button type="button" className="text-xs text-muted-foreground underline-offset-4 hover:underline pointer-coarse:py-2">
                      Voir la fiche
                    </button>
                  }
                />
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="slot-servings">Portions</Label>
              <Input
                id="slot-servings"
                type="number"
                min="1"
                value={servings}
                onChange={(e) => {
                  const n = Math.floor(Number(e.target.value));
                  setServings(Number.isFinite(n) && n >= 1 ? n : 1);
                }}
                className="w-24"
              />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={alsoNext && !!next}
                disabled={!next}
                onChange={(e) => {
                  setAlsoNext(e.target.checked);
                  writeAlsoNext(e.target.checked);
                }}
                className="mt-0.5 size-4 accent-accent"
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

            {(meal || slot.away) && !showMove ? (
              <button
                type="button"
                onClick={() => setShowMove(true)}
                className="hidden text-xs text-muted-foreground underline-offset-4 hover:underline pointer-coarse:py-2 sm:inline"
              >
                Déplacer vers un autre créneau…
              </button>
            ) : null}
            {meal || slot.away ? (
              // Toujours visible sur mobile, où le glisser-déposer ne change pas de jour ;
              // replié ailleurs, mais gardé pour qui ne peut pas glisser (WCAG 2.5.7).
              <div className={cn("space-y-2", !showMove && "sm:hidden")}>
                <Label htmlFor={`move-${slot.id}`}>Déplacer vers</Label>
                {/* Validation par bouton : sur Windows, une flèche sur un select fermé
                    change déjà sa valeur. */}
                <div className="flex gap-2">
                  <NativeSelect
                    id={`move-${slot.id}`}
                    value={moveTo}
                    onChange={(e) => setMoveTo(e.target.value)}
                    className="flex-1"
                  >
                    <option value="">Choisir un créneau…</option>
                    {moveTargets
                      .filter((t) => t.id !== slot.id)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                  </NativeSelect>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!moveTo}
                    onClick={() => {
                      setOpen(false);
                      onMove(slot.id, moveTo);
                    }}
                  >
                    Déplacer
                  </Button>
                </div>
              </div>
            ) : null}

            <DialogFooter className="gap-2 sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setOpen(false);
                  onClear(slot);
                }}
                disabled={!meal && !slot.away}
              >
                Vider
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOpen(false);
                  onAway(slot, alsoNext && !!next);
                }}
                disabled={slot.away}
              >
                <MapPin className="size-4" />
                Je mange dehors
              </Button>
              <Button ref={submitRef} type="submit" className="focus:ring-3 focus:ring-ring/50" disabled={!selected}>
                Enregistrer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
