export type Recipe = { intro: string; steps: string[]; notes: string };

const STEP = /^\s*\d+[.)]\s+/;

/**
 * Découpe une description libre : lignes « 1. … » en étapes, texte d'avant en
 * introduction, texte d'après en notes. Sans étape, tout reste en introduction.
 */
export function parseRecipe(description: string | null): Recipe {
  const lines = (description ?? "").split("\n");
  const first = lines.findIndex((line) => STEP.test(line));
  if (first === -1) return { intro: lines.join("\n").trim(), steps: [], notes: "" };

  const steps: string[] = [];
  let i = first;
  for (; i < lines.length; i++) {
    const line = lines[i];
    if (STEP.test(line)) steps.push(line.replace(STEP, "").trim());
    else if (line.trim() === "") {
      // Une ligne vide clôt les étapes, sauf si une autre étape la suit.
      const next = lines.slice(i).find((l) => l.trim() !== "");
      if (!next || !STEP.test(next)) break;
    } else steps[steps.length - 1] += ` ${line.trim()}`;
  }
  return {
    intro: lines.slice(0, first).join("\n").trim(),
    steps,
    notes: lines.slice(i).join("\n").trim(),
  };
}
