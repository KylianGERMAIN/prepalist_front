"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Eraser, Sparkles } from "lucide-react";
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
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await generatePlan();
          if (!res.ok) toast.error(res.error);
          else toast.success("Plan généré");
        })
      }
    >
      <Sparkles className="mr-2 size-4" />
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
        toast.success("Plan vidé");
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
          <Button variant="ghost" size="sm">
            <Eraser className="mr-2 size-4" />
            Vider
          </Button>
        }
      />
      <DialogContent className="sm:max-w-sm" showCloseButton={!pending} initialFocus={confirmRef}>
        <DialogHeader>
          <DialogTitle>Vider le plan ?</DialogTitle>
          <DialogDescription>
            Tous les créneaux repassent à vide et les ingrédients déduits des
            plats sont retirés de la liste de courses. Les items que tu as
            ajoutés à la main sont conservés. Cette action est sans annulation.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:justify-between">
          <DialogClose
            render={
              <Button variant="ghost" disabled={pending}>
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
