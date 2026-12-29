"use client";

import { useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { asUnit } from "@/lib/units";
import type { ShoppingListItem } from "@/lib/models";
import { type Aisle, aisleLabel } from "@/lib/aisles";
import type { ActionResult } from "@/lib/action-result";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { addManualItem, clearList, deleteItem, toggleChecked } from "./shopping-list-actions";
import {
  type AisleSection,
  type ShoppingItemAction,
  groupByAisle,
  quantityLabel,
  shoppingItemsReducer,
  splitColumns,
} from "./shopping-list-utils";
import { AddItemForm } from "./add-item-form";
import { EditItemDialog } from "./edit-item-dialog";
import { ShareButton } from "./share-button";
import { SyncButton } from "./sync-button";

export function ShoppingListView({
  items,
  aisleOrder,
  dismissedCount = 0,
  canEditIngredients = false,
  children,
}: {
  items: ShoppingListItem[];
  aisleOrder: Aisle[];
  dismissedCount?: number;
  canEditIngredients?: boolean;
  /** Alerte éventuelle, sous la progression. */
  children?: ReactNode;
}) {
  const [optimisticItems, dispatch] = useOptimistic(items, shoppingItemsReducer);
  const [, startTransition] = useTransition();
  // Sur téléphone seulement : ailleurs, « ••• » est toujours affiché.
  const [editing, setEditing] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const total = optimisticItems.length;
  const checkedCount = optimisticItems.filter((i) => i.checked).length;
  const sections = groupByAisle(optimisticItems, aisleOrder);

  function removeOne(item: ShoppingListItem) {
    startTransition(async () => {
      dispatch({ type: "remove", itemIds: [item.id] });
      const res = await deleteItem(item.id);
      if (!res.ok) {
        toast.error(res.error);
      } else if (item.source === "MANUAL") {
        // Un article manuel supprimé ne revient pas avec Restaurer : seul ce toast le rattrape.
        toast.success(`« ${item.name} » retiré`, {
          action: {
            label: "Annuler",
            onClick: () => {
              void addManualItem({
                name: item.name,
                unit: asUnit(item.unit ?? "") ?? "pièce",
                ...(item.aisle ? { aisle: item.aisle } : {}),
                ...(item.quantity != null ? { quantity: item.quantity } : {}),
              });
            },
          },
        });
      }
    });
  }

  function run(action: ShoppingItemAction, call: () => Promise<ActionResult>, success?: string) {
    startTransition(async () => {
      dispatch(action);
      const res = await call();
      if (!res.ok) toast.error(res.error);
      else if (success) toast.success(success);
    });
  }

  function setChecked(item: ShoppingListItem, checked: boolean) {
    const aisle = item.aisle ?? "OTHER";
    const closesSection = checked && sections.find((s) => s.aisle === aisle)?.remaining === 1;
    const hadFocus = listRef.current?.contains(document.activeElement);
    run({ type: "setChecked", itemId: item.id, checked }, () => toggleChecked(item.id, checked));
    // Le rayon terminé se replie : sa case, masquée, perdrait le focus.
    if (closesSection && hadFocus) {
      requestAnimationFrame(() => document.getElementById(`aisle-${aisle}`)?.focus());
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h1 className="mr-auto font-heading text-2xl font-medium tracking-tight">Courses</h1>
        <SyncButton dismissedCount={dismissedCount} />
        {total > 0 ? (
          <>
            <ShareButton items={optimisticItems} />
            <div className={cn(!editing && "max-md:hidden")}>
              <ConfirmDialog
                title="Vider la liste ?"
                description="Tous les articles sont retirés. Ceux issus des plats reviennent avec Restaurer."
                confirmLabel="Vider"
                onConfirm={() => run({ type: "clear" }, () => clearList(), "Liste vidée")}
                trigger={
                  <Button variant="ghost" size="lg" className="text-muted-foreground">
                    Vider
                  </Button>
                }
              />
            </div>
            <Button
              variant="outline"
              size="lg"
              className="md:hidden"
              aria-pressed={editing}
              onClick={() => setEditing((v) => !v)}
            >
              {editing ? "Terminé" : "Modifier"}
            </Button>
          </>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <p className="tnum text-sm text-muted-foreground">
          {checkedCount} sur {total}
        </p>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-(--food-green) transition-all motion-reduce:transition-none"
            style={{ width: `${total === 0 ? 0 : (checkedCount / total) * 100}%` }}
          />
        </div>
      </div>

      {children}
      <AddItemForm />

      {total === 0 ? (
        <p className="text-sm text-muted-foreground">Liste vide. Planifie des repas ou ajoute un article.</p>
      ) : (
        <div ref={listRef} className="grid items-start gap-2.5 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
          {splitColumns(sections, 3).map((column, i) =>
            column.length === 0 ? null : (
              <div key={i} className="grid gap-2.5 md:gap-4">
                {column.map((section) => (
                  <AisleCard
                    key={section.aisle}
                    section={section}
                    editing={editing}
                    canEditIngredients={canEditIngredients}
                    onSetChecked={setChecked}
                    onRemove={removeOne}
                  />
                ))}
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}

function AisleCard({
  section,
  editing,
  canEditIngredients,
  onSetChecked,
  onRemove,
}: {
  section: AisleSection;
  editing: boolean;
  canEditIngredients: boolean;
  onSetChecked: (item: ShoppingListItem, checked: boolean) => void;
  onRemove: (item: ShoppingListItem) => void;
}) {
  const { aisle, items, remaining } = section;
  return (
    <details open={remaining > 0} className="overflow-hidden rounded-xl border bg-card">
      <summary
        id={`aisle-${aisle}`}
        className={cn(
          "flex min-h-12 cursor-pointer list-none items-center justify-between rounded-xl px-3.5 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
          remaining === 0 && "text-muted-foreground",
        )}
      >
        <span>{aisleLabel(aisle)}</span>
        <span className="tnum text-sm font-normal text-muted-foreground">
          {remaining === 0 ? "Terminé" : remaining}
          {remaining > 0 ? <span className="sr-only"> à acheter</span> : null}
        </span>
      </summary>
      <ul className={cn("grid md:grid-cols-1", !editing && "grid-cols-2")}>
        {items.map((item) => (
          <li key={item.id} className={cn("flex items-center border-t", !editing && "max-md:odd:border-r")}>
            <label
              className={cn(
                "grid min-h-12 min-w-0 flex-1 cursor-pointer grid-cols-[1.25rem_minmax(0,1fr)] content-center items-center gap-x-2.5 py-1 pr-1.5 pl-3 hover:bg-muted/50 md:min-h-11.5 md:grid-cols-[1.25rem_minmax(0,1fr)_auto] md:gap-x-3 md:pl-3.5",
                item.checked && "text-muted-foreground line-through",
              )}
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => onSetChecked(item, !item.checked)}
                className="size-5 accent-accent max-md:row-span-2"
              />
              <span className="leading-tight wrap-anywhere max-md:text-[0.9375rem]">{item.name}</span>
              <span className="tnum text-[0.8125rem] whitespace-nowrap text-muted-foreground max-md:col-start-2 md:text-[0.9375rem]">
                {quantityLabel(item)}
              </span>
            </label>
            <EditItemDialog
              item={item}
              canEditIngredient={canEditIngredients}
              onRemove={() => onRemove(item)}
              trigger={
                <Button
                  variant="ghost"
                  className={cn("h-11 w-11 px-0 text-muted-foreground pointer-coarse:h-11", !editing && "max-md:hidden")}
                  aria-label={`Modifier ${item.name}`}
                >
                  •••
                </Button>
              }
            />
          </li>
        ))}
      </ul>
    </details>
  );
}
