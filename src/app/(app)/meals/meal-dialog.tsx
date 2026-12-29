"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TAG_MAX_LENGTH, TagInput } from "@/components/tag-input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { CreateMealInput, Meal, TagCount } from "@/lib/models";
import { asUnit, UNITS } from "@/lib/units";
import { UnitSelect } from "@/components/unit-select";
import { IngredientCombobox } from "./ingredient-combobox";
import { createMeal, getMeal, listTags, updateMeal } from "./actions";

const schema = z.object({
  name: z.string().min(1, "Nom requis."),
  tags: z.array(z.string().max(TAG_MAX_LENGTH)).max(20, "20 tags au plus."),
  description: z.string().max(5000, "5 000 caractères au plus."),
  ingredients: z.array(
    z.object({
      ingredientId: z.string().min(1, "Ingrédient requis."),
      ingredientName: z.string(),
      quantity: z.number().positive("Quantité > 0."),
      // Saisi comme une chaîne, rendu comme une `Unit` : le formulaire doit
      // pouvoir porter le vide et une valeur héritée, pas la soumission.
      unit: z
        .string()
        .min(1, "Unité requise.")
        .pipe(z.enum(UNITS, { message: "Unité hors liste." })),
    }),
  ),
});

type FormValues = z.input<typeof schema>;
type SubmittedValues = z.output<typeof schema>;

const EMPTY: FormValues = { name: "", tags: [], description: "", ingredients: [] };

const NEW_LINE = (): FormValues["ingredients"][number] => ({
  ingredientId: "",
  ingredientName: "",
  quantity: 1,
  unit: "",
});

function toDefaults(meal: Meal): FormValues {
  return {
    name: meal.name,
    tags: meal.tags,
    description: meal.description ?? "",
    ingredients: meal.ingredients.map((mi) => ({
      ingredientId: mi.ingredientId,
      ingredientName: mi.ingredient.name,
      quantity: mi.quantity,
      unit: mi.unit,
    })),
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

export function MealDialog({
  mode,
  mealId,
  meal,
  isAdmin = false,
  trigger,
}: {
  mode: "create" | "edit";
  mealId?: string;
  /** Déjà chargée : `getMeal` ne rend pas à l'admin la recette en attente d'un autre. */
  meal?: Meal;
  /** À la création, l'admin publie au catalogue sauf s'il garde la recette pour lui. */
  isAdmin?: boolean;
  trigger?: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const submitRef = useRef<HTMLButtonElement>(null);
  const [loading, setLoading] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [tagSuggestions, setTagSuggestions] = useState<TagCount[]>([]);
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, SubmittedValues>({
    resolver: standardSchemaResolver(schema),
    defaultValues: EMPTY,
  });
  const lines = useFieldArray({ control, name: "ingredients" });
  const descriptionLength = useWatch({ control, name: "description" })?.length ?? 0;
  // Unité posée par le préremplissage, par ligne : elle suit l'ingrédient tant
  // que l'utilisateur ne l'a pas changée lui-même.
  const prefilledUnits = useRef(new Map<string, string>());

  // En édition, un fetch du détail est nécessaire : la ligne de liste n'est qu'un
  // résumé, sans les `ingredients`.
  async function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return;
    void listTags()
      .then(setTagSuggestions)
      .catch(() => setTagSuggestions([]));
    if (meal) {
      reset(toDefaults(meal));
    } else if (mode === "edit" && mealId) {
      setLoading(true);
      const full = await getMeal(mealId);
      setLoading(false);
      if (full) {
        reset(toDefaults(full));
      } else {
        toast.error("Repas introuvable.");
        setOpen(false);
      }
    } else {
      reset(EMPTY);
      setIsPrivate(false);
    }
  }

  async function onSubmit(values: SubmittedValues) {
    const payload: CreateMealInput = {
      name: values.name,
      tags: values.tags,
      description: values.description.trim() || null,
      ingredients: values.ingredients.map((l) => ({
        ingredientId: l.ingredientId,
        quantity: l.quantity,
        unit: l.unit,
      })),
    };

    const res =
      mode === "edit" && mealId
        ? await updateMeal(mealId, meal?.submittedAt ? { ...payload, submittedAt: meal.submittedAt } : payload)
        : await createMeal(isPrivate ? { ...payload, isPrivate } : payload);

    if (res.ok) {
      toast.success(mode === "edit" ? "Repas mis à jour" : "Repas créé");
      setOpen(false);
    } else {
      toast.error(res.error);
    }
  }

  // Le chargement laisse le focus sur la croix, où Entrée fermerait sans enregistrer.
  useEffect(() => {
    if (open && !loading && mode === "edit") submitRef.current?.focus({ preventScroll: true });
  }, [open, loading, mode]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          trigger ?? (
            <Button size="xl">
              Nouveau repas
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Modifier le repas" : "Nouveau repas"}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Chargement…
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="meal-name">Nom</Label>
              <Input id="meal-name" placeholder="Ex. Poulet curry" {...register("name")} />
              <FieldError message={errors.name?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="meal-tags">Tags</Label>
              <Controller
                control={control}
                name="tags"
                render={({ field }) => (
                  <TagInput
                    id="meal-tags"
                    value={field.value}
                    onChange={field.onChange}
                    suggestions={tagSuggestions}
                  />
                )}
              />
              <FieldError message={errors.tags?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="meal-description">Préparation</Label>
              <Textarea
                id="meal-description"
                placeholder="Procédé, cuisson, astuces…"
                className="max-h-60 resize-y"
                {...register("description")}
              />
              {descriptionLength >= 4500 ? (
                <p className="text-right text-xs tabular-nums text-muted-foreground">
                  {descriptionLength} / 5000
                </p>
              ) : null}
              <FieldError message={errors.description?.message} />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Ingrédients</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="xl"
                  onClick={() => lines.append(NEW_LINE())}
                >
                  Ajouter un ingrédient
                </Button>
              </div>

              {lines.fields.map((row, index) => (
                <div key={row.id} className="flex flex-wrap items-start gap-2 sm:flex-nowrap">
                  <div className="w-full min-w-0 sm:w-auto sm:flex-1">
                    <IngredientCombobox
                      // eslint-disable-next-line react-hooks/incompatible-library -- React Compiler n'est pas activé sur ce projet
                      value={watch(`ingredients.${index}.ingredientId`)}
                      label={watch(`ingredients.${index}.ingredientName`) || undefined}
                      defaultUnit={asUnit(watch(`ingredients.${index}.unit`))}
                      onSelect={(ing) => {
                        setValue(`ingredients.${index}.ingredientId`, ing.id, {
                          shouldValidate: true,
                        });
                        setValue(`ingredients.${index}.ingredientName`, ing.name);
                        const unit = getValues(`ingredients.${index}.unit`);
                        if (!unit || unit === prefilledUnits.current.get(row.id)) {
                          const next = ing.defaultUnit ?? "";
                          setValue(`ingredients.${index}.unit`, next, {
                            shouldValidate: next !== "",
                          });
                          prefilledUnits.current.set(row.id, next);
                        }
                      }}
                    />
                    <FieldError message={errors.ingredients?.[index]?.ingredientId?.message} />
                  </div>
                  <div className="w-20">
                    <Input
                      type="number"
                      step="any"
                      min="0"
                      placeholder="Qté"
                      {...register(`ingredients.${index}.quantity`, { valueAsNumber: true })}
                    />
                    <FieldError message={errors.ingredients?.[index]?.quantity?.message} />
                  </div>
                  <div className="min-w-0 flex-1 sm:w-24 sm:flex-none">
                    <UnitSelect
                      current={watch(`ingredients.${index}.unit`)}
                      {...register(`ingredients.${index}.unit`)}
                    />
                    <FieldError message={errors.ingredients?.[index]?.unit?.message} />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xl"
                    className="text-muted-foreground"
                    onClick={() => lines.remove(index)}
                    title="Retirer la ligne"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>

            {mode === "create" && isAdmin ? (
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="size-5 shrink-0 accent-accent"
                />
                Garder pour moi
              </label>
            ) : null}

            <DialogFooter>
              <Button size="xl" ref={submitRef} type="submit" className="focus:ring-3 focus:ring-ring/50" disabled={isSubmitting}>
                {isSubmitting ? "Enregistrement…" : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
