"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { clearPlan, generatePlan } from "./planner-actions";

export function GeneratePlanButton() {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      size="xl"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await generatePlan();
          if (!res.ok) toast.error(res.error);
          else toast.success("Semaine générée");
        })
      }
    >
      {pending ? "Génération…" : "Générer"}
    </Button>
  );
}

export function ClearPlanButton() {
  const [open, setOpen] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const [pending, startTransition] = useTransition();

  function confirmClear() {
    startTransition(async () => {
      const res = await clearPlan();
      if (res.ok) {
        setOpen(false);
        toast.success("Semaine vidée");
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Dialog
      open={open}
      // Bloque toutes les sorties pendant l'appel, Échap et clic extérieur compris :
      // les boutons désactivés ne suffisent pas à empêcher la fermeture.
      onOpenChange={(next) => {
        if (!pending) setOpen(next);
      }}
    >
      <DialogTrigger
        render={
          <Button variant="ghost" size="xl" className="text-muted-foreground">
            Vider
          </Button>
        }
      />
      <DialogContent showCloseButton={!pending} initialFocus={confirmRef}>
        <DialogHeader>
          <DialogTitle>Vider la semaine ?</DialogTitle>
          <DialogDescription>
            Les repas et leurs ingrédients dans les courses sont retirés. Les
            articles ajoutés à la main restent. Impossible d’annuler.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose
            render={
              <Button size="xl" variant="ghost" disabled={pending}>
                Annuler
              </Button>
            }
          />
          <Button
            ref={confirmRef}
            // Touche maintenue : elle ouvrirait la modale puis confirmerait sans laisser lire.
            onKeyDown={(e) => {
              if (e.repeat) e.preventDefault();
            }}
            size="xl"
            variant="destructive"
            className="focus:ring-3 focus:ring-destructive/40"
            disabled={pending}
            onClick={confirmClear}
          >
            {pending ? "Vidage…" : "Vider"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
