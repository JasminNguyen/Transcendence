type RecipeFrontProps = {
  recipe: Recipe;
};

export function RecipeFront({ recipe }: RecipeFrontProps) {
  return <h2>{recipe.title}</h2>;
}
