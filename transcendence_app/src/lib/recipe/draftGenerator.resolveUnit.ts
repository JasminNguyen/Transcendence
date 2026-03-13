import { DraftRecipe } from "./draftGenerator.types";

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

export function resolveUnitRaw(
  unitRaw: string | null | undefined,
  lookup: Map<string, number>
): number | null {
  if (!unitRaw) return null;
  return lookup.get(unitRaw.toLowerCase().trim()) ?? null;
}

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
