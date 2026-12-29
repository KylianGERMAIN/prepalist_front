import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ConfirmDialog } from "./confirm-dialog";

it("confirme avec la seule touche Entrée après l'ouverture", async () => {
  const onConfirm = vi.fn();
  const user = userEvent.setup();
  render(
    <ConfirmDialog
      trigger={<button type="button">Ouvrir</button>}
      title="Supprimer ?"
      confirmLabel="Supprimer"
      onConfirm={onConfirm}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Ouvrir" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Supprimer" })).toHaveFocus());
  expect(onConfirm).not.toHaveBeenCalled();

  await user.keyboard("{Enter>3}");
  expect(onConfirm).toHaveBeenCalledOnce();
  await user.keyboard("{/Enter}");

  expect(onConfirm).toHaveBeenCalledOnce();
});
