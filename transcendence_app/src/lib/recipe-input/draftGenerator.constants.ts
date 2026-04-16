/**
 * Regex constants and lookup sets used by the heuristic recipe draft parser.
 * BULLET_RE strips list markers; SECTION_* identify section headings;
 * SKIP_LINE_RE filters noise lines copied from recipe websites (e.g. "Print", "Cook Mode").
 * KNOWN_UNITS is the vocabulary the heuristic parser uses to split quantity from ingredient name.
 */
export const BULLET_RE = /^\s*(?:-|\*|\u2022|\u25A2|\u25A3|\u25A1|\u25CF|\u25CB)\s*/;
export const SECTION_INGREDIENTS = /^ingredients\b/i;
export const SECTION_STEPS = /^(instructions|preparation|method|directions)\b/i;
export const SKIP_LINE_RE =
  /^(recipe video|print\b|cook mode|prevent screen|ratings?\b|from \d+ votes?)\b/i;
export const KNOWN_UNITS = new Set([
  "tsp",
  "teaspoon",
  "teaspoons",
  "tbsp",
  "tablespoon",
  "tablespoons",
  "cup",
  "cups",
  "oz",
  "ounce",
  "ounces",
  "lb",
  "lbs",
  "pound",
  "pounds",
  "g",
  "gram",
  "grams",
  "kg",
  "kilogram",
  "kilograms",
  "ml",
  "milliliter",
  "milliliters",
  "millilitre",
  "millilitres",
  "l",
  "liter",
  "liters",
  "litre",
  "litres",
  "pinch",
  "pinches",
  "dash",
  "dashes",
  "clove",
  "cloves",
  "slice",
  "slices",
  "piece",
  "pieces",
  "handful",
  "bunch",
  "bunches",
  "can",
  "cans",
  "package",
  "packages",
  "pkg",
  "stick",
  "sticks",
  "sprig",
  "sprigs",
]);
