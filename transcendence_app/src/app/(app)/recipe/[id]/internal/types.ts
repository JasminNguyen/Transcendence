export interface Recipe {
  id: number;
  name: string;
  descShort: string | null;
  imageCount: number | null;
  authorId: string;
  authorUsername: string;
}

export interface Ingredient {
  id: number;
  quantity: number | null;
  unitRef: { symbol: string } | null;
  note: string | null;
  position: number | null;
  ingredient: {
    name: string;
  };
}

export interface RecipeStep {
  position: number;
  text: string;
}
