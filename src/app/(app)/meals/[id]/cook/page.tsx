import { notFound } from "next/navigation";
import { serverApi } from "@/lib/api";
import { CookView } from "./cook-view";

const MAX_SERVINGS = 20;

export default async function CookPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ servings?: string; from?: string }>;
}) {
  const [{ id }, { servings, from }] = await Promise.all([params, searchParams]);
  const api = await serverApi();
  const { data: meal, response } = await api.GET("/meals/{id}", { params: { path: { id } } });

  // 400 : id qui n'est pas un UUID.
  if (response.status === 404 || response.status === 400) notFound();
  if (!meal) return <p className="text-destructive">Impossible de charger la recette.</p>;

  const wanted = Math.floor(Number(servings)) || 1;
  return (
    <CookView
      meal={meal}
      initialServings={Math.min(MAX_SERVINGS, Math.max(1, wanted))}
      maxServings={MAX_SERVINGS}
      fromMeals={from === "meals"}
    />
  );
}
