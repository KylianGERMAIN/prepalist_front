export type FoodName =
  | "tomato"
  | "carrot"
  | "egg"
  | "mushroom"
  | "lemon"
  | "leaf"
  | "cheese"
  | "onion"
  | "bacon"
  | "pasta";

const LEMON_SEGMENTS = [0, 60, 120, 180, 240, 300];

const SHAPES: Record<FoodName, React.ReactNode> = {
  tomato: (
    <>
      <path d="M0-34C24-42 46-26 46 2 46 30 24 44 0 44S-46 30-46 2C-46-26-24-42 0-34Z" fill="var(--food-red)" />
      <path d="M46 2C46 30 24 44 0 44-17 44-33 37-41 22-20 36 24 32 33-26 41-20 46-11 46 2Z" fill="var(--food-red-deep)" />
      <path d="M-31-12C-28-21-21-26-13-27" fill="none" stroke="var(--food-cream)" strokeWidth="6" strokeLinecap="round" opacity=".75" />
      <path d="M0-30C-8-24-20-22-28-26-20-33-12-37-5-36-7-43-5-49 0-54 5-49 7-43 5-36 12-37 20-33 28-26 20-22 8-24 0-30Z" fill="var(--food-green-deep)" />
    </>
  ),
  carrot: (
    <g transform="rotate(38)">
      <path d="M-4-40C-16-52-16-64-10-72-4-64 0-54 0-42 2-56 8-66 16-70 20-58 14-48 4-38Z" fill="var(--food-green)" />
      <path d="M-18-34C-8-42 8-42 18-34 24-10 12 36 0 58-12 36-24-10-18-34Z" fill="var(--food-orange)" />
      <path d="M18-34C24-10 12 36 0 58-3 52-6 46-8 40 6 24 12-10 8-39 12-38 15-37 18-34Z" fill="var(--food-orange-deep)" />
      <path d="M-18-16H-6M-15 6H-5M12-6H4M8 18H1" stroke="var(--food-orange-deep)" strokeWidth="3.5" strokeLinecap="round" />
    </g>
  ),
  egg: (
    <>
      <path d="M-8-44C14-50 28-34 42-22 58-8 50 14 34 22 22 30 20 46-2 46-22 46-26 32-40 24-56 14-54-10-42-20-32-28-28-40-8-44Z" fill="var(--food-cream)" />
      <path d="M50 4C48 13 42 18 34 22 22 30 20 46-2 46-22 46-26 32-40 24-45 21-48 17-50 12-36 24-24 22-14 32 4 44 14 24 26 14 36 8 44 10 50 4Z" fill="var(--food-cream-deep)" />
      <circle cx="0" cy="-2" r="21" fill="var(--food-yellow)" />
      <path d="M21-2A21 21 0 0 1-17 10C0 16 14 6 15-16 19-12 21-7 21-2Z" fill="var(--food-yellow-deep)" />
      <circle cx="-8" cy="-9" r="4.5" fill="var(--food-cream)" />
    </>
  ),
  mushroom: (
    <>
      <path d="M-15 0H15C12 16 14 30 20 42 8 50-8 50-20 42-14 30-12 16-15 0Z" fill="var(--food-cream)" />
      <path d="M4 0H15C12 16 14 30 20 42 14 46 8 48 2 48 6 32 6 16 4 0Z" fill="var(--food-cream-deep)" />
      <path d="M-50 4C-50-26-28-44 0-44S50-26 50 4C36 14-36 14-50 4Z" fill="var(--food-brown)" />
      <path d="M50 4C36 14-36 14-50 4-50 1-50-2-49-5-20 6 24 2 34-32 44-23 50-11 50 4Z" fill="var(--food-brown-deep)" />
      <circle cx="-20" cy="-20" r="6" fill="var(--food-cream-deep)" opacity=".7" />
      <circle cx="4" cy="-30" r="4" fill="var(--food-cream-deep)" opacity=".7" />
    </>
  ),
  lemon: (
    <>
      <circle r="44" fill="var(--food-yellow-deep)" />
      <circle r="38" fill="var(--food-cream)" />
      {LEMON_SEGMENTS.map((angle) => (
        <path key={angle} d="M0-6 14-29C7-34-7-34-14-29Z" fill="var(--food-yellow)" stroke="var(--food-yellow)" strokeWidth="4" strokeLinejoin="round" transform={`rotate(${angle})`} />
      ))}
    </>
  ),
  leaf: (
    <>
      <path d="M-40 34C-50-10-16-44 40-42 44 12 10 46-40 34Z" fill="var(--food-green)" />
      <path d="M40-42C44 12 10 46-40 34-14 10 12-14 40-42Z" fill="var(--food-green-deep)" />
      <path d="M-52 46C-30 26 0-6 28-30M-18 14-22-10M2-6 0-26M-14 12 10 18M6-12 26-8" fill="none" stroke="var(--food-cream)" strokeWidth="3" strokeLinecap="round" opacity=".65" />
    </>
  ),
  cheese: (
    <>
      <path d="M-48 2 28-34C42-30 50-16 50 2Z" fill="var(--food-yellow)" />
      <path d="M-48 2H50V34H-48Z" fill="var(--food-yellow-deep)" />
      <circle cx="-22" cy="18" r="8" fill="var(--food-yellow)" />
      <circle cx="10" cy="24" r="6" fill="var(--food-yellow)" />
      <circle cx="34" cy="14" r="7" fill="var(--food-yellow)" />
      <ellipse cx="18" cy="-14" rx="9" ry="5" fill="var(--food-yellow-deep)" />
    </>
  ),
  onion: (
    <g fill="none">
      <circle r="38" stroke="var(--food-purple)" strokeWidth="9" />
      <circle r="30" stroke="var(--food-cream)" strokeWidth="7" />
      <circle r="19" stroke="var(--food-purple)" strokeWidth="5" opacity=".8" />
      <circle r="13" stroke="var(--food-cream)" strokeWidth="6" />
    </g>
  ),
  bacon: (
    <g transform="rotate(-24)" fill="none" strokeLinecap="round">
      <path d="M-46 0C-34-18-22-18-12 0S12 18 22 0 38-14 46-6" stroke="var(--food-red-deep)" strokeWidth="32" />
      <path d="M-46-4C-34-22-22-22-12-4S12 14 22-4 38-18 46-10" stroke="var(--food-cream)" strokeWidth="7" />
      <path d="M-46 9C-34-9-22-9-12 9S12 27 22 9 38-5 46 3" stroke="var(--food-red)" strokeWidth="7" />
    </g>
  ),
  pasta: (
    <>
      <path d="M-48-30-40-22-48-14-40-6-48 2-40 10-48 18-40 26C-24 22-14 12-6 8H6C14 12 24 22 40 26L48 18 40 10 48 2 40-6 48-14 40-22 48-30C28-26 14-14 6-10H-6C-14-14-28-26-48-30Z" fill="var(--food-yellow)" />
      <path d="M-6-10H6V8H-6Z" fill="var(--food-yellow-deep)" />
      <path d="M-34-14-14-4M-34 14-14 2M34-14 14-4M34 14 14 2" stroke="var(--food-yellow-deep)" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
};

/** Dessin centré sur l'origine, dans un carré d'environ 100 unités. */
export function Food({ name }: { name: FoodName }) {
  return SHAPES[name];
}

export function FoodIcon({ name, className }: { name: FoodName; className?: string }) {
  return (
    <svg viewBox="-60 -60 120 120" aria-hidden className={className}>
      <Food name={name} />
    </svg>
  );
}
