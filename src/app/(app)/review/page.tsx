import { notFound } from "next/navigation";
import { serverApi } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { ReviewCard } from "./review-card";

export default async function ReviewPage() {
  // Confort d'affichage : c'est l'API qui refuse la file à un compte normal.
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") notFound();

  const api = await serverApi();
  const { data: meals } = await api.GET("/meals/pending", {});
  if (!meals) return <p className="text-destructive">Impossible de charger les recettes à valider.</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-heading text-2xl font-medium tracking-tight">
        À valider <span className="tnum ml-1 text-base font-normal text-muted-foreground">{meals.length}</span>
      </h1>
      {meals.length === 0 ? (
        <p className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
          Aucune recette en attente.
        </p>
      ) : (
        <ul className="space-y-4">
          {meals.map((meal) => (
            <ReviewCard key={meal.id} meal={meal} />
          ))}
        </ul>
      )}
    </div>
  );
}
