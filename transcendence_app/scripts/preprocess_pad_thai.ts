// transcendence_app/scripts/preprocess_pad_thai.ts

// how to run this script:
// "cd transcendence_app"
// "npx tsx scripts/preprocess_pad_thai.ts"


import { readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { preprocessRawRecipe } from "../src/lib/recipe/preprocess.ts";

const here = dirname(fileURLToPath(import.meta.url));
const raw = readFileSync(
  resolve(here, "../example_recipes/Pad_Thai.rcp"),
  "utf8"
);
const processed = preprocessRawRecipe(raw);
const outPath = resolve(process.cwd(), "example_recipes", "Pad_Thai_processed.rcp");
await writeFile(outPath, processed, "utf8");
console.log(processed);
