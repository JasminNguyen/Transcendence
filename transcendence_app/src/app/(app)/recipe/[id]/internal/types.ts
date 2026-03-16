export interface Recipe {
  id: number;
  name: string;
  descShort: string | null;
  desc: string | null;
  imageCount: number | null;
  author: string | null;
}

export interface Ingredient {
  id: number;
  quantity: number | null;
  unit: string | null;
  note: string | null;
  position: number | null;
  ingredient: {
    name: string;
  };
}
