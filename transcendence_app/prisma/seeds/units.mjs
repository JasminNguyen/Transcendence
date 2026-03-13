// Seed data for the Unit table.
// toBase: multiplier to the dimension base unit (g for WEIGHT, ml for VOLUME).
// COUNT and UNSTRUCTURED have no numeric conversion — toBase is null.

/** @type {Array<{symbol:string, name:string, dimension:string, toBase:number|null, aliases:string[]}>} */
export const UNITS = [
  // ── WEIGHT (base: g) ─────────────────────────────────────────────────────
  { symbol: "g", name: "gram", dimension: "WEIGHT", toBase: 1, aliases: ["gram", "grams", "gr"] },
  {
    symbol: "kg",
    name: "kilogram",
    dimension: "WEIGHT",
    toBase: 1000,
    aliases: ["kilogram", "kilograms"],
  },
  {
    symbol: "oz",
    name: "ounce",
    dimension: "WEIGHT",
    toBase: 28.3495,
    aliases: ["ounce", "ounces"],
  },
  {
    symbol: "lb",
    name: "pound",
    dimension: "WEIGHT",
    toBase: 453.592,
    aliases: ["pound", "pounds", "lbs"],
  },

  // ── VOLUME (base: ml) ────────────────────────────────────────────────────
  {
    symbol: "ml",
    name: "milliliter",
    dimension: "VOLUME",
    toBase: 1,
    aliases: ["milliliter", "milliliters", "millilitre", "millilitres"],
  },
  {
    symbol: "l",
    name: "liter",
    dimension: "VOLUME",
    toBase: 1000,
    aliases: ["liter", "liters", "litre", "litres"],
  },
  {
    symbol: "tsp",
    name: "teaspoon",
    dimension: "VOLUME",
    toBase: 4.92892,
    aliases: ["teaspoon", "teaspoons"],
  },
  {
    symbol: "tbsp",
    name: "tablespoon",
    dimension: "VOLUME",
    toBase: 14.7868,
    aliases: ["tablespoon", "tablespoons"],
  },
  { symbol: "cup", name: "cup", dimension: "VOLUME", toBase: 236.588, aliases: ["cups"] },
  {
    symbol: "fl oz",
    name: "fluid ounce",
    dimension: "VOLUME",
    toBase: 29.5735,
    aliases: ["fl. oz", "fluid ounce", "fluid ounces"],
  },

  // ── COUNT (discrete items, no base conversion) ───────────────────────────
  {
    symbol: "piece",
    name: "piece",
    dimension: "COUNT",
    toBase: null,
    aliases: ["pieces", "pc", "pcs"],
  },
  { symbol: "clove", name: "clove", dimension: "COUNT", toBase: null, aliases: ["cloves"] },
  { symbol: "slice", name: "slice", dimension: "COUNT", toBase: null, aliases: ["slices"] },
  {
    symbol: "can",
    name: "can",
    dimension: "COUNT",
    toBase: null,
    aliases: ["cans", "tin", "tins"],
  },
  {
    symbol: "package",
    name: "package",
    dimension: "COUNT",
    toBase: null,
    aliases: ["packages", "pkg", "pack", "packs"],
  },
  { symbol: "stick", name: "stick", dimension: "COUNT", toBase: null, aliases: ["sticks"] },
  { symbol: "sheet", name: "sheet", dimension: "COUNT", toBase: null, aliases: ["sheets"] },
  { symbol: "drop", name: "drop", dimension: "COUNT", toBase: null, aliases: ["drops"] },

  // ── UNSTRUCTURED (no quantity conversion possible) ───────────────────────
  { symbol: "pinch", name: "pinch", dimension: "UNSTRUCTURED", toBase: null, aliases: ["pinches"] },
  { symbol: "dash", name: "dash", dimension: "UNSTRUCTURED", toBase: null, aliases: ["dashes"] },
  {
    symbol: "handful",
    name: "handful",
    dimension: "UNSTRUCTURED",
    toBase: null,
    aliases: ["handfuls"],
  },
  { symbol: "bunch", name: "bunch", dimension: "UNSTRUCTURED", toBase: null, aliases: ["bunches"] },
  { symbol: "sprig", name: "sprig", dimension: "UNSTRUCTURED", toBase: null, aliases: ["sprigs"] },
  {
    symbol: "to taste",
    name: "to taste",
    dimension: "UNSTRUCTURED",
    toBase: null,
    aliases: ["as needed", "q.b."],
  },
];
