import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Meal } from "@/lib/models";
import { CookView } from "./cook-view";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ back: vi.fn() }) }));
vi.mock("../../actions", () => ({ setMealState: vi.fn() }));

import { toast } from "sonner";
import { setMealState } from "../../actions";

const MEAL: Meal = {
  id: "m1",
  name: "Quiche",
  userId: null,
  status: "PUBLISHED",
  tags: ["tarte"],
  rating: null,
  ingredientCount: 1,
  createdAt: "2026-12-09T00:00:00Z",
  description: "La classique.\n\n1. Étale la pâte.\n2. Enfourne.",
  ingredients: [
    {
      id: "mi1",
      ingredientId: "i1",
      ingredient: { id: "i1", name: "Pâte brisée", defaultUnit: "rouleau", aisle: "DAIRY" },
      quantity: 0.25,
      unit: "rouleau",
    },
  ],
};

const renderCook = (servings = 2) =>
  render(<CookView meal={MEAL} initialServings={servings} maxServings={20} />);

describe("CookView", () => {
  beforeEach(() => vi.clearAllMocks());

  it("multiplie les quantités par les portions, et suit le réglage", async () => {
    const user = userEvent.setup();
    renderCook();
    expect(screen.getByText("0,5 rouleau")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Une portion de plus" }));

    expect(screen.getByText("0,75 rouleau")).toBeInTheDocument();
    expect(screen.getByText("3 portions")).toBeInTheDocument();
  });

  it("ne descend pas sous une portion", () => {
    renderCook(1);
    expect(screen.getByRole("button", { name: "Une portion de moins" })).toBeDisabled();
  });

  it("propose chaque étape à cocher", async () => {
    const user = userEvent.setup();
    renderCook();
    const step = screen.getByRole("checkbox", { name: /Étale la pâte/ });
    await user.click(step);
    expect(step).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /Enfourne/ })).not.toBeChecked();
  });

  it("enregistre la note, et la remet si le serveur refuse", async () => {
    vi.mocked(setMealState).mockResolvedValue({ ok: false, error: "Refusé" });
    const user = userEvent.setup();
    renderCook();

    await user.click(screen.getByRole("button", { name: "4 sur 5" }));

    expect(setMealState).toHaveBeenCalledWith("m1", { rating: 4 });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Refusé"));
    expect(screen.getByRole("button", { name: "4 sur 5" })).toHaveAttribute("aria-pressed", "false");
  });
});
