import fs from "fs";
import path from "path";

export function getIngredientImage(name: string) {
  const fullPath = path.join(process.cwd(), "public", "ingredients", `${name}.webp`);
  return fs.existsSync(fullPath)
    ? `/ingredients/${name}.webp`
    : `/ingredients/default.webp`;
}
