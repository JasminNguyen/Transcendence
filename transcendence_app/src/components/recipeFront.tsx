type RecipeFrontProps = { recipe: Recipe };

export function RecipeFront({ recipe }: RecipeFrontProps) {
  return (
    <section className="text-center">
      <h2 className="text-2xl font-bold">{recipe.name}</h2>
      <p className="mb-4">{recipe.descShort}</p>
    </section>
  );
}

