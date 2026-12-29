import type { ShoppingListItem } from "@/lib/models";
import { formatQuantity, roundQuantity } from "@/lib/quantity";
import { formatUnit, isSoldWhole } from "@/lib/units";
import type { Aisle } from "@/lib/aisles";

export type ShoppingItemAction =
  | { type: "setChecked"; itemId: string; checked: boolean }
  | { type: "remove"; itemIds: string[] }
  | { type: "clear" };

/** L'ajout et la restauration passent par le serveur : il faut l'id et l'état qu'il attribue. */
export function shoppingItemsReducer(
  state: ShoppingListItem[],
  action: ShoppingItemAction,
): ShoppingListItem[] {
  switch (action.type) {
    // Valeur posée, pas inversée : rejouée sur une liste rafraîchie entre-temps,
    // une bascule annulerait la coche qu'un autre appareil vient de faire.
    case "setChecked":
      return state.map((item) =>
        item.id === action.itemId ? { ...item, checked: action.checked } : item,
      );
    case "remove": {
      const ids = new Set(action.itemIds);
      return state.filter((item) => !ids.has(item.id));
    }
    case "clear":
      return [];
  }
}

/** Quantité à prendre en magasin : un article vendu entier s'arrondit au-dessus. */
export function quantityLabel(item: ShoppingListItem): string {
  if (item.quantity == null) return "";
  const needed = roundQuantity(item.quantity);
  const toBuy = isSoldWhole(item.unit) ? Math.ceil(needed) : needed;
  return `${formatQuantity(toBuy)} ${formatUnit(toBuy, item.unit)}`.trimEnd();
}

/** Ce que les plats consomment vraiment, quand `quantityLabel` a arrondi. */
export function usedLabel(item: ShoppingListItem): string | null {
  if (item.quantity == null || !isSoldWhole(item.unit)) return null;
  const needed = roundQuantity(item.quantity);
  return Number.isInteger(needed) ? null : `${formatQuantity(needed)} utilisé`;
}

export function sortItems(items: ShoppingListItem[]): ShoppingListItem[] {
  return [...items].sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

export type AisleSection = { aisle: Aisle; items: ShoppingListItem[]; remaining: number };

/**
 * Sections dans l'ordre de parcours, articles par nom. `null` → « Autre ».
 * L'état coché ne change aucun rang : la ligne suivante glisserait sous le doigt.
 */
export function groupByAisle(items: ShoppingListItem[], order: readonly Aisle[]): AisleSection[] {
  const byAisle = new Map<Aisle, ShoppingListItem[]>();
  for (const item of items) {
    const aisle = item.aisle ?? "OTHER";
    const list = byAisle.get(aisle);
    if (list) list.push(item);
    else byAisle.set(aisle, [item]);
  }
  const rank = (aisle: Aisle) => {
    const i = order.indexOf(aisle);
    return i === -1 ? order.length : i;
  };
  return [...byAisle]
    .map(([aisle, list]) => ({
      aisle,
      items: sortItems(list),
      remaining: list.filter((i) => !i.checked).length,
    }))
    .sort((a, b) => rank(a.aisle) - rank(b.aisle));
}

/**
 * Coupe les rayons en `count` colonnes de hauteur proche, sans changer l'ordre de
 * parcours. Pesé sur tous les articles : cocher ne fait pas changer de colonne.
 */
export function splitColumns(sections: AisleSection[], count: number): AisleSection[][] {
  const HEADER = 1.3;
  const weight = (s: AisleSection) => s.items.length + HEADER;
  const total = sections.reduce((sum, s) => sum + weight(s), 0);
  const columns: AisleSection[][] = Array.from({ length: count }, () => []);
  let before = 0;
  for (const section of sections) {
    const middle = before + weight(section) / 2;
    columns[Math.min(count - 1, Math.floor((middle / total) * count))].push(section);
    before += weight(section);
  }
  return columns;
}

/** Texte à partager : articles encore à acheter seulement, quantités au format français. */
export function formatListAsText(items: ShoppingListItem[]): string {
  const toBuy = sortItems(items).filter((item) => !item.checked);
  if (toBuy.length === 0) return "Courses — rien à acheter";
  const lines = toBuy.map((item) =>
    item.quantity == null ? `- ${item.name}` : `- ${item.name} — ${quantityLabel(item)}`,
  );
  const count = toBuy.length === 1 ? "1 article" : `${toBuy.length} articles`;
  return [`Courses — ${count}`, "", ...lines].join("\n");
}
