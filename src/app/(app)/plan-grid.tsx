"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { MealSummary, Plan, PlanSlot } from "@/lib/models";
import { ClearPlanButton, GeneratePlanButton } from "./plan-actions";
import type { NextSlotInfo } from "./assign-dialog";
import { SlotCell } from "./slot-cell";
import { SlotPanel } from "./slot-panel";
import { DndSlot, slotKeyboardCoordinates } from "./planner-dnd";
import { assignSlot, moveSlot, setSlotAway, suggestMeal } from "./planner-actions";
import { dayLabel, dayName, nextSlotOf, SLOT_NAME, slotsReducer, whenLabel, type Moment } from "./planner-utils";

// Le temps d'appuyer plusieurs fois sur « + ».
const SERVINGS_DELAY_MS = 600;

export function PlanGrid({
  plan,
  todayIndex,
  upcoming = null,
  canCreateMeals = false,
}: {
  plan: Plan;
  todayIndex: number | null;
  /** Prochain repas, sélectionné à l'ouverture ; `null` hors du plan : premier créneau. */
  upcoming?: Moment | null;
  canCreateMeals?: boolean;
}) {
  const [optimisticSlots, dispatch] = useOptimistic(plan.slots, slotsReducer);
  const [, startTransition] = useTransition();
  const [suggesting, setSuggesting] = useState<string[]>([]);
  const upcomingId = plan.slots.find(
    (s) => s.dayIndex === upcoming?.dayIndex && s.slot === upcoming.slot,
  )?.id;
  const [selectedId, setSelectedId] = useState(upcomingId);
  // « Vider » redate la semaine en gardant les ids : l'ancienne sélection viserait un autre jour.
  const [seenStart, setSeenStart] = useState(plan.startDate);
  if (plan.startDate !== seenStart) {
    setSeenStart(plan.startDate);
    setSelectedId(upcomingId);
  }
  const [moving, setMoving] = useState(false);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!moving) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoving(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [moving]);

  const [draft, setDraft] = useState<{ slotId: string; servings: number } | null>(null);
  const pendingServings = useRef<{ slot: PlanSlot; meal: MealSummary; servings: number } | null>(null);
  const servingsTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /**
   * L'API décoche un article acheté dès que sa quantité augmente : seule la valeur
   * finale part, et rien si elle est revenue à celle de départ.
   */
  function handleServings(slotId: string, servings: number) {
    const slot = pendingServings.current?.slot ?? slotById.get(slotId);
    if (!slot?.meal) return;
    pendingServings.current = { slot, meal: slot.meal, servings };
    setDraft({ slotId, servings });
    clearTimeout(servingsTimer.current);
    servingsTimer.current = setTimeout(flushServings, SERVINGS_DELAY_MS);
  }

  function flushServings() {
    clearTimeout(servingsTimer.current);
    const pending = pendingServings.current;
    if (!pending) return;
    pendingServings.current = null;
    setDraft(null);
    if (pending.servings !== pending.slot.servings) {
      assignQuietly(pending.slot.id, pending.meal, pending.servings);
    }
  }

  /** Le geste qui suit remplace ce créneau : une valeur intermédiaire décocherait des courses pour rien. */
  function dropServings(slotId: string) {
    if (pendingServings.current?.slot.id !== slotId) return;
    clearTimeout(servingsTimer.current);
    pendingServings.current = null;
    setDraft(null);
  }

  // Quitter la page dans la foulée ne doit pas perdre le réglage.
  useEffect(
    () => () => {
      clearTimeout(servingsTimer.current);
      const pending = pendingServings.current;
      pendingServings.current = null;
      if (pending && pending.servings !== pending.slot.servings) {
        void assignSlot(pending.slot.id, pending.meal.id, pending.servings);
      }
    },
    [],
  );

  /** À appeler avant tout autre geste : il partirait sinon avec un déplacement ou des portions en attente. */
  function settle() {
    setMoving(false);
    flushServings();
  }

  function handleUndo(slotId: string, meal: MealSummary, servings: number) {
    settle();
    assignQuietly(slotId, meal, servings);
  }

  function assignQuietly(slotId: string, meal: MealSummary, servings: number) {
    startTransition(async () => {
      dispatch({ type: "assign", slotId, meal, servings });
      const res = await assignSlot(slotId, meal.id, servings);
      if (!res.ok) toast.error(res.error);
    });
  }

  function handleClear(slot: PlanSlot) {
    dropServings(slot.id);
    settle();
    if (!slot.meal && !slot.away) return;
    const meal = slot.meal;
    const servings = slot.servings;
    startTransition(async () => {
      dispatch({ type: "clear", slotId: slot.id });
      const res = await assignSlot(slot.id, null);
      if (!res.ok) toast.error(res.error);
      else if (meal) {
        toast.success("Créneau vidé", {
          action: { label: "Annuler", onClick: () => handleUndo(slot.id, meal, servings) },
        });
      } else {
        toast.success("Créneau vidé");
      }
    });
  }

  // Le repas tiré n'est connu qu'à la réponse : rien d'optimiste, le bouton attend.
  function handleSuggest(slot: PlanSlot) {
    settle();
    const { meal, servings, away } = slot;
    setSuggesting((ids) => [...ids, slot.id]);
    startTransition(async () => {
      const res = await suggestMeal(slot.id);
      setSuggesting((ids) => ids.filter((id) => id !== slot.id));
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Nouvelle idée : ${res.mealName}`, {
        action: {
          label: "Annuler",
          onClick: () => {
            if (meal) handleUndo(slot.id, meal, servings);
            else restoreEmpty(slot.id, away);
          },
        },
      });
    });
  }

  function restoreEmpty(slotId: string, away: boolean) {
    settle();
    startTransition(async () => {
      dispatch({ type: away ? "setAway" : "clear", slotId });
      const res = away ? await setSlotAway(slotId, false) : await assignSlot(slotId, null);
      if (!res.ok) toast.error(res.error);
    });
  }

  function handleAway(slot: PlanSlot, alsoNext: boolean) {
    dropServings(slot.id);
    settle();
    const next = alsoNext ? nextSlotOf(optimisticSlots, slot) : undefined;
    // Repas effacés par « dehors », pour que « Annuler » les remette.
    const erased = [slot, next].filter(
      (s): s is PlanSlot & { meal: MealSummary } => !!s?.meal,
    );
    startTransition(async () => {
      dispatch({ type: "setAway", slotId: slot.id });
      if (next) dispatch({ type: "setAway", slotId: next.id });
      const res = await setSlotAway(slot.id, !!next);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(next ? "Deux repas dehors" : "Repas dehors", {
        action:
          erased.length > 0
            ? {
                label: "Annuler",
                onClick: () => erased.forEach((s) => handleUndo(s.id, s.meal, s.servings)),
              }
            : undefined,
      });
    });
  }

  function handleAssign(
    slot: PlanSlot,
    meal: MealSummary,
    servings: number,
    alsoNext: boolean,
  ) {
    dropServings(slot.id);
    settle();
    const next = alsoNext ? nextSlotOf(optimisticSlots, slot) : undefined;
    const replaced = next?.meal && next.meal.id !== meal.id ? next.meal : null;
    const replacedServings = next?.servings ?? 1;
    startTransition(async () => {
      dispatch({ type: "assign", slotId: slot.id, meal, servings });
      if (next) dispatch({ type: "assign", slotId: next.id, meal, servings });
      const res = await assignSlot(slot.id, meal.id, servings, !!next);
      if (!res.ok) {
        toast.error(res.error);
      } else if (next && replaced) {
        toast.success(`« ${replaced.name} » remplacé`, {
          action: {
            label: "Annuler",
            onClick: () => handleUndo(next.id, replaced, replacedServings),
          },
        });
      } else {
        toast.success(next ? "Créneaux mis à jour" : "Créneau mis à jour");
      }
    });
  }

  function handleMove(slotId: string, targetSlotId: string, undoable = true) {
    settle();
    if (slotId === targetSlotId) return;
    const target = slotById.get(targetSlotId);
    // L'annulation rejoue le mouvement avec l'état d'avant : son libellé est fixé.
    const swapped = undoable && (!!target?.meal || !!target?.away);
    startTransition(async () => {
      dispatch({ type: "move", slotId, targetSlotId });
      const res = await moveSlot(slotId, targetSlotId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      // L'échange est symétrique : le refaire dans l'autre sens annule.
      toast.success(!undoable ? "Déplacement annulé" : swapped ? "Repas échangés" : "Repas déplacé", {
        action: undoable
          ? { label: "Annuler", onClick: () => handleMove(targetSlotId, slotId, false) }
          : undefined,
      });
    });
  }

  function slotLabel(slot: PlanSlot): string {
    return `${dayName(plan.startDate, slot.dayIndex)} ${SLOT_NAME[slot.slot]}`;
  }

  const slotById = new Map(optimisticSlots.map((s) => [s.id, s]));
  const describe = (id: string | number) => {
    const slot = slotById.get(String(id));
    if (!slot) return "";
    const content = slot.meal?.name ?? (slot.away ? "Dehors" : "vide");
    return `${slotLabel(slot)} (${content})`;
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Repas de ${describe(active.id)} saisi.`,
    onDragOver: ({ over }) => (over ? `Au-dessus de ${describe(over.id)}.` : "Hors des créneaux."),
    onDragEnd: ({ active, over }) =>
      over && over.id !== active.id
        ? `Déposé sur ${describe(over.id)}.`
        : "Déplacement annulé.",
    onDragCancel: () => "Déplacement annulé.",
  };

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: slotKeyboardCoordinates }),
  );
  const [dragging, setDragging] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const draggedSlot = dragging ? slotById.get(dragging) : undefined;
  const overSlot = overId && overId !== dragging ? slotById.get(overId) : undefined;
  const overContent = overSlot?.meal?.name ?? (overSlot?.away ? "« dehors »" : null);

  function onDragEnd({ active, over }: DragEndEvent) {
    setDragging(null);
    setOverId(null);
    if (over) handleMove(String(active.id), String(over.id));
  }

  function nextInfo(slot: PlanSlot): NextSlotInfo | undefined {
    const next = nextSlotOf(optimisticSlots, slot);
    if (!next) return undefined;
    return {
      label: slotLabel(next),
      occupant: next.meal ?? null,
      away: next.away,
    };
  }

  const byKey = new Map<string, PlanSlot>();
  for (const slot of optimisticSlots) {
    byKey.set(`${slot.dayIndex}_${slot.slot}`, slot);
  }
  const days = Array.from({ length: plan.dayCount }, (_, i) => i);
  const stored = (selectedId && slotById.get(selectedId)) || byKey.get("0_LUNCH");
  const selected = stored && draft?.slotId === stored.id ? { ...stored, servings: draft.servings } : stored;

  function select(slot: PlanSlot) {
    if (moving && selected) handleMove(selected.id, slot.id);
    else settle();
    setSelectedId(slot.id);
    // Sur téléphone, le panneau peut être au-dessus de l'écran quand on touche dimanche.
    panelRef.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-medium tracking-tight">Ma semaine</h1>
        <div className="flex items-center gap-1" onClickCapture={settle}>
          <GeneratePlanButton />
          <ClearPlanButton />
        </div>
      </div>

      {selected ? (
        <SlotPanel
          ref={panelRef}
          slot={selected}
          when={whenLabel(plan.startDate, selected, todayIndex)}
          next={nextInfo(selected)}
          canCreateMeals={canCreateMeals}
          suggesting={suggesting.includes(selected.id)}
          moving={moving}
          onSuggest={() => handleSuggest(selected)}
          onServings={(servings) => handleServings(selected.id, servings)}
          onToggleMove={() => setMoving((v) => !v)}
          onClear={() => handleClear(selected)}
          onAssign={handleAssign}
          onAway={handleAway}
        />
      ) : null}

      <DndContext
        id="plan-grid"
        sensors={sensors}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              "Espace pour saisir le repas, flèches pour choisir un créneau, Espace pour le déposer, Échap pour annuler.",
          },
        }}
        onDragStart={({ active }) => {
          settle();
          setDragging(String(active.id));
        }}
        onDragOver={({ over }) => setOverId(over ? String(over.id) : null)}
        onDragCancel={() => {
          setDragging(null);
          setOverId(null);
        }}
        onDragEnd={onDragEnd}
      >
        <div className="grid gap-1.5 sm:grid-cols-2 sm:gap-3 md:grid-cols-4 lg:grid-cols-7">
          {days.map((dayIndex) => (
            <section
              key={dayIndex}
              aria-label={dayName(plan.startDate, dayIndex)}
              className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-center sm:flex sm:flex-col sm:items-stretch sm:gap-2"
            >
              <h3
                aria-current={dayIndex === todayIndex ? "date" : undefined}
                className={cn(
                  "text-[0.9375rem] font-medium",
                  dayIndex === todayIndex ? "font-semibold text-accent" : "text-muted-foreground",
                )}
              >
                {dayLabel(plan.startDate, dayIndex)}
              </h3>
              <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-1 sm:flex-col sm:gap-2">
                {(["LUNCH", "DINNER"] as const).map((moment) => {
                  const slot = byKey.get(`${dayIndex}_${moment}`);
                  if (!slot) return null;
                  return (
                    <DndSlot
                      key={slot.id}
                      id={slot.id}
                      movable={!!slot.meal || slot.away}
                      label={describe(slot.id)}
                    >
                      <SlotCell
                        slot={slot}
                        label={slotLabel(slot)}
                        selected={slot.id === selected?.id}
                        moving={moving}
                        onSelect={() => select(slot)}
                      />
                    </DndSlot>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {draggedSlot ? (
            <div className="rounded-xl border bg-card p-3 text-sm shadow-lg motion-safe:scale-[1.02]">
              <p className="font-medium">{draggedSlot.meal?.name ?? (draggedSlot.away ? "Dehors" : "")}</p>
              {overContent ? (
                <p className="text-xs text-muted-foreground">⇄ Échanger avec {overContent}</p>
              ) : null}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
