import { FoodIcon, type FoodName } from "./foods";
import styles from "./welcome.module.css";

const MEALS: { day: string; name: string; icon: FoodName }[] = [
  { day: "Lundi", name: "Omelette", icon: "egg" },
  { day: "Mardi", name: "Pâtes tomate", icon: "pasta" },
  { day: "Dimanche", name: "Tarte", icon: "tomato" },
];

const ITEMS: { name: string; quantity: string; icon: FoodName; color: string; from: number[] }[] = [
  { name: "Tomates", quantity: "7 pièces", icon: "tomato", color: "var(--food-red)", from: [1, 2] },
  { name: "Œufs", quantity: "5 pièces", icon: "egg", color: "var(--food-yellow-deep)", from: [0, 2] },
  { name: "Fromage", quantity: "120 g", icon: "cheese", color: "var(--food-orange)", from: [0, 1, 2] },
  { name: "Basilic", quantity: "8 feuilles", icon: "leaf", color: "var(--food-green)", from: [1] },
];

const THREADS = ITEMS.flatMap((item, to) =>
  item.from.map((from) => {
    // Repère vertical de 0 à 100 : les deux colonnes répartissent leurs lignes à parts égales.
    const start = ((from + 0.5) / MEALS.length) * 100;
    const end = ((to + 0.5) / ITEMS.length) * 100;
    return { key: `${from}-${to}`, color: item.color, d: `M0 ${start.toFixed(2)}C55 ${start.toFixed(2)} 45 ${end.toFixed(2)} 100 ${end.toFixed(2)}` };
  }),
);

export function Threads() {
  return (
    <div className="grid h-104 grid-cols-[minmax(0,7fr)_minmax(0,5fr)_minmax(0,9fr)] sm:h-120">
      <ul className="grid grid-rows-3 items-center">
        {MEALS.map((meal) => (
          <li key={meal.day} className="rounded-xl border bg-card p-3 sm:flex sm:items-center sm:gap-3 sm:p-4">
            <FoodIcon name={meal.icon} className="size-9 shrink-0 sm:size-12" />
            <span className="block min-w-0">
              <span className="block text-xs text-muted-foreground sm:text-sm">{meal.day}</span>
              <span className="block text-sm font-medium sm:text-base">{meal.name}</span>
            </span>
          </li>
        ))}
      </ul>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="size-full overflow-visible">
        {THREADS.map((thread) => (
          <g key={thread.key} fill="none" stroke={thread.color} strokeLinecap="round">
            <path d={thread.d} vectorEffect="non-scaling-stroke" strokeWidth="2" opacity=".35" />
            <path d={thread.d} vectorEffect="non-scaling-stroke" strokeWidth="7" strokeDasharray="0 34" className={styles.flow} />
          </g>
        ))}
      </svg>
      <ul className="grid grid-rows-4 divide-y overflow-hidden rounded-xl border bg-card">
        {ITEMS.map((item, index) => (
          <li key={item.name} className="flex items-center gap-2 px-3 sm:gap-4 sm:px-5">
            <svg viewBox="0 0 24 24" aria-hidden className="size-5 shrink-0 sm:size-6">
              <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="var(--accent)" />
              <path d="m6.5 12.5 4 4 7-8.5" pathLength="1" fill="none" stroke="var(--accent-foreground)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={styles.check} style={{ animationDelay: `${index * 0.45}s` }} />
            </svg>
            <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:justify-between sm:gap-3">
              <span className="block text-sm font-medium sm:text-lg">{item.name}</span>
              <span className="tnum block text-xs whitespace-nowrap text-muted-foreground sm:text-base">{item.quantity}</span>
            </span>
            <FoodIcon name={item.icon} className="hidden size-10 shrink-0 sm:block" />
          </li>
        ))}
      </ul>
    </div>
  );
}
