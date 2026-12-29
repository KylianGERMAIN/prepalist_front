import { describe, expect, it } from "vitest";
import type { ShoppingListItem } from "@/lib/models";
import { AISLES } from "@/lib/aisles";
import {
  formatListAsText,
  groupByAisle,
  quantityLabel,
  shoppingItemsReducer,
  sortItems,
  splitColumns,
  usedLabel,
} from "./shopping-list-utils";

function item(overrides: Partial<ShoppingListItem> = {}): ShoppingListItem {
  return {
    id: "i1",
    source: "DERIVED",
    ingredientId: "ing1",
    name: "Tomates",
    unit: "g",
    quantity: 500,
    checked: false,
    aisle: null,
    ...overrides,
  };
}

describe("shoppingItemsReducer", () => {
  it("coche l'item ciblé", () => {
    const state = [item({ id: "i1", checked: false })];
    const next = shoppingItemsReducer(state, { type: "setChecked", itemId: "i1", checked: true });
    expect(next[0].checked).toBe(true);
  });

  it("décoche l'item ciblé", () => {
    const state = [item({ id: "i1", checked: true })];
    const next = shoppingItemsReducer(state, { type: "setChecked", itemId: "i1", checked: false });
    expect(next[0].checked).toBe(false);
  });

  it("pose la valeur même si l'item a déjà changé ailleurs", () => {
    const state = [item({ id: "i1", checked: true })];
    const next = shoppingItemsReducer(state, { type: "setChecked", itemId: "i1", checked: true });
    expect(next[0].checked).toBe(true);
  });

  it("laisse les autres items inchangés (même référence)", () => {
    const other = item({ id: "i2" });
    const state = [item({ id: "i1" }), other];
    const next = shoppingItemsReducer(state, { type: "setChecked", itemId: "i1", checked: true });
    expect(next[1]).toBe(other);
  });

  it("ne mute pas l'état d'origine (immutabilité)", () => {
    const original = item({ id: "i1", checked: false });
    const state = [original];
    shoppingItemsReducer(state, { type: "setChecked", itemId: "i1", checked: true });
    expect(original.checked).toBe(false);
  });

  it("ne touche à rien si l'itemId est inconnu", () => {
    const state = [item({ id: "i1", checked: false })];
    const next = shoppingItemsReducer(state, { type: "setChecked", itemId: "zzz", checked: true });
    expect(next[0].checked).toBe(false);
  });
});

describe("shoppingItemsReducer — suppressions et quantité", () => {
  const state = [
    item({ id: "a", checked: true }),
    item({ id: "b" }),
    item({ id: "c", checked: true }),
  ];

  it("retire l'item ciblé", () => {
    const next = shoppingItemsReducer(state, { type: "remove", itemId: "a" });
    expect(next.map((i) => i.id)).toEqual(["b", "c"]);
  });

  it("vide tout", () => {
    expect(shoppingItemsReducer(state, { type: "clear" })).toEqual([]);
  });
});

describe("quantityLabel et usedLabel", () => {
  it.each([
    [0.25, "rouleau", "1 rouleau", "0,25 utilisé"],
    [1.25, "pièce", "2 pièces", "1,25 utilisé"],
    [2, "boîte", "2 boîtes", null],
    // Un cumul flottant ne doit pas faire acheter une pièce de trop.
    [1.0000000002, "pièce", "1 pièce", null],
    [62.5, "g", "62,5 g", null],
    [0.5, "c.à.s", "0,5 c.à.s", null],
    // Unité libre d'avant le jeu fermé : on ignore si elle se vend entière.
    [0.5, "botte", "0,5 botte", null],
    [null, "pièce", "", null],
  ])("%s %s → %s", (quantity, unit, label, used) => {
    expect(quantityLabel(item({ quantity, unit }))).toBe(label);
    expect(usedLabel(item({ quantity, unit }))).toBe(used);
  });
});

it("usedLabel ne dit rien d'un article ajouté à la main", () => {
  expect(usedLabel(item({ source: "MANUAL", quantity: 1.5, unit: "pièce" }))).toBeNull();
});

describe("sortItems", () => {
  it("trie par nom (fr) sans muter l'entrée", () => {
    const input = [item({ id: "a", name: "Œufs" }), item({ id: "b", name: "Ail" })];
    const sorted = sortItems(input);
    expect(sorted.map((i) => i.name)).toEqual(["Ail", "Œufs"]);
    expect(input[0].name).toBe("Œufs");
  });
});

describe("formatListAsText", () => {
  it("liste les articles à acheter, triés, quantités au format français", () => {
    const text = formatListAsText([
      item({ id: "1", name: "Oignon", quantity: 0.5, unit: "pièce" }),
      item({ id: "2", name: "Crème", quantity: 20, unit: "c.à.s" }),
      item({ id: "3", name: "Beurre", checked: true }),
      item({ id: "4", name: "Sel", quantity: null, unit: "pièce", source: "MANUAL" }),
      item({ id: "5", name: "Tomate", quantity: 1.999, unit: "pièce" }),
    ]);

    expect(text).toBe(
      [
        "Courses — 4 articles",
        "",
        "- Crème — 20 c.à.s",
        "- Oignon — 1 pièce",
        "- Sel",
        "- Tomate — 2 pièces",
      ].join("\n"),
    );
  });

  it("dit qu'il n'y a rien à acheter quand tout est coché", () => {
    expect(formatListAsText([item({ checked: true })])).toBe("Courses — rien à acheter");
    expect(formatListAsText([])).toBe("Courses — rien à acheter");
  });
});

describe("groupByAisle", () => {
  const sections = (items: ShoppingListItem[]) =>
    groupByAisle(items, AISLES).map((s) => [s.aisle, s.items.map((i) => i.name), s.remaining]);

  it("suit l'ordre de parcours et range un rayon inconnu avec « Autre »", () => {
    expect(
      sections([
        item({ id: "1", name: "Lait", aisle: "DAIRY" }),
        item({ id: "2", name: "Sel", aisle: null }),
        item({ id: "3", name: "Pommes", aisle: "PRODUCE" }),
        item({ id: "4", name: "Éponge", aisle: "OTHER" }),
      ]),
    ).toEqual([
      ["PRODUCE", ["Pommes"], 1],
      ["DAIRY", ["Lait"], 1],
      ["OTHER", ["Éponge", "Sel"], 2],
    ]);
  });

  it("ne déplace ni article ni rayon quand on coche", () => {
    expect(
      sections([
        item({ id: "1", name: "Ail", aisle: "PRODUCE", checked: true }),
        item({ id: "2", name: "Poireaux", aisle: "PRODUCE", checked: true }),
        item({ id: "3", name: "Lait", aisle: "DAIRY" }),
      ]),
    ).toEqual([
      ["PRODUCE", ["Ail", "Poireaux"], 0],
      ["DAIRY", ["Lait"], 1],
    ]);
  });
});

describe("splitColumns", () => {
  const section = (aisle: "PRODUCE" | "DAIRY" | "OTHER", count: number) => ({
    aisle,
    items: Array.from({ length: count }, (_, i) => item({ id: `${aisle}${i}` })),
    remaining: count,
  });

  it("équilibre les colonnes sans changer l'ordre", () => {
    const columns = splitColumns([section("PRODUCE", 8), section("DAIRY", 8), section("OTHER", 8)], 3);
    expect(columns.map((c) => c.map((s) => s.aisle))).toEqual([["PRODUCE"], ["DAIRY"], ["OTHER"]]);
  });

  it("garde tous les rayons, même moins nombreux que les colonnes", () => {
    expect(splitColumns([section("DAIRY", 1)], 3).flat()).toHaveLength(1);
    expect(splitColumns([], 3)).toEqual([[], [], []]);
  });
});
