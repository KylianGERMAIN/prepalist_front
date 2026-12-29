import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MealSummary, Plan } from "@/lib/models";
import { toast } from "sonner";
import { PlanGrid } from "./plan-grid";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock("./meals/actions", () => ({ getMeal: vi.fn(), listTags: vi.fn().mockResolvedValue([]) }));

vi.mock("./planner-actions", () => ({
  assignSlot: vi.fn(),
  setSlotAway: vi.fn(),
  moveSlot: vi.fn(),
  suggestMeal: vi.fn(),
  searchMeals: vi.fn(),
  generatePlan: vi.fn(),
  clearPlan: vi.fn(),
}));

import { assignSlot, moveSlot, searchMeals, setSlotAway, suggestMeal } from "./planner-actions";

const CARBO = { id: "m1", name: "Pâtes carbo", tags: [] } as unknown as MealSummary;

function planOfDays(dayCount: number): Plan {
  const slots = Array.from({ length: dayCount }, (_, dayIndex) =>
    (["LUNCH", "DINNER"] as const).map((slot) => ({
      id: `${dayIndex}-${slot}`,
      dayIndex,
      slot,
      mealId: null,
      meal: null,
      servings: 1,
      away: false,
    })),
  ).flat();
  return { id: "p1", startDate: "2026-09-30", dayCount, slots } as unknown as Plan;
}

const day = (name: string) => screen.getByRole("region", { name });
const panel = () => screen.getByRole("region", { name: "Repas sélectionné" });

describe("PlanGrid — aussi pour le créneau suivant", () => {
  // React 19 regroupe les transitions asynchrones en cours : une action jamais
  // résolue retiendrait le retour optimiste des tests suivants.
  let settle: () => void;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(searchMeals).mockResolvedValue([CARBO]);
    const pending = new Promise<{ ok: true }>((resolve) => {
      settle = () => resolve({ ok: true });
    });
    vi.mocked(assignSlot).mockReturnValue(pending);
    vi.mocked(setSlotAway).mockReturnValue(pending);
    vi.mocked(moveSlot).mockReturnValue(pending);
  });

  afterEach(() => settle());

  it("affiche le repas sur les deux cartes avant la réponse du serveur", async () => {
    const user = userEvent.setup();
    render(<PlanGrid plan={planOfDays(2)} todayIndex={null} />);

    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    await user.click(await screen.findByRole("combobox"));
    await user.type(screen.getByPlaceholderText("Rechercher un repas…"), "carbo");
    await user.click(await screen.findByRole("option", { name: "Pâtes carbo" }));
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(assignSlot).toHaveBeenCalledWith("0-LUNCH", "m1", 1, true);
    const wednesday = day("mercredi");
    expect(within(wednesday).getAllByText("Pâtes carbo")).toHaveLength(2);
  });

  it("revient à l'état serveur et prévient si l'enregistrement échoue", async () => {
    vi.mocked(assignSlot).mockResolvedValue({ ok: false, error: "Créneau introuvable" });
    const user = userEvent.setup();
    render(<PlanGrid plan={planOfDays(2)} todayIndex={null} />);

    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    await user.click(await screen.findByRole("combobox"));
    await user.type(screen.getByPlaceholderText("Rechercher un repas…"), "carbo");
    await user.click(await screen.findByRole("option", { name: "Pâtes carbo" }));
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Créneau introuvable"));
    await waitFor(() => expect(screen.queryAllByText("Pâtes carbo")).toHaveLength(0));
  });

  it("affiche « Dehors » sur les deux cartes avant la réponse du serveur", async () => {
    const user = userEvent.setup();
    render(<PlanGrid plan={planOfDays(2)} todayIndex={null} />);

    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    await user.click(await screen.findByRole("button", { name: "Je mange dehors" }));

    expect(setSlotAway).toHaveBeenCalledWith("0-LUNCH", true);
    const wednesday = day("mercredi");
    expect(within(wednesday).getAllByText("Dehors")).toHaveLength(2);
  });

  function planWithCarbo(): Plan {
    const plan = planOfDays(2);
    const lunch = plan.slots.find((x) => x.id === "0-LUNCH");
    if (lunch) Object.assign(lunch, { mealId: CARBO.id, meal: CARBO, servings: 2 });
    return plan;
  }

  it("déplace un repas en choisissant sa destination, avant la réponse du serveur", async () => {
    const user = userEvent.setup();
    render(<PlanGrid plan={planWithCarbo()} todayIndex={null} />);

    await user.click(screen.getByRole("button", { name: "Plus d’options" }));
    await user.click(screen.getByRole("button", { name: "Déplacer" }));
    expect(moveSlot).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "jeudi soir : rien de prévu" }));

    expect(moveSlot).toHaveBeenCalledWith("0-LUNCH", "1-DINNER");
    expect(within(day("jeudi")).getByText("Pâtes carbo")).toBeInTheDocument();
    expect(within(day("mercredi")).queryByText("Pâtes carbo")).not.toBeInTheDocument();
    expect(panel()).toHaveTextContent("Jeudi soirPâtes carbo");
  });

  it("renonce au déplacement avec Échap", async () => {
    const user = userEvent.setup();
    render(<PlanGrid plan={planWithCarbo()} todayIndex={null} />);

    await user.click(screen.getByRole("button", { name: "Plus d’options" }));
    await user.click(screen.getByRole("button", { name: "Déplacer" }));
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "jeudi soir : rien de prévu" }));

    expect(moveSlot).not.toHaveBeenCalled();
    expect(panel()).toHaveTextContent("Rien de prévu");
  });

  async function openOptions() {
    const user = userEvent.setup();
    render(<PlanGrid plan={planWithCarbo()} todayIndex={null} />);
    await user.click(screen.getByRole("button", { name: "Plus d’options" }));
    return user;
  }
  const plus = () => screen.getByRole("button", { name: "Une portion de plus" });
  const minus = () => screen.getByRole("button", { name: "Une portion de moins" });

  it("n'envoie que la dernière valeur des portions", async () => {
    const user = await openOptions();
    await user.click(plus());
    await user.click(plus());

    expect(within(panel()).getAllByText(/4 portions/)).not.toHaveLength(0);
    expect(assignSlot).not.toHaveBeenCalled();
    await waitFor(() => expect(assignSlot).toHaveBeenCalledExactlyOnceWith("0-LUNCH", "m1", 4));
  });

  it("n'envoie rien si les portions reviennent au départ", async () => {
    const user = await openOptions();
    await user.click(minus());
    await user.click(plus());
    // Changer de créneau envoie ce qui est en attente.
    await user.click(screen.getByRole("button", { name: "jeudi soir : rien de prévu" }));

    expect(assignSlot).not.toHaveBeenCalled();
  });

  it("garde les portions réglées juste avant de changer de créneau ou de page", async () => {
    const user = await openOptions();
    await user.click(plus());
    await user.click(screen.getByRole("button", { name: "jeudi soir : rien de prévu" }));
    expect(assignSlot).toHaveBeenCalledExactlyOnceWith("0-LUNCH", "m1", 3);

    cleanup();
    vi.mocked(assignSlot).mockClear();
    const again = await openOptions();
    await again.click(plus());
    cleanup();
    expect(assignSlot).toHaveBeenCalledExactlyOnceWith("0-LUNCH", "m1", 3);
  });

  it("n'envoie pas les portions d'un repas retiré dans la foulée", async () => {
    const user = await openOptions();
    await user.click(plus());
    await user.click(screen.getByRole("button", { name: "Retirer" }));

    expect(assignSlot).toHaveBeenCalledExactlyOnceWith("0-LUNCH", null);
  });

  it("bloque les portions pendant qu'une autre idée est tirée", async () => {
    vi.mocked(suggestMeal).mockReturnValue(new Promise((resolve) => {
      const previous = settle;
      settle = () => {
        previous();
        resolve({ ok: true, mealName: "Wraps" });
      };
    }));
    const user = await openOptions();
    await user.click(screen.getByRole("button", { name: "Autre idée" }));

    expect(plus()).toBeDisabled();
  });

  it("quitte le mode déplacement dès qu'un autre geste est fait", async () => {
    vi.mocked(suggestMeal).mockResolvedValue({ ok: true, mealName: "Wraps" });
    const user = await openOptions();
    await user.click(screen.getByRole("button", { name: "Déplacer" }));
    await user.click(screen.getByRole("button", { name: "Autre idée" }));
    await user.click(screen.getByRole("button", { name: "jeudi soir : rien de prévu" }));

    expect(moveSlot).not.toHaveBeenCalled();
  });

  it("quitte le mode déplacement quand on glisse un repas", async () => {
    const user = await openOptions();
    await user.click(screen.getByRole("button", { name: "Déplacer" }));
    screen.getByRole("button", { name: "Déplacer mercredi midi (Pâtes carbo)" }).focus();
    await user.keyboard(" ");

    await waitFor(() => expect(screen.getByRole("button", { name: "Déplacer" })).toHaveAttribute("aria-pressed", "false"));
  });

  it("réserve la poignée de glisser aux créneaux remplis", () => {
    render(<PlanGrid plan={planWithCarbo()} todayIndex={null} />);

    expect(screen.getByRole("button", { name: "Déplacer mercredi midi (Pâtes carbo)" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Déplacer jeudi/ })).not.toBeInTheDocument();
  });
});

describe("PlanGrid — repas sélectionné", () => {
  it("s'ouvre sur le prochain repas et mène au mode cuisine avec ses portions", () => {
    const plan = planOfDays(2);
    plan.slots[3] = { ...plan.slots[3], mealId: "m1", meal: CARBO, servings: 2 };
    render(<PlanGrid plan={plan} todayIndex={0} upcoming={{ dayIndex: 1, slot: "DINNER" }} />);

    expect(panel()).toHaveTextContent("Demain soirPâtes carbo");
    expect(screen.getByRole("link", { name: "Cuisiner Pâtes carbo" })).toHaveAttribute(
      "href",
      "/meals/m1/cook?servings=2",
    );
  });

  it("laisse choisir un repas sur un créneau rempli, vide ou « dehors »", async () => {
    const plan = planOfDays(2);
    plan.slots[2] = { ...plan.slots[2], away: true };
    plan.slots[0] = { ...plan.slots[0], mealId: "m1", meal: CARBO };
    const user = userEvent.setup();
    render(<PlanGrid plan={plan} todayIndex={null} />);

    expect(screen.getByRole("button", { name: "Choisir" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "mercredi soir : rien de prévu" }));
    await user.click(screen.getByRole("button", { name: "Choisir un repas" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("Mercredi soir");
    await user.click(screen.getByRole("button", { name: "Fermer" }));

    await user.click(screen.getByRole("button", { name: "jeudi midi : Dehors" }));
    expect(screen.getByRole("button", { name: "Choisir" })).toBeInTheDocument();
  });

  it("revient au prochain repas quand la semaine est redatée", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<PlanGrid plan={planOfDays(2)} todayIndex={null} />);
    await user.click(screen.getByRole("button", { name: "jeudi soir : rien de prévu" }));
    rerender(
      <PlanGrid
        plan={{ ...planOfDays(2), startDate: "2026-10-07" }}
        todayIndex={0}
        upcoming={{ dayIndex: 0, slot: "DINNER" }}
      />,
    );

    expect(panel()).toHaveTextContent("Ce soir");
  });

  it("montre les portions sur la carte dès qu'il y en a plusieurs", () => {
    const plan = planOfDays(1);
    plan.slots[0] = { ...plan.slots[0], mealId: "m1", meal: CARBO, servings: 4 };
    render(<PlanGrid plan={plan} todayIndex={null} />);

    expect(screen.getByRole("button", { name: "mercredi midi : Pâtes carbo, 4 portions" })).toHaveTextContent("4 portions");
  });

  it("signale un repas sans ingrédient", () => {
    const plan = planOfDays(1);
    plan.slots[0] = { ...plan.slots[0], mealId: "m1", meal: { ...CARBO, ingredientCount: 0 } };
    render(<PlanGrid plan={plan} todayIndex={null} />);

    expect(screen.getByRole("button", { name: /Pâtes carbo, ingrédients à compléter/ })).toBeInTheDocument();
  });
});

describe("PlanGrid — autre idée", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(suggestMeal).mockResolvedValue({ ok: true, mealName: "Wraps" });
    vi.mocked(assignSlot).mockResolvedValue({ ok: true });
    vi.mocked(setSlotAway).mockResolvedValue({ ok: true });
  });

  const undo = async () => {
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Nouvelle idée : Wraps", expect.anything()),
    );
    const { action } = vi.mocked(toast.success).mock.calls[0][1] as unknown as {
      action: { onClick: () => void };
    };
    action.onClick();
  };

  it("annule en remettant le repas et ses portions", async () => {
    const plan = planOfDays(1);
    plan.slots[0] = { ...plan.slots[0], mealId: "m1", meal: CARBO, servings: 3 };
    const user = userEvent.setup();
    render(<PlanGrid plan={plan} todayIndex={null} />);

    await user.click(screen.getByRole("button", { name: "Autre idée" }));
    expect(suggestMeal).toHaveBeenCalledWith("0-LUNCH");
    await undo();

    await waitFor(() => expect(assignSlot).toHaveBeenCalledWith("0-LUNCH", "m1", 3));
  });

  it("annule en remettant le créneau vide ou « dehors »", async () => {
    const plan = planOfDays(1);
    plan.slots[0] = { ...plan.slots[0], away: true };
    const user = userEvent.setup();
    render(<PlanGrid plan={plan} todayIndex={null} />);

    await user.click(screen.getByRole("button", { name: "Trouver une idée" }));
    await undo();
    await waitFor(() => expect(setSlotAway).toHaveBeenCalledWith("0-LUNCH", false));

    vi.mocked(toast.success).mockClear();
    await user.click(screen.getByRole("button", { name: "mercredi soir : rien de prévu" }));
    await user.click(screen.getByRole("button", { name: "Trouver une idée" }));
    await undo();
    await waitFor(() => expect(assignSlot).toHaveBeenCalledWith("0-DINNER", null));
  });
});
