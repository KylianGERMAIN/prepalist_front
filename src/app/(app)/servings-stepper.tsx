import { Button } from "@/components/ui/button";

// Borne de l'API (`UpdateSlotDto.servings`).
export const MAX_SERVINGS = 20;

export function servingsLabel(servings: number): string {
  return `${servings} portion${servings > 1 ? "s" : ""}`;
}

export function ServingsStepper({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange: (servings: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex w-fit items-center rounded-lg border" role="group" aria-label="Portions">
      <Button
        type="button"
        variant="ghost"
        size="icon-xl"
        className="text-lg"
        aria-label="Une portion de moins"
        disabled={disabled || value <= 1}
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
        size="icon-xl"
        className="text-lg"
        aria-label="Une portion de plus"
        disabled={disabled || value >= MAX_SERVINGS}
        onClick={() => onChange(value + 1)}
      >
        +
      </Button>
    </div>
  );
}
