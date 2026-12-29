"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { syncShoppingList } from "./shopping-list-actions";

/** Rien à restaurer : le bouton disparaît, la liste suit déjà le plan toute seule. */
export function SyncButton({ dismissedCount }: { dismissedCount: number }) {
  const [pending, startTransition] = useTransition();
  if (dismissedCount === 0) return null;

  return (
    <Button
      variant="outline"
      size="xl"
      disabled={pending}
      title="Ramène les articles retirés. Les quantités issues des plats sont recalculées."
      onClick={() =>
        startTransition(async () => {
          const res = await syncShoppingList();
          if (res.ok) toast.success("Articles restaurés, quantités recalculées depuis les plats");
          else toast.error(res.error);
        })
      }
    >
      Restaurer ({dismissedCount})
    </Button>
  );
}
