import { randomUUID } from "node:crypto";
import type { Browser, Page } from "@playwright/test";
import { env, expect, serverAction, test } from "./fixtures";

/** Sans passer par l'écran de connexion : l'API n'accepte que 5 connexions par minute. */
async function open(browser: Browser, accessToken: string): Promise<Page> {
  const context = await browser.newContext({ baseURL: "http://localhost:3001" });
  await context.addCookies([{ name: "pl_access", value: accessToken, url: "http://localhost:3001" }]);
  return context.newPage();
}

async function createRecipe(page: Page, name: string, ingredient: string) {
  await page.goto("/meals");
  await page.getByRole("button", { name: "Nouveau repas" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nom", { exact: true }).fill(name);
  await dialog.getByLabel("Préparation").fill("Mijoter 20 min.");
  await dialog.getByRole("button", { name: "Ajouter un ingrédient" }).click();
  await dialog.getByRole("combobox").filter({ hasText: "Ingrédient" }).click();
  await page.getByPlaceholder("Rechercher un ingrédient…").fill(ingredient);
  await page.getByRole("option", { name: ingredient }).click();
  // Un ingrédient inconnu n'arrive dans la ligne qu'une fois créé par l'API.
  await expect(dialog.getByRole("combobox").filter({ hasText: ingredient })).toBeVisible();
  await dialog.getByRole("combobox", { name: "Unité" }).selectOption("g");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Repas créé")).toBeVisible();
}

const card = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) });

test("un compte normal crée sa recette, la planifie, l’achète et la supprime", async ({ browser, account }) => {
  const page = await open(browser, account.accessToken);
  const name = `Perso ${randomUUID().slice(0, 8)}`;
  const ingredient = env("E2E_INGREDIENT");
  await page.goto("/review");
  await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("link", { name: /À valider/ })).toHaveCount(0);

  await createRecipe(page, name, ingredient);
  await page.goto("/");
  await page.getByRole("button", { name: "Choisir un repas" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox").click();
  await page.getByPlaceholder("Rechercher un repas…").fill(name);
  await page.getByRole("option", { name, exact: true }).click();
  await Promise.all([serverAction(page), dialog.getByRole("button", { name: "Enregistrer" }).click()]);
  await expect(page.getByText(name).first()).toBeVisible();
  await page.goto("/shopping-list");
  await expect(page.getByRole("listitem").filter({ hasText: ingredient })).toBeVisible();

  await page.goto("/meals?mine=true");
  await page.getByRole("button", { name: `Options pour ${name}` }).click();
  await page.getByRole("button", { name: "Supprimer" }).click();
  await page.getByRole("dialog", { name: "Supprimer ce repas ?" }).getByRole("button", { name: "Supprimer" }).click();
  await expect(card(page, name)).toHaveCount(0);
});

test("une recette est refusée, reproposée, acceptée, puis visible au catalogue", async ({ browser, account }) => {
  const page = await open(browser, account.accessToken);
  const id = randomUUID().slice(0, 8);
  const [name, ingredient] = [`Sas ${id}`, `Épice ${id}`];
  await createRecipe(page, name, ingredient);
  const propose = async () => {
    await page.goto("/meals?mine=true");
    await card(page, name).click();
    await page.getByRole("button", { name: "Proposer à tous" }).click();
    await expect(page.getByRole("button", { name: "Retirer" })).toBeVisible();
  };
  await propose();

  const admin = await open(browser, env("E2E_ADMIN_TOKEN"));
  const review = admin.getByRole("listitem").filter({ has: admin.getByRole("heading", { name }) });
  await admin.goto("/review");
  await review.getByRole("button", { name: "Refuser" }).click();
  await review.getByLabel(/Motif/).fill("Précise la cuisson.");
  await review.getByRole("button", { name: "Envoyer le refus" }).click();
  await expect(review).toHaveCount(0);

  await page.goto("/meals?mine=true");
  await expect(page.getByText("Précise la cuisson.")).toBeVisible();
  await propose();

  await admin.goto("/review");
  await expect(review.getByRole("button", { name: "Accepter" })).toBeDisabled();
  await review.getByRole("combobox", { name: "Rayon" }).selectOption("PANTRY_SAVORY");
  await review.getByRole("button", { name: "Ajouter", exact: true }).click();
  await review.getByRole("button", { name: "Accepter" }).click();
  await expect(review).toHaveCount(0);

  // Privée, la recette d'un autre compte resterait invisible à l'admin.
  await admin.goto(`/meals?name=${encodeURIComponent(name)}`);
  await expect(card(admin, name)).toBeVisible();
});
