"use client";

import { useState, type CSSProperties } from "react";
import { Pause, Play, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Food, type FoodName } from "./foods";
import styles from "./welcome.module.css";

const WEEK: { day: string; dish: string; foods: FoodName[] }[] = [
  { day: "Lundi", dish: "Omelette aux champignons", foods: ["egg", "mushroom", "cheese", "leaf"] },
  { day: "Mardi", dish: "Pâtes tomate-basilic", foods: ["tomato", "pasta", "leaf", "cheese"] },
  { day: "Mercredi", dish: "Wok de légumes", foods: ["carrot", "mushroom", "onion", "lemon"] },
  { day: "Jeudi", dish: "Carbonara", foods: ["pasta", "bacon", "egg", "cheese"] },
  { day: "Vendredi", dish: "Poêlée carottes-citron", foods: ["lemon", "carrot", "leaf", "onion"] },
  { day: "Samedi", dish: "Burger maison", foods: ["bacon", "tomato", "onion", "cheese"] },
  { day: "Dimanche", dish: "Tarte à la tomate", foods: ["tomato", "cheese", "leaf", "egg"] },
];

// x de départ dans la poêle, hauteur du saut, dérive, tours, retard, échelle.
const TOSS = [
  { x: 215, peak: 215, drift: -62, spin: -360, delay: 0.05, scale: 0.95 },
  { x: 285, peak: 292, drift: -30, spin: 360, delay: 0, scale: 1.12 },
  { x: 360, peak: 205, drift: -8, spin: -360, delay: 0.1, scale: 0.92 },
  { x: 425, peak: 285, drift: 34, spin: 360, delay: 0.03, scale: 1.08 },
  { x: 495, peak: 200, drift: 66, spin: 360, delay: 0.08, scale: 0.9 },
  { x: 320, peak: 112, drift: -46, spin: 360, delay: 0.14, scale: 0.72 },
  { x: 405, peak: 108, drift: 44, spin: -360, delay: 0.16, scale: 0.74 },
];

const FLAMES = [-150, -100, -50, 0, 50, 100, 150];

function dayPosition(index: number) {
  const angle = ((168 - index * 26) * Math.PI) / 180;
  return { x: Math.round(360 + 322 * Math.cos(angle)), y: Math.round(500 - 390 * Math.sin(angle)) };
}

export function PanScene() {
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);
  const today = turn % WEEK.length;
  const { day, dish, foods } = WEEK[today];

  return (
    <div className="relative" data-motion-paused={paused || undefined}>
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-0 right-0 text-muted-foreground motion-reduce:hidden"
        aria-label="Mettre les animations en pause"
        aria-pressed={paused}
        onClick={() => setPaused((value) => !value)}
      >
        {paused ? <Play /> : <Pause />}
      </Button>
      <svg viewBox="0 40 760 690" className="w-full overflow-visible" role="img" aria-label="Une poêle fait sauter les ingrédients du plat, sous les sept jours de la semaine">
        <path d="M45 419A322 390 0 0 1 675 419" fill="none" stroke="var(--border)" strokeWidth="2" strokeDasharray="2 12" strokeLinecap="round" />

        {WEEK.map((entry, index) => {
          const { x, y } = dayPosition(index);
          const planned = index <= today;
          return (
            <g key={entry.day} transform={`translate(${x} ${y})`}>
              <circle r="33" fill="var(--card)" stroke={index === today ? "var(--accent)" : "var(--border)"} strokeWidth={index === today ? 4 : 2} />
              {planned ? (
                <g key={`${turn}-${entry.day}`} className={index === today ? styles.pop : undefined}>
                  <g transform="scale(.42)">
                    <Food name={entry.foods[0]} />
                  </g>
                </g>
              ) : (
                <text textAnchor="middle" dominantBaseline="central" fontSize="22" fontWeight="500" fill="var(--muted-foreground)">
                  {entry.day[0]}
                </text>
              )}
            </g>
          );
        })}

        <g>
          {FLAMES.map((x, index) => (
            <g key={x} transform={`translate(${360 + x} 712)`}>
              <g className={styles.flame} style={{ animationDelay: `${index * -0.17}s` }}>
                <path d="M0 0C-24-6-22-34 0-66 22-34 24-6 0 0Z" fill="var(--accent)" />
                <path d="M0-2C-11-6-10-20 0-36 10-20 11-6 0-2Z" fill="var(--food-cream)" opacity=".85" />
              </g>
            </g>
          ))}
          <rect x="170" y="708" width="380" height="12" rx="6" fill="var(--pan-deep)" />
        </g>

        <g key={turn}>
          <g className={styles.pan}>
            <path d="M556 548 736 486C752 481 764 499 751 510L570 590Z" fill="var(--pan-deep)" />
            <path d="M640 524 730 493" stroke="var(--pan-rim)" strokeWidth="6" strokeLinecap="round" />
            <ellipse cx="360" cy="558" rx="222" ry="52" fill="var(--pan-rim)" />
            <ellipse cx="360" cy="561" rx="208" ry="44" fill="var(--pan-deep)" />
          </g>

          {TOSS.map((toss, index) => (
            <g key={index} transform={`translate(${toss.x} 562)`}>
              <g
                className={styles.toss}
                style={
                  {
                    "--peak": `${-toss.peak}px`,
                    "--drift": `${toss.drift}px`,
                    "--spin": `${toss.spin}deg`,
                    "--tilt": `${toss.drift / 2}deg`,
                    animationDelay: `${toss.delay}s`,
                  } as CSSProperties
                }
              >
                <g transform={`scale(${toss.scale})`}>
                  <Food name={foods[index % foods.length]} />
                </g>
              </g>
            </g>
          ))}

          <g className={styles.pan}>
            <path d="M138 558C138 587 237 610 360 610S582 587 582 558C578 622 540 658 484 658H236C180 658 142 622 138 558Z" fill="var(--pan)" />
            <path d="M160 600C172 628 198 645 236 645" fill="none" stroke="var(--pan-rim)" strokeWidth="6" strokeLinecap="round" />
          </g>
        </g>
      </svg>

      <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border bg-card p-3 pl-4">
        <p aria-live="polite" className="min-w-0">
          <span className="block text-sm text-muted-foreground">{day}</span>
          <span className="block truncate font-medium">{dish}</span>
        </p>
        <Button variant="outline" size="lg" onClick={() => setTurn((n) => n + 1)}>
          <Shuffle />
          Autre idée
        </Button>
      </div>
    </div>
  );
}
