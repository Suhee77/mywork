import { readFile } from "node:fs/promises";
import path from "node:path";

import type { Recipe } from "./recipe";

// The copy made by scripts/fetch-recipes.ts. Searches read only this file.
const RECIPES_FILE = path.join(process.cwd(), "data", "recipes.json");

let cached: Promise<Recipe[]> | undefined;

export function loadRecipes(): Promise<Recipe[]> {
  cached ??= readFile(RECIPES_FILE, "utf8")
    .then((text) => JSON.parse(text) as Recipe[])
    .catch((error: unknown) => {
      cached = undefined;
      throw error;
    });
  return cached;
}

export async function findRecipe(id: string): Promise<Recipe | undefined> {
  const recipes = await loadRecipes();
  return recipes.find((recipe) => recipe.id === id);
}
