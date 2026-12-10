"use client";

import { useEffect, useState } from "react";

import { FamilySection } from "@/components/fridge/family-section";
import { FridgeSection } from "@/components/fridge/fridge-section";
import { RecipeResults, type RecipeListState } from "@/components/fridge/recipe-results";
import { Skeleton } from "@/components/ui/skeleton";
import {
  familyMembersStore,
  fridgeIngredientsStore,
  useStoredList,
} from "@/lib/household/stored-list";
import type { RecipeSearchResult } from "@/lib/recipes/search";

type SearchOutcome = {
  query: string;
  attempt: number;
  result: RecipeSearchResult | null;
};

const NO_UNMATCHED: ReadonlySet<string> = new Set();

function useRecipeSearch(ingredients: readonly string[] | null) {
  const query = ingredients?.length
    ? new URLSearchParams(ingredients.map((name) => ["ingredient", name])).toString()
    : null;
  const [attempt, setAttempt] = useState(0);
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);

  useEffect(() => {
    if (!query) return;
    let cancelled = false;
    fetch(`/api/recipes?${query}`)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<RecipeSearchResult>;
      })
      .then(
        (result) => {
          if (!cancelled) setOutcome({ query, attempt, result });
        },
        () => {
          if (!cancelled) setOutcome({ query, attempt, result: null });
        }
      );
    return () => {
      cancelled = true;
    };
  }, [query, attempt]);

  const current =
    outcome && outcome.query === query && outcome.attempt === attempt ? outcome : null;

  let state: RecipeListState;
  if (!query) state = { status: "no-ingredients" };
  else if (!current) state = { status: "loading" };
  else if (!current.result)
    state = { status: "error", retry: () => setAttempt((n) => n + 1) };
  else state = { status: "ready", recipes: current.result.recipes };

  const unmatched = current?.result
    ? new Set(current.result.unmatchedFridgeIngredients)
    : NO_UNMATCHED;

  return { state, unmatched };
}

export function HomeScreen() {
  const [members, setMembers] = useStoredList(familyMembersStore);
  const [ingredients, setIngredients] = useStoredList(fridgeIngredientsStore);
  const { state, unmatched } = useRecipeSearch(ingredients);

  if (members === null || ingredients === null) {
    return (
      <div className="flex flex-col gap-6" aria-label="불러오는 중">
        <Skeleton className="h-40" />
        <Skeleton className="h-32" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <FamilySection members={members} onChange={setMembers} />
        <FridgeSection
          ingredients={ingredients}
          unmatched={unmatched}
          onChange={setIngredients}
        />
      </div>
      <RecipeResults members={members} state={state} />
    </div>
  );
}
