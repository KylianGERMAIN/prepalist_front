import { randomUUID } from "node:crypto";
import { test as base, expect, type Page } from "@playwright/test";
import { call } from "./api";

type Account = { email: string; password: string; accessToken: string };

/** Un compte neuf par test : le plan est un singleton par utilisateur, partagé il serait piétiné en parallèle. */
export const test = base.extend<{ account: Account }>({
  account: async ({}, provide) => {
    const account = { email: `e2e-${randomUUID()}@example.com`, password: "e2e-password" };
    const { accessToken } = await call<{ accessToken: string }>("/auth/register", account);
    await provide({ ...account, accessToken });
  },
});

export { expect };

export function env(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`${key} absent : global-setup n'a pas tourné`);
  return value;
}

// L'UI est optimiste : sans attendre la Server Action, la navigation suivante part avant l'écriture.
export const serverAction = (page: Page) =>
  page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
