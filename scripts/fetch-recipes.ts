// Downloads the 식품안전나라 조리식품의 레시피 DB (COOKRCP01) once and stores a
// normalized copy in data/recipes.json. The app reads only that copy, so the
// API key never reaches the browser and searches never call the API.
//
// Usage: bun scripts/fetch-recipes.ts   (reads FOODSAFETY_API_KEY from .env.local)

import { writeFile } from "node:fs/promises";

import { normalizeRecipe, type RawRecipe } from "../lib/recipes/recipe";

const PAGE_SIZE = 1000;
const OUTPUT = new URL("../data/recipes.json", import.meta.url);

type ApiResponse = {
  COOKRCP01?: {
    total_count: string;
    row?: RawRecipe[];
    RESULT: { CODE: string; MSG: string };
  };
};

async function fetchPage(key: string, start: number, end: number) {
  const url = `http://openapi.foodsafetykorea.go.kr/api/${key}/COOKRCP01/json/${start}/${end}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`COOKRCP01 ${start}-${end}: HTTP ${response.status}`);
  const body = (await response.json()) as ApiResponse;
  const result = body.COOKRCP01;
  if (!result || result.RESULT.CODE !== "INFO-000") {
    throw new Error(`COOKRCP01 ${start}-${end}: ${JSON.stringify(result?.RESULT ?? body)}`);
  }
  return { total: Number(result.total_count), rows: result.row ?? [] };
}

const key = process.env.FOODSAFETY_API_KEY;
if (!key) {
  console.error("FOODSAFETY_API_KEY is not set. Add it to .env.local.");
  process.exit(1);
}

const first = await fetchPage(key, 1, PAGE_SIZE);
const rows = [...first.rows];
for (let start = PAGE_SIZE + 1; start <= first.total; start += PAGE_SIZE) {
  const page = await fetchPage(key, start, start + PAGE_SIZE - 1);
  rows.push(...page.rows);
}

if (rows.length !== first.total) {
  throw new Error(`Expected ${first.total} recipes, received ${rows.length}`);
}

const recipes = rows.map(normalizeRecipe).sort((a, b) => Number(a.id) - Number(b.id));
await writeFile(OUTPUT, JSON.stringify(recipes));
console.log(`Saved ${recipes.length} recipes to data/recipes.json`);
