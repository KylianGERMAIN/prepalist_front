import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/cookies";
import { proxy } from "./proxy";

const run = (path: string, { method = "GET", session = false } = {}) =>
  proxy(
    new NextRequest(`http://localhost${path}`, {
      method,
      headers: session ? { cookie: `${ACCESS_COOKIE}=token` } : {},
    }),
  );

describe("proxy : page d'accueil", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("envoie vers /login une session connue que l'API refuse de renouveler", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("API injoignable")));
    const res = await proxy(
      new NextRequest("http://localhost/", { headers: { cookie: `${REFRESH_COOKIE}=token` } }),
    );
    expect(res.headers.get("location")).toBe("http://localhost/login");
  });

  it("montre la page d'accueil sur / sans session, sans changer d'adresse", async () => {
    const res = await run("/");
    expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost/welcome");
    expect(res.headers.get("location")).toBeNull();
  });

  it("garde le planning sur / avec une session, et y ramène depuis /welcome", async () => {
    expect((await run("/", { session: true })).headers.get("x-middleware-next")).toBe("1");
    expect((await run("/welcome", { session: true })).headers.get("location")).toBe("http://localhost/");
  });

  it("envoie vers /login les pages protégées et les Server Actions sans session", async () => {
    expect((await run("/meals")).headers.get("location")).toBe("http://localhost/login");
    expect((await run("/", { method: "POST" })).headers.get("location")).toBe("http://localhost/login");
  });
});
