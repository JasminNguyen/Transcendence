function buildIngredientRows(ingredients) {
  if (!ingredients) return undefined;

  return {
    create: ingredients.map((i) => ({
      position: i.position,
      quantity: i.quantity,
      note: i.note || null,
      ingredient: {
        connectOrCreate: {
          where: { name: i.ingredient.name },
          create: {
            name: i.ingredient.name,
          },
        },
      },
    })),
  };
}

function buildStepRows(desc) {
  if (!desc) return undefined;
  return {
    create: [{ position: 0, text: desc }],
  };
}

function buildDietaryRows(dietary) {
  if (!dietary || dietary.length === 0) return undefined;

  return {
    connect: dietary.map((d) => ({ name: d })),
  };
}

export function buildRecipeData(r, authorId) {
  return {
    name: r.name,
    authorId,
    descShort: r.descShort,
    desc: r.desc,
    imageCount: r.imageCount,
    servings: r.servings,
    ingredientsRaw: r.ingredientsRaw || undefined,
    ingredients: buildIngredientRows(r.ingredients),
    steps: buildStepRows(r.desc),
    dietaries: buildDietaryRows(r.dietary),
  };
}
