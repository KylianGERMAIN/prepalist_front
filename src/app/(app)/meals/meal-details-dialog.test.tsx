import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Meal } from "@/lib/models";
import { MealDetailsDialog } from "./meal-details-dialog";

vi.mock("./actions", () => ({ getMeal: vi.fn(), copyMeal: vi.fn(), submitMeal: vi.fn(), withdrawMeal: vi.fn() }));

import { copyMeal, getMeal, submitMeal } from "./actions";

const MEAL = {
  id: "m1",
  userId: null,
  name: "Porc à la crème",
  tags: ["hiver"],
  description: "Saisir le porc.\n<script>alert(1)</script>",
  ingredients: [
    { id: "mi1", ingredientId: "i1", ingredient: { id: "i1", name: "Crème" }, quantity: 2, unit: "c.à.s" },
  ],
} as unknown as Meal;

describe("MealDetailsDialog", () => {
  it("affiche ingrédients et description, sans interpréter le HTML", async () => {
    vi.mocked(getMeal).mockResolvedValue(MEAL);
    const user = userEvent.setup();
    render(<MealDetailsDialog mealId="m1" trigger={<button type="button">Ouvrir</button>} />);

    await user.click(screen.getByRole("button", { name: "Ouvrir" }));

    expect(await screen.findByRole("heading", { name: "Porc à la crème" })).toBeInTheDocument();
    expect(screen.getByText("Crème")).toBeInTheDocument();
    expect(screen.getByText(/<script>alert\(1\)<\/script>/)).toBeInTheDocument();
    expect(document.querySelector("script")).toBeNull();
  });

  it("copie une recette du catalogue, puis mène à la copie", async () => {
    vi.mocked(getMeal).mockResolvedValue(MEAL);
    vi.mocked(copyMeal).mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<MealDetailsDialog mealId="m1" trigger={<button type="button">Ouvrir</button>} />);
    await user.click(screen.getByRole("button", { name: "Ouvrir" }));

    await user.click(await screen.findByRole("button", { name: "Adapter chez moi" }));

    expect(copyMeal).toHaveBeenCalledExactlyOnceWith("m1");
    expect(await screen.findByRole("link", { name: "Voir mes recettes" })).toHaveAttribute(
      "href",
      "/meals?mine=true",
    );
  });

  it("ne propose pas d’adapter sa propre recette", async () => {
    vi.mocked(getMeal).mockResolvedValue({ ...MEAL, userId: "u1" });
    const user = userEvent.setup();
    render(<MealDetailsDialog mealId="m1" trigger={<button type="button">Ouvrir</button>} />);
    await user.click(screen.getByRole("button", { name: "Ouvrir" }));

    expect(await screen.findByRole("link", { name: "Cuisiner" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Adapter chez moi" })).toBeNull();
  });

  it("propose sa recette refusée, puis permet de la retirer", async () => {
    const own = { ...MEAL, userId: "u1", status: "PRIVATE" as const, reviewNote: "Précise la cuisson." };
    vi.mocked(getMeal).mockResolvedValue(own);
    vi.mocked(submitMeal).mockResolvedValue({ ok: true, meal: { ...own, status: "PENDING", reviewNote: null } });
    const user = userEvent.setup();
    render(<MealDetailsDialog mealId="m1" trigger={<button type="button">Ouvrir</button>} />);
    await user.click(screen.getByRole("button", { name: "Ouvrir" }));
    expect(await screen.findByText("Refusée")).toBeInTheDocument();
    expect(screen.getByText("Précise la cuisson.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Proposer à tous" }));

    expect(submitMeal).toHaveBeenCalledExactlyOnceWith("m1");
    expect(await screen.findByText("En attente")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retirer" })).toBeInTheDocument();
  });

  it("signale un repas introuvable", async () => {
    vi.mocked(getMeal).mockResolvedValue(null);
    const user = userEvent.setup();
    render(<MealDetailsDialog mealId="zz" trigger={<button type="button">Ouvrir</button>} />);

    await user.click(screen.getByRole("button", { name: "Ouvrir" }));

    expect(await screen.findByText("Repas introuvable.")).toBeInTheDocument();
  });

  it("ignore une réponse arrivée après une ouverture plus récente", async () => {
    let answerFirst: (meal: Meal | null) => void = () => {};
    vi.mocked(getMeal)
      .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
      .mockResolvedValueOnce({ ...MEAL, id: "m2", name: "Wraps" } as Meal);
    const user = userEvent.setup();
    const { rerender } = render(
      <MealDetailsDialog mealId="m1" trigger={<button type="button">Ouvrir</button>} />,
    );
    await user.click(screen.getByRole("button", { name: "Ouvrir" }));
    await user.keyboard("{Escape}");

    rerender(<MealDetailsDialog mealId="m2" trigger={<button type="button">Ouvrir</button>} />);
    await user.click(screen.getByRole("button", { name: "Ouvrir" }));
    expect(await screen.findByRole("heading", { name: "Wraps" })).toBeInTheDocument();

    answerFirst(null);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByRole("heading", { name: "Wraps" })).toBeInTheDocument();
    expect(screen.queryByText("Repas introuvable.")).not.toBeInTheDocument();
  });
});
