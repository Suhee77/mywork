export type RecipeStep = {
  text: string;
  imageUrl: string | null;
};

export type RecipeNutrition = {
  weightG: number | null;
  energyKcal: number | null;
  carbsG: number | null;
  proteinG: number | null;
  fatG: number | null;
  sodiumMg: number | null;
};

export type Recipe = {
  id: string;
  name: string;
  /** 요리 종류 (반찬, 국&찌개, 일품, 밥, 후식, 기타) */
  category: string;
  imageUrl: string | null;
  /** 재료 원문 */
  ingredientsText: string;
  /** 재료 원문에서 뽑은 재료 이름 */
  ingredients: string[];
  nutrition: RecipeNutrition;
  steps: RecipeStep[];
  sodiumTip: string;
};

/** One row of the 식품안전나라 COOKRCP01 response. */
export type RawRecipe = Record<string, string>;

const HEADING_PREFIX = /^(재료|주재료|부재료)\s+/;
const AMOUNT_WORD = /\s*(적당량|약간|조금|소량)$/;

/**
 * Pulls ingredient names out of the free-text RCP_PARTS_DTLS field.
 * A line with neither a comma nor a quantity is a menu title or a sub-heading.
 */
export function parseIngredientNames(
  ingredientsText: string,
  recipeName: string
): string[] {
  const names: string[] = [];
  for (const rawLine of ingredientsText.split("\n")) {
    const colon = rawLine.indexOf(":");
    const line = (colon >= 0 ? rawLine.slice(colon + 1) : rawLine).trim();
    if (!line.includes(",") && !/\d/.test(line)) continue;

    for (const item of line.replace(/\[[^\]]*\]|[[\]]/g, ",").split(",")) {
      const name = item
        .trim()
        .replace(/^[●•·\-*]\s*/, "")
        .replace(HEADING_PREFIX, "")
        .split(/[\d(]/)[0]
        .replace(AMOUNT_WORD, "")
        .trim();
      if (name && name !== recipeName && !names.includes(name)) names.push(name);
    }
  }
  return names;
}

function toNumber(value: string | undefined): number | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function toHttpsUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return trimmed.replace(/^http:\/\//, "https://");
}

function cleanStepText(value: string): string {
  return value
    .replace(/\s*\n\s*/g, " ")
    .trim()
    .replace(/^\d+\.\s*/, "")
    .replace(/(?<=[.다)"])[a-z]$/, "")
    .trim();
}

export function normalizeRecipe(raw: RawRecipe): Recipe {
  const steps = [];
  for (let i = 1; i <= 20; i++) {
    const n = String(i).padStart(2, "0");
    const text = cleanStepText(raw[`MANUAL${n}`] ?? "");
    if (!text) continue;
    steps.push({ text, imageUrl: toHttpsUrl(raw[`MANUAL_IMG${n}`]) });
  }

  const name = raw.RCP_NM.trim();
  const ingredientsText = raw.RCP_PARTS_DTLS.trim();

  return {
    id: raw.RCP_SEQ,
    name,
    category: raw.RCP_PAT2.trim(),
    imageUrl: toHttpsUrl(raw.ATT_FILE_NO_MAIN),
    ingredientsText,
    ingredients: parseIngredientNames(ingredientsText, name),
    nutrition: {
      weightG: toNumber(raw.INFO_WGT),
      energyKcal: toNumber(raw.INFO_ENG),
      carbsG: toNumber(raw.INFO_CAR),
      proteinG: toNumber(raw.INFO_PRO),
      fatG: toNumber(raw.INFO_FAT),
      sodiumMg: toNumber(raw.INFO_NA),
    },
    steps,
    sodiumTip: raw.RCP_NA_TIP?.trim() ?? "",
  };
}
