export type Recipe ={
  id: number;
  title: string;
  description: string;
  image: string;
};


const recipes: Recipe[] = [
  {
    id: 0,
    title: "Pasta",
    description: "Easy pasta recipe",
    image: "/pasta.jpg",
  },
  {
    id: 1,
    title: "Chocolate Cake",
    description: "Simple and moist chocolate cake",
    image: "/chocolate-cake.jpg",
  },
];


export async function getRecipeById(id: number): Promise<Recipe | null> {
  return recipes.find(r => r.id === id) ?? null;
}
