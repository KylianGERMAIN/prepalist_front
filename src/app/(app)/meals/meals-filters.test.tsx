import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MealsFilters } from "./meals-filters";

const replace = vi.fn();
let query = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(query),
}));

const TAGS = [{ name: "rapide", count: 3 }];
const input = () => screen.getByRole("searchbox");
const type = (value: string) => fireEvent.change(input(), { target: { value } });

describe("MealsFilters", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    replace.mockClear();
    query = "tag=rapide";
  });
  afterEach(() => vi.useRealTimers());

  it("cherche une seule fois après la frappe, en gardant le tag", () => {
    render(<MealsFilters tags={TAGS} />);
    type("po");
    type("poulet");
    act(() => vi.runAllTimers());

    expect(replace).toHaveBeenCalledExactlyOnceWith("/meals?name=poulet&tag=rapide", { scroll: false });
    expect(input()).toHaveValue("poulet");
  });

  it("abandonne une recherche en attente quand on quitte la page", () => {
    const { unmount } = render(<MealsFilters tags={TAGS} />);
    type("poulet");
    unmount();
    vi.runAllTimers();

    expect(replace).not.toHaveBeenCalled();
  });

  it("garde ce qui est tapé pendant que la recherche précédente revient", () => {
    query = "";
    const { rerender } = render(<MealsFilters tags={TAGS} />);
    type("po");
    act(() => vi.runAllTimers());
    type("poulet");
    query = "name=po";
    rerender(<MealsFilters tags={TAGS} />);
    expect(input()).toHaveValue("poulet");
    act(() => vi.runAllTimers());

    expect(replace).toHaveBeenLastCalledWith("/meals?name=poulet", { scroll: false });
  });

  it("suit l’URL quand elle change sans le champ", () => {
    query = "name=riz";
    const { rerender } = render(<MealsFilters tags={TAGS} />);
    query = "";
    rerender(<MealsFilters tags={TAGS} />);

    expect(input()).toHaveValue("");
  });

  it("retire le tag actif en le touchant à nouveau", () => {
    render(<MealsFilters tags={TAGS} />);
    expect(screen.getByRole("link", { name: "rapide" })).toHaveAttribute("href", "/meals");
  });
});
