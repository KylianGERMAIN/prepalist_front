import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MealSummary } from "@/lib/models";
import { MealsList } from "./meals-list";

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
    submittedAt: null,
    reviewNote: null,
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

  it("invite à créer ou adapter quand « Mes recettes » est vide", () => {
    render(<MealsList meals={[]} isAdmin={false} mine />);

    expect(screen.getByText(/adapte-la/)).toBeInTheDocument();
  });

  it("laisse chacun modifier ses recettes, et l’admin seul le catalogue", () => {
    const edit = () => screen.queryByRole("button", { name: "Modifier" });
    const { rerender } = render(<MealsList meals={[meal()]} isAdmin={false} />);
    openOptions();
    expect(edit()).toBeNull();
    expect(screen.queryByText("Privée")).toBeNull();

    rerender(<MealsList meals={[meal()]} isAdmin />);
    expect(edit()).toBeInTheDocument();

    rerender(<MealsList meals={[meal({ userId: "u1", status: "PRIVATE" })]} isAdmin={false} />);
    expect(edit()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Supprimer" })).toBeInTheDocument();
    expect(screen.getByText("Privée")).toBeInTheDocument();
  });

  it("fige une recette en attente et montre la publication à son auteur", () => {
    const { rerender } = render(
      <MealsList meals={[meal({ userId: "u1", status: "PENDING" })]} isAdmin={false} />,
    );
    openOptions();
    expect(screen.getByText("En attente")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Modifier" })).toBeNull();

    rerender(<MealsList meals={[meal()]} isAdmin={false} mine />);
    expect(screen.getByText("Publiée")).toBeInTheDocument();
  });

  it("montre le motif d’un refus sur la carte", () => {
    render(
      <MealsList
        meals={[meal({ userId: "u1", status: "PRIVATE", reviewNote: "Précise la cuisson." })]}
        isAdmin={false}
      />,
    );
    expect(screen.getByText("Refusée")).toBeInTheDocument();
    expect(screen.getByText("Précise la cuisson.")).toBeInTheDocument();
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
