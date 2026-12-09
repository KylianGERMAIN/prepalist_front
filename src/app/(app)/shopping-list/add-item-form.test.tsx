import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AddItemForm } from "./add-item-form";

vi.mock("./shopping-list-actions", () => ({ addManualItem: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("AddItemForm", () => {
  it("part sur l'unité « pièce »", () => {
    render(<AddItemForm />);

    expect(screen.getByRole("combobox", { name: "Unité" })).toHaveValue("pièce");
  });
});
