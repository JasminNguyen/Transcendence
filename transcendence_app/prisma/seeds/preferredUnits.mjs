// Seed data for the PreferredUnit table.
// Rows are evaluated in position ASC; first match within the dimension wins.
// thresholdMin/Max are in base units (g for WEIGHT, ml for VOLUME).
// COUNT and UNSTRUCTURED dimensions have no threshold logic — one row each.

/** @type {Array<{dimension:string, symbol:string, thresholdMin:number|null, thresholdMax:number|null, position:number}>} */
export const PREFERRED_UNITS = [
  // ── WEIGHT ───────────────────────────────────────────────────────────────
  // < 1000 g  → g
  { dimension: "WEIGHT", symbol: "g", thresholdMin: null, thresholdMax: 1000, position: 1 },
  // >= 1000 g → kg
  { dimension: "WEIGHT", symbol: "kg", thresholdMin: 1000, thresholdMax: null, position: 2 },

  // ── VOLUME ───────────────────────────────────────────────────────────────
  // < 15 ml   → tsp  (≈ 1 tsp)
  { dimension: "VOLUME", symbol: "tsp", thresholdMin: null, thresholdMax: 15, position: 1 },
  // < 60 ml   → tbsp (≈ 1–4 tbsp)
  { dimension: "VOLUME", symbol: "tbsp", thresholdMin: 15, thresholdMax: 60, position: 2 },
  // < 1000 ml → ml
  { dimension: "VOLUME", symbol: "ml", thresholdMin: 60, thresholdMax: 1000, position: 3 },
  // >= 1000 ml → l
  { dimension: "VOLUME", symbol: "l", thresholdMin: 1000, thresholdMax: null, position: 4 },

  // ── COUNT ─────────────────────────────────────────────────────────────────
  // No threshold logic — keep the original unit as-is.
  { dimension: "COUNT", symbol: "piece", thresholdMin: null, thresholdMax: null, position: 1 },

  // ── UNSTRUCTURED ──────────────────────────────────────────────────────────
  // No conversion possible — keep the original unit as-is.
  {
    dimension: "UNSTRUCTURED",
    symbol: "pinch",
    thresholdMin: null,
    thresholdMax: null,
    position: 1,
  },
];
