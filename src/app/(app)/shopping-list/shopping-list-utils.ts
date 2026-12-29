import type { ShoppingListItem } from "@/lib/models";
import { formatQuantity, roundQuantity } from "@/lib/quantity";
import { formatUnit, isSoldWhole } from "@/lib/units";
import type { Aisle } from "@/lib/aisles";

export type ShoppingItemAction =
  | { type: "setChecked"; itemId: string; checked: boolean }
  | { type: "remove"; itemIds: string[] }
  | { type: "clear" }
  | { type: "setQuantity"; itemId: string; quantity: number };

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
    case "setQuantity":
      return state.map((item) =>
        item.id === action.itemId ? { ...item, quantity: action.quantity } : item,
      );
  }
}

/** Quantité à prendre en magasin : un article vendu entier s'arrondit au-dessus. */
export function quantityLabel(item: ShoppingListItem): string {
  if (item.quantity == null) return item.unit ?? "";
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

/** À acheter d'abord, achetés en bas ; ordre alphabétique dans chaque groupe. */
export function sortItems(items: ShoppingListItem[]): ShoppingListItem[] {
  return [...items].sort(
    (a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name, "fr"),
  );
}

export type AisleSection = { aisle: Aisle; items: ShoppingListItem[]; remaining: number };

/**
 * Sections dans l'ordre de parcours, sections terminées en bas ; dans chacune,
 * à acheter d'abord puis par nom. `null` → « Autre ».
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
    .sort((a, b) => Number(a.remaining === 0) - Number(b.remaining === 0) || rank(a.aisle) - rank(b.aisle));
}

const STORE_MODE_KEY = "prepalist:store-mode";
const storeModeListeners = new Set<() => void>();
// sessionStorage : le mode survit à un rechargement en magasin, pas à la réouverture
// de l'onglet chez soi, où il garderait l'écran allumé. Copie en mémoire car
// le stockage peut lever (navigation privée, stockage bloqué).
let storeMode: boolean | undefined;

export function subscribeStoreMode(listener: () => void): () => void {
  storeModeListeners.add(listener);
  return () => storeModeListeners.delete(listener);
}

export function readStoreMode(): boolean {
  if (storeMode === undefined) {
    try {
      storeMode = sessionStorage.getItem(STORE_MODE_KEY) === "true";
    } catch {
      storeMode = false;
    }
  }
  return storeMode;
}

export function writeStoreMode(value: boolean): void {
  storeMode = value;
  try {
    sessionStorage.setItem(STORE_MODE_KEY, String(value));
  } catch {}
  storeModeListeners.forEach((listener) => listener());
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
