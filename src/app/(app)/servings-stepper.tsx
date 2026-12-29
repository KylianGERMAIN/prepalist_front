import { Button } from "@/components/ui/button";

// Borne de l'API (`UpdateSlotDto.servings`).
const MAX_SERVINGS = 20;

export function servingsLabel(servings: number): string {
  return `${servings} portion${servings > 1 ? "s" : ""}`;
}

export function ServingsStepper({ value, onChange }: { value: number; onChange: (servings: number) => void }) {
  return (
    <div className="flex w-fit items-center rounded-lg border" role="group" aria-label="Portions">
      <Button
        type="button"
        variant="ghost"
        className="size-11 text-lg pointer-coarse:h-11"
        aria-label="Une portion de moins"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </Button>
      <span className="tnum min-w-20 text-center text-[0.9375rem]" aria-live="polite">
        {servingsLabel(value)}
      </span>
      <Button
        type="button"
        variant="ghost"
        className="size-11 text-lg pointer-coarse:h-11"
        aria-label="Une portion de plus"
        disabled={value >= MAX_SERVINGS}
        onClick={() => onChange(value + 1)}
      >
        +
      </Button>
    </div>
  );
}
