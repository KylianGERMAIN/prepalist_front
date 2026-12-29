import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MealSummary, PlanSlot } from "@/lib/models";
import { AssignDialog, type NextSlotInfo } from "./assign-dialog";

vi.mock("./meals/actions", () => ({ getMeal: vi.fn(), listTags: vi.fn().mockResolvedValue([]) }));

import { getMeal, listTags } from "./meals/actions";

vi.mock("./planner-actions", () => ({
  assignSlot: vi.fn(),
  searchMeals: vi.fn(),
  createQuickMeal: vi.fn(),
}));

import { createQuickMeal, searchMeals } from "./planner-actions";

const CARBO = { id: "m1", name: "Pâtes carbo", tags: [] } as unknown as MealSummary;

const EMPTY_SLOT = {
  id: "s1",
  dayIndex: 0,
  slot: "LUNCH",
  mealId: null,
  meal: null,
  servings: 2,
  away: false,
} as unknown as PlanSlot;

const NEXT: NextSlotInfo = { label: "mercredi soir", occupant: null, away: false };

function renderDialog(next: NextSlotInfo | null = NEXT, canCreateMeals = false) {
  const onAssign = vi.fn();
  render(
    <AssignDialog when="Ce midi"
      slot={EMPTY_SLOT}
      next={next ?? undefined}
      canCreateMeals={canCreateMeals}
      onAssign={onAssign}
      onAway={vi.fn()}
      trigger={<button>Choisir un repas</button>}
    />,
  );
  return onAssign;
}

async function openDialogAndPick(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
  await user.click(await screen.findByRole("combobox"));
  await user.type(screen.getByPlaceholderText("Rechercher un repas…"), "carbo");
  await screen.findByRole("option", { name: "Pâtes carbo" });
  await user.keyboard("{Enter}");
}

describe("AssignDialog", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(searchMeals).mockResolvedValue([CARBO]);
  });

  it("enregistre avec Entrée pour choisir puis Entrée pour valider", async () => {
    const user = userEvent.setup();
    const onAssign = renderDialog();
    await openDialogAndPick(user);

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Enregistrer" })).toHaveFocus(),
    );
    await user.keyboard("{Enter}");

    expect(onAssign).toHaveBeenCalledTimes(1);
    expect(onAssign).toHaveBeenCalledWith(EMPTY_SLOT, CARBO, 2, true);
  });

  it("enregistre les portions choisies", async () => {
    const user = userEvent.setup();
    const onAssign = renderDialog();
    await openDialogAndPick(user);

    await user.click(screen.getByRole("button", { name: "Une portion de plus" }));
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(onAssign).toHaveBeenCalledWith(EMPTY_SLOT, CARBO, EMPTY_SLOT.servings + 1, true);
  });

  it("rend le focus au déclencheur quand on ferme la liste avec Échap", async () => {
    const user = userEvent.setup();
    const onAssign = renderDialog();
    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    const trigger = await screen.findByRole("combobox");
    await user.click(trigger);
    await screen.findByPlaceholderText("Rechercher un repas…");

    await user.keyboard("{Escape}");

    await waitFor(() => expect(trigger).toHaveFocus());
    expect(onAssign).not.toHaveBeenCalled();
  });

  it("annonce le créneau suivant et le repas qu’il remplacerait", async () => {
    const user = userEvent.setup();
    renderDialog({ label: "mercredi soir", occupant: { id: "m2", name: "Wraps" }, away: false });
    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));

    const option = await screen.findByRole("checkbox", { name: /Aussi mercredi soir/ });
    expect(option).toBeChecked();
    expect(option).toHaveAccessibleName(/remplace Wraps/);
  });

  it("mémorise le choix d’une ouverture à l’autre", async () => {
    const user = userEvent.setup();
    const onAssign = renderDialog();
    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    await user.click(await screen.findByRole("checkbox", { name: /Aussi mercredi/ }));
    await user.keyboard("{Escape}");

    await openDialogAndPick(user);
    expect(screen.getByRole("checkbox", { name: /Aussi mercredi/ })).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(onAssign).toHaveBeenCalledWith(EMPTY_SLOT, CARBO, 2, false);
  });

  it("désactive l’option sur le dernier créneau du plan", async () => {
    const user = userEvent.setup();
    const onAssign = renderDialog(null);
    await openDialogAndPick(user);

    expect(screen.getByRole("checkbox", { name: /Dernier créneau/ })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));
    expect(onAssign).toHaveBeenCalledWith(EMPTY_SLOT, CARBO, 2, false);
  });

  it("ouvre la fiche du repas choisi par-dessus la modale", async () => {
    vi.mocked(getMeal).mockResolvedValue({
      ...CARBO,
      ingredients: [],
      description: "Ne pas cuire la crème.",
    } as never);
    const user = userEvent.setup();
    renderDialog();
    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    expect(screen.queryByRole("button", { name: "Voir la fiche" })).not.toBeInTheDocument();

    await openDialogAndPickAgain(user);
    await user.click(screen.getByRole("button", { name: "Voir la fiche" }));

    expect(await screen.findByText("Ne pas cuire la crème.")).toBeInTheDocument();
    expect(getMeal).toHaveBeenCalledWith("m1");

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByText("Ne pas cuire la crème.")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeInTheDocument();
  });
});

describe("AssignDialog — création rapide", () => {
  beforeEach(() => {
    vi.mocked(searchMeals).mockResolvedValue([]);
  });

  async function search(user: ReturnType<typeof userEvent.setup>, text: string) {
    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    await user.click(await screen.findByRole("combobox"));
    await user.type(screen.getByPlaceholderText("Rechercher un repas…"), text);
  }

  it("crée le repas par son nom et le sélectionne", async () => {
    const PORC = { id: "m9", name: "Porc à la crème", tags: [], ingredientCount: 0 } as unknown as MealSummary;
    vi.mocked(createQuickMeal).mockResolvedValue({ ok: true, meal: PORC });
    const user = userEvent.setup();
    const onAssign = renderDialog(NEXT, true);
    await search(user, "Porc à la crème");

    await user.click(await screen.findByRole("option", { name: "Créer « Porc à la crème »" }));
    await user.click(await screen.findByRole("button", { name: "Enregistrer" }));

    expect(createQuickMeal).toHaveBeenCalledWith("Porc à la crème");
    expect(onAssign).toHaveBeenCalledWith(EMPTY_SLOT, PORC, 2, true);
  });

  it("ne propose pas la création quand le nom existe déjà", async () => {
    vi.mocked(searchMeals).mockResolvedValue([CARBO]);
    const user = userEvent.setup();
    renderDialog(NEXT, true);
    await search(user, "pâtes carbo");

    await screen.findByRole("option", { name: "Pâtes carbo" });
    expect(screen.queryByRole("option", { name: /Créer/ })).not.toBeInTheDocument();
  });

  it("ne propose pas la création à un compte non admin", async () => {
    const user = userEvent.setup();
    renderDialog(NEXT, false);
    await search(user, "Porc");

    expect(await screen.findByText("Aucun repas.")).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Créer/ })).not.toBeInTheDocument();
  });
});

async function openDialogAndPickAgain(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("combobox"));
  await user.type(screen.getByPlaceholderText("Rechercher un repas…"), "carbo");
  await screen.findByRole("option", { name: "Pâtes carbo" });
  await user.keyboard("{Enter}");
}

describe("AssignDialog — dehors", () => {
  it("marque le créneau dehors depuis la modale, et le reporte si l'option est cochée", async () => {
    const onAway = vi.fn();
    const user = userEvent.setup();
    render(<AssignDialog when="Ce midi" slot={EMPTY_SLOT} next={NEXT} onAssign={vi.fn()} onAway={onAway}
      trigger={<button>Choisir un repas</button>} />);

    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    await user.click(await screen.findByRole("button", { name: "Je mange dehors" }));

    expect(onAway).toHaveBeenCalledWith(EMPTY_SLOT, true);
  });
});

describe("AssignDialog — filtre par tag", () => {
  it("cherche dans le tag choisi, et le retire au second clic", async () => {
    vi.mocked(listTags).mockResolvedValue([{ name: "rapide", count: 50 }]);
    vi.mocked(searchMeals).mockResolvedValue([CARBO]);
    const user = userEvent.setup();
    renderDialog(NEXT, true);
    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    await user.click(await screen.findByRole("combobox"));

    const tag = await screen.findByRole("button", { name: "rapide" });
    await user.click(tag);
    await waitFor(() => expect(searchMeals).toHaveBeenLastCalledWith("", "rapide"));
    expect(tag).toHaveAttribute("aria-pressed", "true");

    await user.click(tag);
    await waitFor(() => expect(searchMeals).toHaveBeenLastCalledWith("", undefined));
  });
});

describe("AssignDialog — validation au clavier", () => {
  it("met le focus sur Enregistrer quand un repas est déjà choisi", async () => {
    const user = userEvent.setup();
    render(<AssignDialog when="Ce midi" slot={{ ...EMPTY_SLOT, mealId: "m1", meal: CARBO }} next={NEXT}
      onAssign={vi.fn()} onAway={vi.fn()} trigger={<button>Choisir un repas</button>} />);
    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Enregistrer" })).toHaveFocus());
  });
});

describe("AssignDialog — création après un filtre", () => {
  it("ne propose pas de créer tant que la recherche sans tag n'a pas répondu", async () => {
    vi.mocked(listTags).mockResolvedValue([{ name: "rapide", count: 50 }]);
    vi.mocked(searchMeals).mockResolvedValue([]);
    const user = userEvent.setup();
    renderDialog(NEXT, true);
    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    await user.click(await screen.findByRole("combobox"));
    const tag = await screen.findByRole("button", { name: "rapide" });
    await user.click(tag);
    await user.type(screen.getByPlaceholderText("Rechercher un repas…"), "Quiche");
    await waitFor(() => expect(searchMeals).toHaveBeenLastCalledWith("Quiche", "rapide"));
    await screen.findByText(/^Aucun/);

    vi.mocked(searchMeals).mockReturnValue(new Promise(() => {}));
    await user.click(tag);
    await waitFor(() => expect(searchMeals).toHaveBeenLastCalledWith("Quiche", undefined));
    expect(screen.queryByRole("option", { name: /Créer/ })).not.toBeInTheDocument();
  });
});
