import { describe, expect, it } from "vitest";
import { parseRecipe } from "./recipe-steps";

describe("parseRecipe", () => {
  it("sépare résumé, étapes et astuce du format du catalogue", () => {
    const text = "Bagel façon New York. 5 min · facile.\n\n1. Toaste le bagel.\n2. Tartine.\n\nAstuce : un filet de citron.";
    expect(parseRecipe(text)).toEqual({
      intro: "Bagel façon New York. 5 min · facile.",
      steps: ["Toaste le bagel.", "Tartine."],
      notes: "Astuce : un filet de citron.",
    });
  });

  it("rattache une ligne de suite à son étape et tolère les lignes vides entre étapes", () => {
    expect(parseRecipe("1) Cuis le riz\n12 min.\n\n2) Sers.").steps).toEqual([
      "Cuis le riz 12 min.",
      "Sers.",
    ]);
  });

  it("garde une description libre telle quelle, sans étape", () => {
    expect(parseRecipe("Avec ce qu'il y a.\nLaisser mijoter.")).toEqual({
      intro: "Avec ce qu'il y a.\nLaisser mijoter.",
      steps: [],
      notes: "",
    });
    expect(parseRecipe(null)).toEqual({ intro: "", steps: [], notes: "" });
  });
});
