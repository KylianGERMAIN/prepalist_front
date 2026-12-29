import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  cookieBase,
} from "@/lib/cookies";
import { API_URL } from "@/lib/env";

const LANDING = "/welcome";
const PUBLIC_PATHS = ["/login", "/register", LANDING];

/**
 * Proxy = ex-Middleware, renommé en Next 16.
 *
 * Le refresh vit ici et non dans un Server Component : un SC ne peut pas poser de
 * cookie pendant le render.
 *
 * ponytail: un fetch back à chaque expiration d'access (~15 min). Décoder l'`exp` du
 * JWT sans I/O si la latence proxy gêne.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const access = req.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;

  if (access) {
    return isPublic ? NextResponse.redirect(new URL("/", req.url)) : NextResponse.next();
  }

  if (refresh) {
    const refreshed = await tryRefresh(refresh);
    if (refreshed) {
      const res = isPublic
        ? NextResponse.redirect(new URL("/", req.url))
        : NextResponse.next();
      res.cookies.set(ACCESS_COOKIE, refreshed.accessToken, { ...cookieBase(), maxAge: ACCESS_MAX_AGE });
      res.cookies.set(REFRESH_COOKIE, refreshed.refreshToken, { ...cookieBase(), maxAge: REFRESH_MAX_AGE });
      return res;
    }
  }

  if (isPublic) return NextResponse.next();
  // Ni Server Action (POST), ni session à renouer (`refresh`) : celles-là vont sur /login.
  if (pathname === "/" && !refresh && (req.method === "GET" || req.method === "HEAD")) {
    return NextResponse.rewrite(new URL(LANDING, req.url));
  }
  return NextResponse.redirect(new URL("/login", req.url));
}

async function tryRefresh(refreshToken: string) {
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      accessToken?: unknown;
      refreshToken?: unknown;
    } | null;
    // Ne poser des cookies que sur une paire bien formée, sinon on laisse la redirection /login jouer.
    if (typeof data?.accessToken !== "string" || typeof data?.refreshToken !== "string") {
      return null;
    }
    return { accessToken: data.accessToken, refreshToken: data.refreshToken };
  } catch {
    return null;
  }
}

export const config = {
  // Tout sauf les Route Handlers (/api), les assets Next, les icônes et le manifeste :
  // le navigateur demande ce dernier sans cookie et recevrait la page de connexion.
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|icon-192.png|icon-512.png|apple-icon).*)",
  ],
};
