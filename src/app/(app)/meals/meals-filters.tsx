"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { TagCount } from "@/lib/models";

const DEBOUNCE_MS = 300;

type Filters = { name: string; tag: string; incomplete: boolean };

function filtersHref({ name, tag, incomplete }: Filters): string {
  const q = new URLSearchParams();
  if (name.trim()) q.set("name", name.trim());
  if (tag) q.set("tag", tag);
  if (incomplete) q.set("incomplete", "true");
  const qs = q.toString();
  return qs ? `/meals?${qs}` : "/meals";
}

/** Pilote les query params que la page serveur relit (`?name=&tag=&incomplete=`). */
export function MealsFilters({ tags }: { tags: TagCount[] }) {
  const router = useRouter();
  const sp = useSearchParams();
  const urlName = sp.get("name") ?? "";
  const tag = sp.get("tag") ?? "";
  const incomplete = sp.get("incomplete") === "true";

  const [name, setName] = useState(urlName);
  // Un retour arrière change l'URL sans passer par le champ ; notre propre recherche,
  // elle, arrive après coup et ne doit pas écraser ce qui a été tapé entre-temps.
  const [seenName, setSeenName] = useState(urlName);
  const [sentName, setSentName] = useState(urlName);
  if (urlName !== seenName) {
    setSeenName(urlName);
    if (urlName !== sentName) {
      setSentName(urlName);
      setName(urlName);
    }
  }

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cancel = () => clearTimeout(timer.current);
  // Sans nettoyage, une recherche en attente ramènerait ici après avoir quitté la page.
  useEffect(() => () => clearTimeout(timer.current), []);

  function search(next: string) {
    cancel();
    if (next.trim() === sentName) return;
    setSentName(next.trim());
    router.replace(filtersHref({ name: next, tag, incomplete }), { scroll: false });
  }

  // Un tag venu de l'URL peut manquer à la liste : il doit rester visible, donc retirable.
  const names = tags.map((t) => t.name);
  if (tag && !names.includes(tag)) names.unshift(tag);

  function onFilter() {
    cancel();
    setSentName(name.trim());
  }
  const hrefWith = (filters: Partial<Filters>) => filtersHref({ name, tag, incomplete, ...filters });

  return (
    <div className="space-y-3">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search(name);
        }}
      >
        <Input
          type="search"
          placeholder="Rechercher un repas"
          aria-label="Rechercher un repas"
          autoComplete="off"
          value={name}
          onChange={(e) => {
            const next = e.target.value;
            setName(next);
            cancel();
            timer.current = setTimeout(() => search(next), DEBOUNCE_MS);
          }}
          className="h-11 max-w-xl bg-card pointer-coarse:h-11"
        />
      </form>
      <nav
        aria-label="Filtrer par tag"
        className="flex gap-2 max-md:-mx-4 max-md:overflow-x-auto max-md:px-4 max-md:[scrollbar-width:none] md:flex-wrap"
      >
        <Chip active={!tag && !incomplete} href={hrefWith({ tag: "", incomplete: false })} onClick={onFilter}>
          Tous
        </Chip>
        {names.map((t) => (
          <Chip key={t} active={t === tag} href={hrefWith({ tag: t === tag ? "" : t })} onClick={onFilter}>
            {t}
          </Chip>
        ))}
        <Chip active={incomplete} href={hrefWith({ incomplete: !incomplete })} onClick={onFilter}>
          À compléter
        </Chip>
      </nav>
    </div>
  );
}

function Chip({ active, ...props }: { active: boolean } & ComponentProps<typeof Link>) {
  return (
    <Link
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={cn(
        "flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-card text-muted-foreground hover:border-muted-foreground hover:text-foreground",
      )}
      {...props}
    />
  );
}
