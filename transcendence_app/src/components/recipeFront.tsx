type RecipeFrontProps = { recipe: Recipe };

export function RecipeFront({ recipe }: RecipeFrontProps) {
  return (
    <section className="text-center">
      <h2 className="text-2xl font-bold">{recipe.title}</h2>
      <p className="mb-4">{recipe.description}</p>
      <img src={recipe.image} alt={recipe.title} height={250} width={250} className="mx-auto rounded-lg" />
    </section>
  );
}

