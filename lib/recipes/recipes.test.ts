import { describe, expect, test } from "vitest";

import {
  normalizeRecipe,
  parseIngredientNames,
  type Recipe,
} from "@/lib/recipes/recipe";
import { fridgeIngredientMatches, searchRecipes } from "@/lib/recipes/search";

describe("재료 원문에서 재료 이름 뽑기", () => {
  test("수량과 괄호를 떼고, 첫 줄의 메뉴 이름과 소제목은 재료로 보지 않는다", () => {
    // 식품안전나라 COOKRCP01 샘플 응답(새우두부계란찜)의 재료 원문
    const text =
      "새우두부계란찜\n연두부 75g(3/4모), 칵테일새우 20g(5마리), 달걀 30g(1/2개), 생크림 13g(1큰술), 설탕 5g(1작은술), 무염버터 5g(1작은술)\n고명\n시금치 10g(3줄기)";

    expect(parseIngredientNames(text, "새우두부계란찜")).toEqual([
      "연두부",
      "칵테일새우",
      "달걀",
      "생크림",
      "설탕",
      "무염버터",
      "시금치",
    ]);
  });

  test("'●소제목 :' 뒤의 재료와 '재료' 머리말 뒤의 재료를 읽고 빈 항목은 버린다", () => {
    const text =
      "●오이무침 :\n오이 70g(1/3개), 다진 땅콩 10g(1큰술)\n●양념장 : 간장 5g, , 식초 4g\n재료 바나나(150g), 배추김치(줄기부분) 30";

    expect(parseIngredientNames(text, "오이무침")).toEqual([
      "오이",
      "다진 땅콩",
      "간장",
      "식초",
      "바나나",
      "배추김치",
    ]);
  });

  test("여러 소제목에 같은 재료가 나와도 한 번만 센다", () => {
    const text = "●주재료 : 두부 100g, 소금 1g\n●양념장 : 간장 5g, 소금 0.5g";

    expect(parseIngredientNames(text, "두부조림")).toEqual(["두부", "소금", "간장"]);
  });

  test("'[소제목]'은 재료를 나누는 자리로 보고, '적당량'·'약간' 같은 분량 표현은 뗀다", () => {
    const text =
      "쇠고기 100g, 소금 적당량[쇠고기밑간] 간장 5g, 후춧가루 약간\n[추가 재료] 오징어 50g";

    expect(parseIngredientNames(text, "쇠고기볶음")).toEqual([
      "쇠고기",
      "소금",
      "간장",
      "후춧가루",
      "오징어",
    ]);
  });
});

describe("원본 레코드 정리", () => {
  const raw = {
    RCP_SEQ: "28",
    RCP_NM: "새우두부계란찜",
    RCP_PAT2: "반찬",
    ATT_FILE_NO_MAIN: "http://www.foodsafetykorea.go.kr/uploadimg/cook/10_00028_2.png",
    RCP_PARTS_DTLS: "연두부 75g(3/4모), 달걀 30g(1/2개)",
    INFO_WGT: "",
    INFO_ENG: "220",
    INFO_CAR: "3",
    INFO_PRO: "14",
    INFO_FAT: "17",
    INFO_NA: "99",
    MANUAL01: "1. 손질된 새우를 끓는 물에\n데쳐 건진다.a",
    MANUAL_IMG01: "http://www.foodsafetykorea.go.kr/uploadimg/cook/20_00028_1.png",
    MANUAL02: "2. 달걀을 푼다.",
    MANUAL_IMG02: "",
    MANUAL03: "",
    MANUAL_IMG03: "",
    RCP_NA_TIP: "새우를 넣어 감칠맛을 더했다.",
  };

  test("영양값은 숫자로, 비어 있는 값은 null로 바꾼다", () => {
    const recipe = normalizeRecipe(raw);

    expect(recipe.nutrition).toEqual({
      weightG: null,
      energyKcal: 220,
      carbsG: 3,
      proteinG: 14,
      fatG: 17,
      sodiumMg: 99,
    });
  });

  test("이미지 주소는 https로 바꾼다", () => {
    const recipe = normalizeRecipe(raw);

    expect(recipe.imageUrl).toBe(
      "https://www.foodsafetykorea.go.kr/uploadimg/cook/10_00028_2.png"
    );
    expect(recipe.steps[0].imageUrl).toBe(
      "https://www.foodsafetykorea.go.kr/uploadimg/cook/20_00028_1.png"
    );
  });

  test("조리 순서는 번호와 끝에 붙은 군더더기 글자를 떼고, 빈 순서는 버린다", () => {
    const recipe = normalizeRecipe(raw);

    expect(recipe.steps).toEqual([
      { text: "손질된 새우를 끓는 물에 데쳐 건진다.", imageUrl: expect.any(String) },
      { text: "달걀을 푼다.", imageUrl: null },
    ]);
  });
});

describe("냉장고 재료와 레시피 재료의 일치", () => {
  test("입력한 이름이 레시피 재료 이름 안에 들어 있으면 일치한다", () => {
    expect(fridgeIngredientMatches("두부", "연두부")).toBe(true);
    expect(fridgeIngredientMatches("땅콩", "다진 땅콩")).toBe(true);
    expect(fridgeIngredientMatches("연두부", "두부")).toBe(false);
  });

  test("달걀과 계란은 같은 재료로 본다", () => {
    expect(fridgeIngredientMatches("달걀", "계란")).toBe(true);
    expect(fridgeIngredientMatches("계란", "달걀")).toBe(true);
    expect(fridgeIngredientMatches("계란", "메추리알")).toBe(false);
  });

  test("파와 대파는 같은 재료로 본다", () => {
    expect(fridgeIngredientMatches("파", "대파")).toBe(true);
    expect(fridgeIngredientMatches("대파", "파")).toBe(true);
    expect(fridgeIngredientMatches("대파", "다진 파")).toBe(true);
  });

  test("대파로 입력해도 파프리카와는 일치하지 않는다", () => {
    expect(fridgeIngredientMatches("대파", "파프리카")).toBe(false);
  });
});

describe("냉장고 재료로 레시피 찾기", () => {
  const recipe = (id: string, ingredients: string[]): Recipe => ({
    id,
    name: `레시피 ${id}`,
    category: "반찬",
    imageUrl: null,
    ingredientsText: ingredients.join(", "),
    ingredients,
    nutrition: {
      weightG: null,
      energyKcal: 100,
      carbsG: null,
      proteinG: null,
      fatG: null,
      sodiumMg: 200,
    },
    steps: [],
    sodiumTip: "",
  });

  const recipes = [
    recipe("one-match", ["두부", "간장"]),
    recipe("two-matches-many-missing", ["두부", "계란", "새우", "버섯", "소금"]),
    recipe("no-match", ["쇠고기", "무"]),
    recipe("two-matches-few-missing", ["연두부", "달걀", "소금"]),
  ];

  test("재료가 하나 이상 들어간 레시피만, 많이 겹치는 순으로, 같으면 더 필요한 재료가 적은 순으로 나온다", () => {
    const result = searchRecipes(recipes, ["두부", "달걀"]);

    expect(result.recipes.map((r) => r.id)).toEqual([
      "two-matches-few-missing",
      "two-matches-many-missing",
      "one-match",
    ]);
  });

  test("레시피마다 입력한 재료 중 있는 재료를 알려 준다", () => {
    const result = searchRecipes(recipes, ["두부", "달걀", "당근"]);
    const first = result.recipes[0];

    expect(first.matchedFridgeIngredients).toEqual(["두부", "달걀"]);
    expect(first.missingIngredientCount).toBe(1);
    expect(first.sodiumMg).toBe(200);
  });

  test("어떤 레시피에도 들어 있지 않은 재료를 따로 알려 준다", () => {
    const result = searchRecipes(recipes, ["두부", "당근"]);

    expect(result.unmatchedFridgeIngredients).toEqual(["당근"]);
  });

  test("재료를 입력하지 않으면 레시피가 나오지 않는다", () => {
    expect(searchRecipes(recipes, []).recipes).toEqual([]);
  });
});
