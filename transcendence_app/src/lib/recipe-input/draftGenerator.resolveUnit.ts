/**
 * Unit resolution utilities for recipe draft ingredients.
 * Maps free-text unit strings (e.g. "tbsp", "tablespoon") to Unit.id values
 * using a pre-built lookup map covering symbol, name, and all aliases.
 */
import { DraftRecipe } from "./draftGenerator.types";

/**
 * Builds a case-insensitive lookup map from unit string variants to Unit.id.
 * Covers symbol, name, and all alias strings for each unit row.
 * @param units Unit rows from the database (id, symbol, name, aliases).
 * @returns Map from lowercase string variant to Unit.id.
 */
export function buildUnitLookup(
  units: { id: number; symbol: string; name: string; aliases: string[] }[]
) {
  const map = new Map<string, number>();
  for (const u of units) {
    map.set(u.symbol.toLowerCase(), u.id);
    map.set(u.name.toLowerCase(), u.id);
    for (const alias of u.aliases) {
      map.set(alias.toLowerCase().trim(), u.id);
    }
  }
  return map;
}

/**
 * Resolves a raw unit string to a Unit.id using the pre-built lookup map.
 * @param unitRaw Raw unit string from the draft ingredient (may be null/undefined).
 * @param lookup Map produced by buildUnitLookup.
 * @returns Matching Unit.id, or null if not found or input is empty.
 */
export function resolveUnitRaw(
  unitRaw: string | null | undefined,
  lookup: Map<string, number>
): number | null {
  if (!unitRaw) return null;
  return lookup.get(unitRaw.toLowerCase().trim()) ?? null;
}

/**
 * Annotates all ingredients in a DraftRecipe with their resolved Unit.id.
 * Returns a new DraftRecipe (does not mutate the input).
 * @param draft The parsed draft recipe with raw unit strings.
 * @param unitLookup Map produced by buildUnitLookup.
 * @returns New DraftRecipe with resolvedUnitId set on each ingredient.
 */
export function resolveDraftUnits(
  draft: DraftRecipe,
  unitLookup: Map<string, number>
): DraftRecipe {
  return {
    ...draft,
    ingredients: draft.ingredients.map((ing) => ({
      ...ing,
      resolvedUnitId: resolveUnitRaw(ing.unitRaw, unitLookup),
    })),
  };
}
