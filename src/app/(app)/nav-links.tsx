"use client";

import { Suspense, use } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ClipboardCheck, ShoppingCart, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Planning", icon: CalendarDays },
  { href: "/meals", label: "Repas", icon: UtensilsCrossed },
  { href: "/shopping-list", label: "Courses", icon: ShoppingCart },
] as const;
const REVIEW = { href: "/review", label: "À valider", icon: ClipboardCheck } as const;

/** Nombre de recettes à valider ; absent pour un compte normal. */
type NavProps = { pendingCount?: Promise<number> };

function PendingCount({ count }: { count: Promise<number> }) {
  const value = use(count);
  if (value === 0) return null;
  return (
    <span className="tnum ml-1 rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground">{value}</span>
  );
}

// Égalité stricte sur "/" : en préfixe il matcherait toutes les routes.
function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function NavLinks({ pendingCount }: NavProps) {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-4 text-sm md:flex">
      {(pendingCount ? [...LINKS, REVIEW] : LINKS).map(({ href, label }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "border-b-2 border-transparent pb-0.5 transition-colors",
              active
                ? "border-primary font-medium text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span>
              {label}
              {href === REVIEW.href && pendingCount ? (
                <Suspense>
                  <PendingCount count={pendingCount} />
                </Suspense>
              ) : null}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ pendingCount }: NavProps) {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 grid auto-cols-fr grid-flow-col border-t border-sidebar-border bg-sidebar md:hidden">
      {(pendingCount ? [...LINKS, REVIEW] : LINKS).map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-col items-center gap-0.5 py-2 text-xs transition-colors",
              active
                ? "bg-accent/15 font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-5" />
            <span>
              {label}
              {href === REVIEW.href && pendingCount ? (
                <Suspense>
                  <PendingCount count={pendingCount} />
                </Suspense>
              ) : null}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
