"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatQuantity } from "@/lib/quantity";
import { formatUnit } from "@/lib/units";
import { Food } from "./foods";
import styles from "./welcome.module.css";

const MAX = 6;
const CARBONARA = [
  { name: "Pâtes", quantity: 100, unit: "g" },
  { name: "Lardons", quantity: 60, unit: "g" },
  { name: "Œufs", quantity: 1, unit: "pièce" },
  { name: "Parmesan", quantity: 25, unit: "g" },
];

export function Portions() {
  const [guests, setGuests] = useState(2);

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16">
      <svg viewBox="-300 -300 600 600" role="img" aria-label={`Une table dressée pour ${guests}`} className="mx-auto w-full max-w-xl">
        <circle r="288" fill="var(--food-brown)" />
        <circle r="272" fill="none" stroke="var(--food-brown-deep)" strokeWidth="3" opacity=".6" />
        <path d="M-250-110C-120-140 90-90 252-108M-280 20C-140-10 110 60 282 14M-236 150C-90 120 90 180 232 156" fill="none" stroke="var(--food-brown-deep)" strokeWidth="3" strokeLinecap="round" opacity=".45" />
        {Array.from({ length: guests }, (_, index) => (
          <g key={index} className={styles.seat} style={{ transform: `rotate(${(360 / guests) * index}deg)` }}>
            <g transform="translate(0 196)">
              <g className={styles.pop}>
                <circle cy="5" r="64" fill="var(--food-brown-deep)" opacity=".5" />
                <circle r="62" fill="var(--food-cream)" />
                <circle r="44" fill="none" stroke="var(--food-cream-deep)" strokeWidth="3" />
                <g transform="translate(-14 -8) scale(.42)"><Food name="pasta" /></g>
                <g transform="translate(16 -4) rotate(40) scale(.36)"><Food name="pasta" /></g>
                <g transform="translate(-2 16) rotate(-30) scale(.4)"><Food name="pasta" /></g>
                <g transform="translate(12 14) scale(.24)"><Food name="bacon" /></g>
                <path d="M-84-30V34M-92-34V-14C-92-6-76-6-76-14V-34M-84-34V-16" fill="none" stroke="var(--pan-deep)" strokeWidth="4.5" strokeLinecap="round" />
                <path d="M84 34V-34C94-28 96-6 84 0" fill="var(--pan-deep)" stroke="var(--pan-deep)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </g>
          </g>
        ))}
        <circle cy="6" r="98" fill="var(--food-brown-deep)" opacity=".5" />
        <circle r="96" fill="var(--pan)" />
        <circle r="82" fill="var(--pan-deep)" />
        <g transform="translate(-32 -26) scale(.72)"><Food name="pasta" /></g>
        <g transform="translate(34 -30) rotate(50) scale(.68)"><Food name="pasta" /></g>
        <g transform="translate(-30 34) rotate(-40) scale(.68)"><Food name="pasta" /></g>
        <g transform="translate(36 34) scale(.58)"><Food name="bacon" /></g>
        <g transform="scale(.62)"><Food name="egg" /></g>
      </svg>

      <div>
        <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Vous êtes combien ce soir ?</h2>
        <p className="mt-4 max-w-md text-lg text-muted-foreground">
          Le mode cuisine recalcule les quantités, déroule les étapes et garde l’écran allumé pendant que tu as les mains dans la farine.
        </p>
        <div className="mt-8 flex items-center gap-3">
          <Button variant="outline" size="icon-lg" className="size-11 pointer-coarse:size-11" aria-label="Un convive de moins" disabled={guests <= 1} onClick={() => setGuests((n) => n - 1)}>
            <Minus />
          </Button>
          <span aria-live="polite" className="tnum min-w-28 text-center text-lg font-medium">
            {guests} {guests > 1 ? "assiettes" : "assiette"}
          </span>
          <Button variant="outline" size="icon-lg" className="size-11 pointer-coarse:size-11" aria-label="Un convive de plus" disabled={guests >= MAX} onClick={() => setGuests((n) => n + 1)}>
            <Plus />
          </Button>
        </div>
        <ul className="mt-6 max-w-md divide-y border-y text-lg">
          {CARBONARA.map((line) => (
            <li key={line.name} className="flex justify-between py-3">
              <span>{line.name}</span>
              <span className="tnum text-muted-foreground">
                {formatQuantity(line.quantity * guests)} {formatUnit(line.quantity * guests, line.unit)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
