import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MealSummary } from "@/lib/models";
import { MealsList } from "./meals-table";

vi.mock("./actions", () => ({
  setMealState: vi.fn(),
  deleteMeal: vi.fn(),
}));

import { setMealState } from "./actions";

function meal(overrides: Partial<MealSummary> = {}): MealSummary {
  return {
    id: "m1",
    name: "Chili",
    userId: null,
    status: "PUBLISHED",
    rating: null,
    tags: [],
    ingredientCount: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const openOptions = () => fireEvent.click(screen.getByRole("button", { name: "Options pour Chili" }));

describe("MealsList", () => {
  beforeEach(() => {
    vi.mocked(setMealState).mockReset();
  });

  it("envoie la note choisie", async () => {
    vi.mocked(setMealState).mockResolvedValue({ ok: true });
    render(<MealsList meals={[meal()]} isAdmin={false} />);

    openOptions();
    fireEvent.change(screen.getByRole("combobox", { name: "Note de Chili" }), {
      target: { value: "4" },
    });

    await waitFor(() => expect(setMealState).toHaveBeenCalledWith("m1", { rating: 4 }));
  });

  it("efface la note avec null, pas avec une note par défaut", async () => {
    vi.mocked(setMealState).mockResolvedValue({ ok: true });
    render(<MealsList meals={[meal({ rating: 2 })]} isAdmin={false} />);

    openOptions();
    fireEvent.change(screen.getByRole("combobox", { name: "Note de Chili" }), {
      target: { value: "" },
    });

    await waitFor(() => expect(setMealState).toHaveBeenCalledWith("m1", { rating: null }));
  });

  it("affiche la note avant la réponse du serveur", async () => {
    // La valeur optimiste ne survit pas à la résolution de l'action : sans promesse
    // en attente, React réconcilie sur la prop `meals` et la note revient.
    vi.mocked(setMealState).mockReturnValue(new Promise(() => {}));
    render(<MealsList meals={[meal()]} isAdmin={false} />);
    openOptions();
    const select = screen.getByRole("combobox", { name: "Note de Chili" });

    fireEvent.change(select, { target: { value: "5" } });

    await waitFor(() => expect(select).toHaveValue("5"));
  });

  it("n’invite pas un compte sans droit de création à créer un repas", () => {
    render(<MealsList meals={[]} isAdmin={false} />);

    expect(screen.queryByText(/crée un repas/)).not.toBeInTheDocument();
  });

  it("réserve la modification et la suppression à l’admin", () => {
    const { rerender } = render(<MealsList meals={[meal()]} isAdmin={false} />);
    openOptions();
    expect(screen.queryByRole("button", { name: "Supprimer" })).toBeNull();

    rerender(<MealsList meals={[meal()]} isAdmin />);
    expect(screen.getByRole("button", { name: "Modifier" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Supprimer" })).toBeInTheDocument();
  });

  it("signale un repas sans ingrédient, et lui seul", () => {
    render(
      <MealsList
        meals={[meal({ id: "m1", name: "Porc", ingredientCount: 0 }), meal({ id: "m2", name: "Salade" })]}
        isAdmin={false}
      />,
    );

    expect(screen.getAllByText("À compléter")).toHaveLength(1);
  });
});
