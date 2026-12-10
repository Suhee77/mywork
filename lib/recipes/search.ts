import type { Recipe } from "./recipe";

export type RecipeSummary = {
  id: string;
  name: string;
  category: string;
  imageUrl: string | null;
  /** 입력한 냉장고 재료 중 이 레시피에 들어 있는 것 */
  matchedFridgeIngredients: string[];
  /** 냉장고 재료로 채우지 못한 레시피 재료 수 */
  missingIngredientCount: number;
  sodiumMg: number | null;
  energyKcal: number | null;
};

export type RecipeSearchResult = {
  recipes: RecipeSummary[];
  /** 어떤 레시피와도 일치하지 않은 냉장고 재료 */
  unmatchedFridgeIngredients: string[];
};

/** Names that recipes and households often spell differently. Start small. */
const SYNONYM_GROUPS: readonly (readonly string[])[] = [
  ["달걀", "계란"],
  ["대파", "파"],
];

function synonymsOf(name: string): readonly string[] {
  return SYNONYM_GROUPS.find((group) => group.includes(name)) ?? [name];
}

/**
 * A single-character synonym such as "파" must stand as its own word, so that
 * "대파" does not reach "파프리카" through it.
 */
function containsName(recipeIngredient: string, name: string): boolean {
  if (name.length > 1) return recipeIngredient.includes(name);
  return recipeIngredient.split(/\s+/).includes(name);
}

export function fridgeIngredientMatches(
  fridgeIngredient: string,
  recipeIngredient: string
): boolean {
  if (recipeIngredient.includes(fridgeIngredient)) return true;
  return synonymsOf(fridgeIngredient).some((synonym) =>
    containsName(recipeIngredient, synonym)
  );
}

export function searchRecipes(
  recipes: readonly Recipe[],
  fridgeIngredients: readonly string[]
): RecipeSearchResult {
  const matchedAnywhere = new Set<string>();
  const summaries: RecipeSummary[] = [];

  for (const recipe of recipes) {
    const matched = fridgeIngredients.filter((fridge) =>
      recipe.ingredients.some((ingredient) =>
        fridgeIngredientMatches(fridge, ingredient)
      )
    );
    if (matched.length === 0) continue;
    matched.forEach((name) => matchedAnywhere.add(name));

    const missingIngredientCount = recipe.ingredients.filter(
      (ingredient) =>
        !fridgeIngredients.some((fridge) =>
          fridgeIngredientMatches(fridge, ingredient)
        )
    ).length;

    summaries.push({
      id: recipe.id,
      name: recipe.name,
      category: recipe.category,
      imageUrl: recipe.imageUrl,
      matchedFridgeIngredients: matched,
      missingIngredientCount,
      sodiumMg: recipe.nutrition.sodiumMg,
      energyKcal: recipe.nutrition.energyKcal,
    });
  }

  summaries.sort(
    (a, b) =>
      b.matchedFridgeIngredients.length - a.matchedFridgeIngredients.length ||
      a.missingIngredientCount - b.missingIngredientCount
  );

  return {
    recipes: summaries,
    unmatchedFridgeIngredients: fridgeIngredients.filter(
      (name) => !matchedAnywhere.has(name)
    ),
  };
}
