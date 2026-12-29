import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ShoppingListItem } from "@/lib/models";
import { AISLES } from "@/lib/aisles";
import { ShoppingListView } from "./shopping-list-view";

vi.mock("./shopping-list-actions", () => ({
  toggleChecked: vi.fn(),
  deleteItem: vi.fn(),
  clearList: vi.fn(),
  addManualItem: vi.fn(),
  updateItem: vi.fn(),
  updateIngredientAisle: vi.fn(),
  syncShoppingList: vi.fn(),
}));

vi.mock("@/hooks/use-wake-lock", () => ({ useWakeLock: vi.fn() }));

import { useWakeLock } from "@/hooks/use-wake-lock";
import { deleteItem, toggleChecked } from "./shopping-list-actions";

const pending = () => new Promise<never>(() => {});

const progress = () =>
  screen.getByText((_, el) => el?.tagName === "P" && /^\d+ sur \d+$/.test(el.textContent ?? ""));

function item(overrides: Partial<ShoppingListItem> = {}): ShoppingListItem {
  return {
    id: "1",
    source: "DERIVED",
    ingredientId: "i1",
    name: "Beurre",
    unit: "g",
    quantity: 250,
    checked: false,
    aisle: null,
    ...overrides,
  };
}

describe("ShoppingListView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("compte les articles cochés", () => {
    render(
      <ShoppingListView aisleOrder={AISLES}
        items={[item(), item({ id: "2", name: "Crème", checked: true })]}
      />,
    );

    expect(progress()).toHaveTextContent("1 sur 2");
  });

  it("coche l'article avant la réponse du serveur", async () => {
    // La valeur optimiste ne survit pas à la résolution de l'action : sans promesse
    // en attente, React réconcilie sur la prop `items` et la case se décoche.
    vi.mocked(toggleChecked).mockReturnValue(new Promise(() => {}));
    render(<ShoppingListView aisleOrder={AISLES} items={[item()]} />);
    const checkbox = screen.getByRole("checkbox");

    fireEvent.click(checkbox);

    await waitFor(() => expect(checkbox).toBeChecked());
    expect(progress()).toHaveTextContent("1 sur 1");
    expect(toggleChecked).toHaveBeenCalledWith("1", true);
  });

  it.each([
    [true, false, true],
    [true, true, false],
    [false, false, false],
  ])("garde l'écran allumé : tactile %s, tout coché %s → %s", (coarse, checked, awake) => {
    vi.stubGlobal("matchMedia", () => ({ matches: coarse }));
    render(<ShoppingListView aisleOrder={AISLES} items={[item({ checked })]} />);
    vi.unstubAllGlobals();

    expect(useWakeLock).toHaveBeenLastCalledWith(awake);
  });

  it("invite à remplir une liste vide", () => {
    render(<ShoppingListView aisleOrder={AISLES} items={[]} />);

    expect(screen.getByText(/Liste vide/)).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("supprime un article depuis ses options, avant la réponse du serveur", async () => {
    vi.mocked(deleteItem).mockReturnValue(pending());
    const user = userEvent.setup();
    render(<ShoppingListView aisleOrder={AISLES} items={[item(), item({ id: "2", name: "Crème" })]} />);

    await user.click(screen.getByRole("button", { name: "Modifier Beurre" }));
    await user.click(await screen.findByRole("button", { name: "Supprimer" }));

    expect(deleteItem).toHaveBeenCalledWith("1");
    await waitFor(() => expect(screen.queryByText("Beurre")).not.toBeInTheDocument());
    expect(screen.getByText("Crème")).toBeInTheDocument();
  });

  it("range les articles par rayon et replie un rayon terminé", () => {
    render(
      <ShoppingListView
        aisleOrder={AISLES}
        items={[
          item({ id: "1", name: "Lait", aisle: "DAIRY" }),
          item({ id: "2", name: "Pommes", aisle: "PRODUCE", checked: true }),
        ]}
      />,
    );

    const headers = [...document.querySelectorAll("summary")];
    expect(headers.map((el) => el.textContent)).toEqual(["Fruits et légumesTerminé", "Crèmerie1 à acheter"]);
    expect(headers.map((el) => el.closest("details")?.open)).toEqual([false, true]);
  });

  it("garde la saisie en cours quand un article arrivé d'ailleurs change les colonnes", async () => {
    const many = (aisle: (typeof AISLES)[number], count: number) =>
      Array.from({ length: count }, (_, i) => item({ id: `${aisle}${i}`, name: `${aisle} ${i}`, aisle }));
    const items = [...many("PRODUCE", 3), ...many("BAKERY", 2), ...many("DAIRY", 3), ...many("OTHER", 6)];
    const user = userEvent.setup();
    const { rerender } = render(<ShoppingListView aisleOrder={AISLES} items={items} />);
    const firstOfColumn = () =>
      document.getElementById("aisle-BAKERY")?.closest("details")?.parentElement?.querySelector("summary")?.id;
    expect(firstOfColumn()).toBe("aisle-PRODUCE");

    await user.click(screen.getByRole("button", { name: "Modifier BAKERY 0" }));
    await user.type(within(await screen.findByRole("dialog")).getByLabelText("Nom"), " complet");
    rerender(
      <ShoppingListView aisleOrder={AISLES} items={[...items, item({ id: "new", name: "Kiwi", aisle: "PRODUCE" })]} />,
    );

    expect(firstOfColumn()).toBe("aisle-BAKERY");
    expect(within(screen.getByRole("dialog")).getByLabelText("Nom")).toHaveValue("BAKERY 0 complet");
  });

  it("porte le focus sur l'en-tête d'un rayon qui vient de se replier", async () => {
    vi.mocked(toggleChecked).mockReturnValue(pending());
    const user = userEvent.setup();
    render(<ShoppingListView aisleOrder={AISLES} items={[item({ aisle: "DAIRY" })]} />);

    await user.click(screen.getByRole("checkbox"));

    await waitFor(() => expect(document.getElementById("aisle-DAIRY")).toHaveFocus());
  });
});
