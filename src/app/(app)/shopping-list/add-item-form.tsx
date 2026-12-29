"use client";

import { useForm } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UnitSelect } from "@/components/unit-select";
import { AisleSelect } from "@/components/aisle-select";
import { AISLES } from "@/lib/aisles";
import type { AddShoppingItemInput } from "@/lib/models";
import { UNITS } from "@/lib/units";
import { addManualItem } from "./shopping-list-actions";

const schema = z.object({
  name: z.string().min(1, "Nom requis."),
  quantity: z
    .union([z.number().positive("Quantité > 0."), z.nan()])
    .optional(),
  unit: z.enum(UNITS, { message: "Unité requise." }),
  aisle: z.enum(AISLES),
});

type FormValues = z.infer<typeof schema>;

export function AddItemForm() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: standardSchemaResolver(schema),
    defaultValues: { name: "", quantity: undefined, unit: "pièce", aisle: "OTHER" },
  });

  async function onSubmit(values: FormValues) {
    const payload: AddShoppingItemInput = { name: values.name, unit: values.unit, aisle: values.aisle };
    if (values.quantity && !Number.isNaN(values.quantity)) payload.quantity = values.quantity;

    const res = await addManualItem(payload);
    if (res.ok) {
      toast.success("Article ajouté");
      reset();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="group/add space-y-2">
      <div className="flex max-w-xl gap-2">
        <Input
          placeholder="Ajouter un article"
          aria-label="Nom"
          autoComplete="off"
          className="h-11 bg-card pointer-coarse:h-11"
          {...register("name")}
        />
        <Button type="submit" variant="outline" className="h-11 px-4 pointer-coarse:h-11" disabled={isSubmitting}>
          Ajouter
        </Button>
      </div>
      {/* En CSS : un nom tapé avant l'hydratation ne déclenche aucun événement React. */}
      <div className="hidden max-w-xl gap-2 group-has-[[name=name]:not(:placeholder-shown)]/add:flex">
        <div className="w-20">
          <Input
            type="number"
            step="any"
            min="0"
            placeholder="Qté"
            aria-label="Quantité"
            {...register("quantity", { valueAsNumber: true })}
          />
        </div>
        <div className="w-24">
          <UnitSelect {...register("unit")} />
        </div>
        <div className="min-w-0 flex-1">
          <AisleSelect {...register("aisle")} />
        </div>
      </div>
      {errors.name?.message ? (
        <p className="text-sm text-destructive">{errors.name.message}</p>
      ) : null}
      {errors.quantity?.message ? (
        <p className="text-sm text-destructive">{errors.quantity.message}</p>
      ) : null}
      {errors.unit?.message ? (
        <p className="text-sm text-destructive">{errors.unit.message}</p>
      ) : null}
    </form>
  );
}
