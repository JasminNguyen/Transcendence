-- Drop legacy free-text columns replaced by FK relations
ALTER TABLE "Ingredient" DROP COLUMN "category";
ALTER TABLE "RecipeIngredient" DROP COLUMN "unit";
