const COOKING_KEYWORDS = [
  "roast",
  "grill",
  "fry",
  "simmer",
  "bake",
  "steam",
  "boil",
  "sauté",
  "saute",
  "braise",
  "poach",
  "stew",
  "broil",
  "smoke",
];

function extractCookingMethod(steps: { text: string }[]): string | null {
  const allText = steps.map((s) => s.text.toLowerCase()).join(" ");
  const found = COOKING_KEYWORDS.filter((k) => allText.includes(k));
  return found.length > 0 ? found.slice(0, 2).join(", ") : null;
}

/** Builds an English DALL-E prompt from recipe name, description, main ingredients, and detected cooking method. */
export function buildImagePrompt(
  name: string,
  desc: string | null,
  ingredients: { ingredient: { name: string } }[],
  steps: { text: string }[]
): string {
  const parts = [`Appetizing food photography of ${name}.`];

  if (ingredients.length > 0) {
    const names = ingredients.map((i) => i.ingredient.name.replace(/_/g, " ")).join(", ");
    parts.push(`Main ingredients: ${names}.`);
  }

  const method = extractCookingMethod(steps);
  if (method) parts.push(`Cooking style: ${method}.`);

  if (desc) parts.push(desc);
  parts.push("White background, professional lighting.");

  return parts.join(" ");
}
