import { Food } from "./foods";
import styles from "./welcome.module.css";

const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const STEP = 360 / DAYS.length;

function point(radius: number, degrees: number) {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;
}

function slice(radius: number) {
  const half = STEP / 2 - 0.8;
  return `M0 0L${point(radius, -half)}A${radius} ${radius} 0 0 1 ${point(radius, half)}Z`;
}

const FLUTES = [-21, -15, -9, -3, 3, 9, 15, 21];

function TomatoSlice({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${x}) scale(${scale})`}>
      <circle r="44" fill="var(--food-red-deep)" />
      <circle r="39" fill="var(--food-red)" />
      <path d="M0-30A30 30 0 0 1 26-15L6-4ZM28-7A30 30 0 0 1 15 26L4 6ZM4 30A30 30 0 0 1-26 15L-4 4ZM-29 6A30 30 0 0 1-11-28L-4-4Z" fill="var(--food-orange)" />
    </g>
  );
}

/** Une tarte en sept parts, une par jour. Celle du dimanche est servie. */
export function WeekTart() {
  return (
    <svg viewBox="-330 -330 660 660" role="img" aria-label="Une tarte à la tomate coupée en sept parts, une par jour" className="w-full overflow-visible">
      <g className={styles.turn}>
        {DAYS.map((day, index) => (
          <g key={day} transform={`rotate(${(index * STEP).toFixed(2)})${day === "Dim" ? " translate(0 -34)" : ""}`}>
            {FLUTES.map((angle) => (
              <circle key={angle} cy="-286" r="17" fill="var(--food-brown)" transform={`rotate(${angle})`} />
            ))}
            <path d={slice(288)} fill="var(--food-brown)" />
            <path d={slice(276)} fill="var(--food-cream-deep)" />
            <path d={slice(242)} fill="var(--food-yellow-deep)" />
            <path d={slice(234)} fill="var(--food-yellow)" />
            <TomatoSlice x={-41} y={-182} scale={0.86} />
            <TomatoSlice x={41} y={-182} scale={0.86} />
            <TomatoSlice x={0} y={-114} scale={0.78} />
            <g transform="translate(0 -152) rotate(-20) scale(.36)"><Food name="leaf" /></g>
            <text y="-255" textAnchor="middle" fontSize="20" fontWeight="600" fill="var(--pan-deep)">{day}</text>
          </g>
        ))}
      </g>
    </svg>
  );
}
