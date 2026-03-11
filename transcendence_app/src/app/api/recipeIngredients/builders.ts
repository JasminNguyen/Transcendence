
export function buildWhere(searchParams : URLSearchParams) {
  const where : Record<string, any> = {};

  searchParams.forEach((value, key) => {
    if (key.startsWith("where_")) {
      const [, field] = key.split("_");

      const num = Number(value);
      const val = isNaN(num) ? value : num;
      where[field] = val; 
    }
  });		
  return Object.keys(where).length > 0 ? where : undefined;
}


export function buildSelect() {
  return {
    id: true,
    ingredientId: true,
    recipeId: true,
    quantity: true,
    unit: true,
    note: true,
    position: true,
    ingredient: {
      select: {
        name: true,
      },
    },
  };
}
