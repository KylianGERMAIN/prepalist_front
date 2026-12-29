"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, Minus, Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { useWakeLock } from "@/hooks/use-wake-lock";
import type { Meal } from "@/lib/models";
import { formatQuantity, roundQuantity } from "@/lib/quantity";
import { formatUnit } from "@/lib/units";
import { cn } from "@/lib/utils";
import { setMealState } from "../../actions";
import { parseRecipe } from "./recipe-steps";

export function CookView({
  meal,
  initialServings,
  maxServings,
}: {
  meal: Meal;
  initialServings: number;
  maxServings: number;
}) {
  const [servings, setServings] = useState(initialServings);
  const wakeLock = useWakeLock(true);
  const router = useRouter();
  const { intro, steps, notes } = parseRecipe(meal.description);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <Link
          href="/"
          onClick={(e) => {
            // Page ouverte directement : rien derrière, le lien mène au planning.
            if (window.history.length <= 1) return;
            e.preventDefault();
            router.back();
          }}
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2.5")}
        >
          <ArrowLeft />
          Retour
        </Link>
        <h1 className="font-heading text-2xl font-medium tracking-tight">{meal.name}</h1>
        {intro ? <p className="whitespace-pre-line text-muted-foreground">{intro}</p> : null}
        {wakeLock ? null : (
          <p className="text-sm text-muted-foreground">L’écran peut se mettre en veille sur ce navigateur.</p>
        )}
      </div>

      <section aria-labelledby="cook-ingredients" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="cook-ingredients" className="text-lg font-medium">Ingrédients</h2>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Une portion de moins"
              disabled={servings <= 1}
              onClick={() => setServings((n) => n - 1)}
            >
              <Minus />
            </Button>
            <span aria-live="polite" className="tnum min-w-24 text-center text-sm">
              {servings} {servings > 1 ? "portions" : "portion"}
            </span>
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Une portion de plus"
              disabled={servings >= maxServings}
              onClick={() => setServings((n) => n + 1)}
            >
              <Plus />
            </Button>
          </div>
        </div>
        {meal.ingredients.length === 0 ? (
          <p className="text-muted-foreground">Aucun ingrédient pour l’instant.</p>
        ) : (
          <ul className="divide-y rounded-md border">
            {meal.ingredients.map((line) => {
              const quantity = roundQuantity(line.quantity * servings);
              return (
                <li key={line.id}>
                  <CheckRow>
                    <span className="flex-1">{line.ingredient.name}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {formatQuantity(quantity)} {formatUnit(quantity, line.unit)}
                    </span>
                  </CheckRow>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {steps.length > 0 ? (
        <section aria-labelledby="cook-steps" className="space-y-3">
          <h2 id="cook-steps" className="text-lg font-medium">Étapes</h2>
          <ol className="divide-y rounded-md border">
            {steps.map((step, index) => (
              <li key={index}>
                <CheckRow>
                  <span className="flex-1">
                    <span className="tnum font-medium">{index + 1}.</span> {step}
                  </span>
                </CheckRow>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      {notes ? <p className="whitespace-pre-line rounded-md bg-muted p-3 text-sm">{notes}</p> : null}

      <Rating mealId={meal.id} initial={meal.rating} />
    </div>
  );
}

function CheckRow({ children }: { children: React.ReactNode }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start gap-3 px-4 py-3 has-checked:text-muted-foreground has-checked:line-through">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-accent" />
      {children}
    </label>
  );
}

function Rating({ mealId, initial }: { mealId: string; initial: number | null }) {
  const [rating, setRating] = useState(initial);
  const [pending, startTransition] = useTransition();

  function rate(value: number) {
    const previous = rating;
    // Retoucher sa note l'efface.
    const next = value === rating ? null : value;
    setRating(next);
    startTransition(async () => {
      const res = await setMealState(mealId, { rating: next });
      if (!res.ok) {
        setRating(previous);
        toast.error(res.error);
      }
    });
  }

  return (
    <section aria-labelledby="cook-rating" className="space-y-2 border-t pt-4">
      <h2 id="cook-rating" className="text-lg font-medium">C’était comment ?</h2>
      <div role="group" aria-labelledby="cook-rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <Button
            key={value}
            variant="ghost"
            className="size-11"
            aria-label={`${value} sur 5`}
            aria-pressed={rating === value}
            disabled={pending}
            onClick={() => rate(value)}
          >
            <Star className={cn("size-6", rating !== null && value <= rating && "fill-current")} />
          </Button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Le générateur ressort plus souvent les mieux notés, et jamais un 1/5.
      </p>
    </section>
  );
}
