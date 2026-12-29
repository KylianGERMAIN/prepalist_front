import Link from "next/link";
import { Settings } from "lucide-react";
import { serverApi } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { Footer } from "./footer";
import { LogoutButton } from "./logout-button";
import { BottomNav, NavLinks } from "./nav-links";

async function countPending(): Promise<number> {
  const api = await serverApi();
  const { data } = await api.GET("/meals/pending/count", {});
  return data?.count ?? 0;
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  // Pas attendu : le menu s'affiche sans le compteur, dont l'échec reste sans effet.
  const pendingCount = user?.role === "ADMIN" ? countPending().catch(() => 0) : undefined;
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-sidebar-border bg-sidebar">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="font-heading text-xl tracking-tight">
              PrepaList<span className="text-accent">.</span>
            </Link>
            <NavLinks pendingCount={pendingCount} />
          </div>
          <div className="flex items-center gap-1">
            <Link
              href="/settings"
              aria-label="Réglages"
              title="Réglages"
              className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Settings className="size-4" />
            </Link>
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
      <Footer />
      <BottomNav pendingCount={pendingCount} />
    </div>
  );
}
