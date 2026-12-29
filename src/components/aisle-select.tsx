import type { ComponentProps } from "react";
import { NativeSelect } from "@/components/ui/native-select";
import { AISLES, aisleLabel } from "@/lib/aisles";

export function AisleSelect({
  placeholder,
  ...props
}: ComponentProps<typeof NativeSelect> & { placeholder?: string }) {
  return (
    <NativeSelect aria-label="Rayon" {...props}>
      {placeholder ? (
        <option value="" disabled>
          {placeholder}
        </option>
      ) : null}
      {AISLES.map((aisle) => (
        <option key={aisle} value={aisle}>
          {aisleLabel(aisle)}
        </option>
      ))}
    </NativeSelect>
  );
}
