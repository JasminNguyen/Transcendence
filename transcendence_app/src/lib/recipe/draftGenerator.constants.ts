
export const BULLET_RE = /^\s*(?:-|\*|\u2022|\u25A2|\u25A3|\u25A1|\u25CF|\u25CB)\s*/;
export const SECTION_INGREDIENTS = /^ingredients\b/i;
export const SECTION_STEPS = /^(instructions|preparation|method|directions)\b/i;
export const SKIP_LINE_RE = /^(recipe video|print\b|cook mode|prevent screen|ratings?\b|from \d+ votes?)\b/i;
export const KNOWN_UNITS = new Set([
  "tsp", "teaspoon", "teaspoons",
  "tbsp", "tablespoon", "tablespoons",
  "cup", "cups",
  "oz", "ounce", "ounces",
  "lb", "lbs", "pound", "pounds",
  "g", "gram", "grams",
  "kg", "kilogram", "kilograms",
  "ml", "milliliter", "milliliters", "millilitre", "millilitres",
  "l", "liter", "liters", "litre", "litres",
  "pinch", "pinches",
  "dash", "dashes",
  "clove", "cloves",
  "slice", "slices",
  "piece", "pieces",
  "handful",
  "bunch", "bunches",
  "can", "cans",
  "package", "packages", "pkg",
  "stick", "sticks",
  "sprig", "sprigs",
]);
