import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { serverApi } from "@/lib/api";
import { Button, buttonVariants } from "@/components/ui/button";
import { MealsFilters } from "./meals-filters";
import { MealsList } from "./meals-list";
import { MealDialog } from "./meal-dialog";

// Divisible par 2 et 3 : la dernière ligne de cartes est pleine.
const LIMIT = 24;

type SearchParams = { page?: string; name?: string; tag?: string; incomplete?: string; mine?: string };

export default async function MealsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const user = await getCurrentUser();
  const isAdmin = user?.role === "ADMIN";

  const api = await serverApi();
  // Les tags ne servent qu'au filtre : leur échec ne doit pas faire tomber la page.
  const tagsPromise = api
    .GET("/meals/tags", {})
    .then((res) => res.data ?? [])
    .catch(() => []);
  const { data, error } = await api.GET("/meals", {
    params: {
      query: {
        page,
        limit: LIMIT,
        ...(sp.tag ? { tag: sp.tag } : {}),
        ...(sp.name ? { name: sp.name } : {}),
        ...(sp.incomplete === "true" ? { incomplete: true } : {}),
        ...(sp.mine === "true" ? { mine: true } : {}),
      },
    },
  });

  if (error) {
    return <p className="text-destructive">Impossible de charger les repas.</p>;
  }

  const meals = data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / LIMIT));
  if (page > totalPages) {
    redirect(pageHref(sp, totalPages));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-medium tracking-tight">
          Repas <span className="tnum ml-1 text-base font-normal text-muted-foreground">{data?.total ?? 0}</span>
        </h1>
        <MealDialog mode="create" isAdmin={isAdmin} />
      </div>

      <MealsFilters tags={await tagsPromise} />
      <MealsList meals={meals} isAdmin={isAdmin} mine={sp.mine === "true"} />

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-4">
          {page > 1 ? (
            <Link href={pageHref(sp, page - 1)} className={buttonVariants({ variant: "outline", size: "xl" })}>
              Précédent
            </Link>
          ) : (
            <Button variant="outline" size="xl" disabled>
              Précédent
            </Button>
          )}
          <span className="text-sm text-muted-foreground">
            Page {page} / {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={pageHref(sp, page + 1)} className={buttonVariants({ variant: "outline", size: "xl" })}>
              Suivant
            </Link>
          ) : (
            <Button variant="outline" size="xl" disabled>
              Suivant
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}

/** Conserve les filtres courants dans l'URL. */
function pageHref(sp: SearchParams, page: number): string {
  const q = new URLSearchParams();
  if (sp.name) q.set("name", sp.name);
  if (sp.tag) q.set("tag", sp.tag);
  if (sp.incomplete === "true") q.set("incomplete", "true");
  if (sp.mine === "true") q.set("mine", "true");
  q.set("page", String(page));
  return `/meals?${q}`;
}
