import Link from "next/link";
import { serverApi } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { LiveRefresh } from "./live-refresh";
import { ShoppingListView } from "./shopping-list-view";

export default async function ShoppingListPage() {
  // Le back crée le plan au premier GET : pas d'état vide à distinguer d'une erreur.
  const api = await serverApi();
  const [{ data: list }, user] = await Promise.all([
    api.GET("/plan/shopping-list", {}),
    getCurrentUser(),
  ]);

  // `LiveRefresh` reste monté : après une erreur passagère, le tick suivant
  // ramène la liste sans rechargement manuel.
  if (!list) {
    return (
      <>
        <p className="text-destructive">
          Impossible de charger la liste de courses.
        </p>
        <LiveRefresh />
      </>
    );
  }

  return (
    <>
      <ShoppingListView
        items={list.items}
        aisleOrder={list.aisleOrder}
        dismissedCount={list.dismissedCount}
        canEditIngredients={user?.role === "ADMIN"}
      >
        {list.incompleteMeals.length > 0 ? (
          <p role="status" className="rounded-md bg-warning px-3 py-2 text-sm text-warning-foreground">
            {list.incompleteMeals.length === 1
              ? "1 repas planifié n’a pas d’ingrédients et manque à cette liste : "
              : `${list.incompleteMeals.length} repas planifiés n’ont pas d’ingrédients et manquent à cette liste : `}
            {list.incompleteMeals.map((meal) => meal.name).join(", ")}.{" "}
            <Link href="/meals?incomplete=true" className="font-medium underline underline-offset-4">
              Les compléter
            </Link>
          </p>
        ) : null}
      </ShoppingListView>
      <LiveRefresh />
    </>
  );
}
