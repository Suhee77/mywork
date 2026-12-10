import { loadRecipes } from "@/lib/recipes/recipe-store";
import { searchRecipes } from "@/lib/recipes/search";

// GET /api/recipes?ingredient=두부&ingredient=달걀
export async function GET(request: Request) {
  const fridgeIngredients = new URL(request.url).searchParams
    .getAll("ingredient")
    .map((name) => name.trim())
    .filter(Boolean);

  const recipes = await loadRecipes();
  return Response.json(searchRecipes(recipes, fridgeIngredients));
}
