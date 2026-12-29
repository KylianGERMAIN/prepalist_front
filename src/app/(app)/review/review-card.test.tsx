import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PendingMeal } from "@/lib/models";
import { ReviewCard } from "./review-card";

vi.mock("./actions", () => ({
  approveMeal: vi.fn().mockResolvedValue({ ok: true }),
  rejectMeal: vi.fn().mockResolvedValue({ ok: true }),
  approveIngredient: vi.fn().mockResolvedValue({ ok: true }),
  replaceIngredient: vi.fn().mockResolvedValue({ ok: true }),
}));
vi.mock("../meals/actions", () => ({
  getMeal: vi.fn(),
  updateMeal: vi.fn().mockResolvedValue({ ok: true }),
  listTags: vi.fn().mockResolvedValue([]),
}));

import { getMeal, updateMeal } from "../meals/actions";
import { approveIngredient, approveMeal, rejectMeal } from "./actions";

const AT = "2026-12-29T10:00:00.000Z";
const pendingMeal = (owner: string | null): PendingMeal => ({
  id: "m1",
  name: "Dahl",
  userId: "u1",
  status: "PENDING",
  submittedAt: AT,
  reviewNote: null,
  rating: null,
  tags: [],
  ingredientCount: 1,
  createdAt: AT,
  description: "Mijoter.",
  similar: [{ id: "m2", name: "Dhal" }],
  ingredients: [
    {
      id: "mi1",
      ingredientId: "i1",
      ingredient: { id: "i1", name: "Tahini", userId: owner, defaultUnit: null, aisle: null },
      quantity: 1,
      unit: "g",
    },
  ],
});

describe("ReviewCard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("accepte la version affichée et montre les noms proches", async () => {
    render(<ReviewCard meal={pendingMeal(null)} />);
    expect(screen.getByRole("button", { name: "Dhal" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Accepter" }));

    await waitFor(() => expect(approveMeal).toHaveBeenCalledExactlyOnceWith("m1", AT));
  });

  it("bloque l’acceptation tant qu’un ingrédient est inconnu", async () => {
    render(<ReviewCard meal={pendingMeal("u1")} />);
    expect(screen.getByRole("button", { name: "Accepter" })).toBeDisabled();

    fireEvent.change(screen.getByRole("combobox", { name: "Rayon" }), { target: { value: "PANTRY_SAVORY" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));

    await waitFor(() => expect(approveIngredient).toHaveBeenCalledWith("i1", "Tahini", "PANTRY_SAVORY"));
  });

  it("refuse avec un motif", async () => {
    render(<ReviewCard meal={pendingMeal(null)} />);
    fireEvent.click(screen.getByRole("button", { name: "Refuser" }));
    fireEvent.change(screen.getByLabelText(/Motif/), { target: { value: "Trop vague" } });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer le refus" }));

    await waitFor(() => expect(rejectMeal).toHaveBeenCalledWith("m1", AT, "Trop vague"));
  });

  it("corrige sans relire la recette, illisible hors de son auteur", async () => {
    render(<ReviewCard meal={pendingMeal(null)} />);
    fireEvent.click(screen.getByRole("button", { name: "Corriger" }));

    expect(await screen.findByLabelText("Nom")).toHaveValue("Dahl");
    expect(getMeal).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Dahl doux" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() =>
      expect(updateMeal).toHaveBeenCalledWith("m1", expect.objectContaining({ name: "Dahl doux" })),
    );
  });
});
