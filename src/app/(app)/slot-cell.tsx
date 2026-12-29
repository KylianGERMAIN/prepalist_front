import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PlanSlot } from "@/lib/models";
import { SLOT_NAME } from "./planner-utils";
import { servingsLabel } from "./servings-stepper";

export function SlotCell({
  slot,
  label,
  selected,
  moving,
  onSelect,
}: {
  slot: PlanSlot;
  /** « jeudi soir » : nomme le créneau pour un lecteur d'écran. */
  label: string;
  selected: boolean;
  /** Un repas attend sa destination : les autres cases se signalent comme cibles. */
  moving: boolean;
  onSelect: () => void;
}) {
  const { meal } = slot;
  const name = meal?.name ?? (slot.away ? "Dehors" : "Ajouter");
  const portions = meal && slot.servings > 1 ? servingsLabel(slot.servings) : null;
  const incomplete = meal?.ingredientCount === 0;

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${label} : ${meal || slot.away ? name : "rien de prévu"}${portions ? `, ${portions}` : ""}${incomplete ? ", ingrédients à compléter" : ""}`}
      onClick={onSelect}
      className={cn(
        "flex min-h-14 w-full flex-1 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left transition-colors sm:min-h-24 sm:flex-col sm:items-start sm:gap-1 sm:p-3",
        meal ? "bg-card hover:border-muted-foreground" : "text-muted-foreground hover:border-muted-foreground",
        slot.away && "bg-muted",
        !meal && !slot.away && "border-dashed",
        moving && !selected && "border-dashed border-accent",
        selected && "border-accent ring-1 ring-accent",
      )}
    >
      <span className="line-clamp-2 min-w-0 flex-1 text-sm leading-tight font-medium wrap-break-word sm:line-clamp-3 sm:w-full sm:flex-none sm:text-[0.9375rem]">
        {name}
      </span>
      <span className="flex items-center gap-1 text-[0.8125rem] text-muted-foreground">
        <span className="first-letter:uppercase max-sm:hidden">
          {[SLOT_NAME[slot.slot], portions ?? meal?.tags[0]].filter(Boolean).join(" · ")}
        </span>
        {incomplete ? <CircleAlert aria-hidden className="size-3.5 text-warning-foreground" /> : null}
      </span>
    </button>
  );
}
