export type Recipe ={
  id: number;
  title: string;
  description: string;
  image: string;
};


export const recipes: Recipe[] = [
  {
    id: 0,
    title: "Pasta",
    description: "Easy pasta recipe",
    image: "/recipes/pasta.webp",
  },
  {
    id: 1,
    title: "Chocolate Cake",
    description: "Simple and moist chocolate cake",
    image: "/recipes/chocolate_cake.webp",
  },
];


export async function getRecipeById(id: number): Promise<Recipe | null> {
  return recipes.find(r => r.id === id) ?? null;
}
