import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { HomeScreen } from "@/components/fridge/home-screen";
import type { FamilyMember } from "@/lib/family/members";
import type { RecipeSearchResult, RecipeSummary } from "@/lib/recipes/search";

const MEMBERS_KEY = "fridge-recipe:family-members";
const INGREDIENTS_KEY = "fridge-recipe:fridge-ingredients";

const grandmother: FamilyMember = { id: "g", ageBand: "75+", sex: "female" };
const father: FamilyMember = { id: "f", ageBand: "30-49", sex: "male" };

function summary(overrides: Partial<RecipeSummary>): RecipeSummary {
  return {
    id: "28",
    name: "새우두부계란찜",
    category: "반찬",
    imageUrl: "https://www.foodsafetykorea.go.kr/uploadimg/cook/10_00028_2.png",
    matchedFridgeIngredients: ["두부"],
    missingIngredientCount: 3,
    sodiumMg: 99,
    energyKcal: 220,
    ...overrides,
  };
}

let searchResponse: () => Promise<Response>;
const fetchMock = vi.fn((input: RequestInfo | URL) => {
  void input;
  return searchResponse();
});

function respondWith(result: RecipeSearchResult) {
  searchResponse = async () => Response.json(result);
}

function seed(members: FamilyMember[], ingredients: string[]) {
  window.localStorage.setItem(MEMBERS_KEY, JSON.stringify(members));
  window.localStorage.setItem(INGREDIENTS_KEY, JSON.stringify(ingredients));
}

beforeEach(() => {
  window.localStorage.clear();
  respondWith({ recipes: [], unmatchedFridgeIngredients: [] });
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockClear();
});

describe("기본 설정", () => {
  test("저장된 값이 없는 첫 방문에는 기본 가족 구성원과 냉장고 재료가 채워져 있다", async () => {
    render(<HomeScreen />);

    const members = await screen.findByRole("list", { name: "가족 구성원 목록" });
    expect(within(members).getAllByRole("listitem")).toHaveLength(4);
    expect(within(members).getByText("9–11세 여성")).toBeInTheDocument();
    const fridge = screen.getByRole("list", { name: "냉장고 재료 목록" });
    expect(within(fridge).getByText("달걀")).toBeInTheDocument();
    expect(within(fridge).getByText("대파")).toBeInTheDocument();
  });

  test("기본값을 모두 지우면 다시 열어도 기본값이 되살아나지 않는다", async () => {
    const user = userEvent.setup();
    const first = render(<HomeScreen />);

    await user.click(await screen.findByRole("button", { name: "달걀 지우기" }));
    await user.click(screen.getByRole("button", { name: "대파 지우기" }));
    first.unmount();

    render(<HomeScreen />);
    await screen.findByRole("heading", { name: "냉장고 재료" });
    expect(screen.queryByRole("button", { name: "달걀 지우기" })).not.toBeInTheDocument();
  });
});

describe("가족 구성원", () => {
  test("구성원이 한 명도 없으면 레시피 목록 대신 구성원을 먼저 등록하라는 안내가 보인다", async () => {
    seed([], ["두부"]);
    respondWith({ recipes: [summary({})], unmatchedFridgeIngredients: [] });

    render(<HomeScreen />);

    expect(
      await screen.findByText("가족 구성원을 먼저 등록해 주세요")
    ).toBeInTheDocument();
    expect(screen.queryByText("새우두부계란찜")).not.toBeInTheDocument();
  });

  test("연령 구간과 성별을 골라 구성원을 추가하면 '75세 이상 여성'처럼 표시된다", async () => {
    const user = userEvent.setup();
    seed([], []);
    render(<HomeScreen />);

    await user.click(await screen.findByRole("combobox", { name: "연령 구간" }));
    await user.click(await screen.findByRole("option", { name: "75세 이상" }));
    await user.click(screen.getByRole("button", { name: "여성" }));
    await user.click(screen.getByRole("button", { name: "구성원 추가" }));

    const list = screen.getByRole("list", { name: "가족 구성원 목록" });
    expect(within(list).getByText("75세 이상 여성")).toBeInTheDocument();
  });

  test("구성원을 삭제하면 이미 보이는 레시피의 부담 표시가 바로 바뀐다", async () => {
    const user = userEvent.setup();
    seed([grandmother, father], ["두부"]);
    // 700mg: 75세 이상 여성 기준 1,800mg의 39%(부담), 30–49세 남성 기준 2,300mg의 30%
    respondWith({
      recipes: [summary({ sodiumMg: 700 })],
      unmatchedFridgeIngredients: [],
    });
    render(<HomeScreen />);

    const card = await screen.findByRole("article", { name: "새우두부계란찜" });
    expect(within(card).getByText(/부담인 구성원: 75세 이상 여성/)).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "75세 이상 여성 삭제" })
    );

    expect(within(card).queryByText(/부담인 구성원:/)).not.toBeInTheDocument();
    expect(within(card).getByText("부담인 구성원 없음")).toBeInTheDocument();
  });

  test("다시 열어도 같은 브라우저에서는 구성원과 냉장고 재료가 그대로 남아 있다", async () => {
    const user = userEvent.setup();
    seed([grandmother], []);
    const first = render(<HomeScreen />);

    await user.type(await screen.findByRole("textbox", { name: "냉장고 재료" }), "두부{Enter}");
    first.unmount();

    render(<HomeScreen />);

    expect(
      await screen.findByRole("list", { name: "가족 구성원 목록" })
    ).toHaveTextContent("75세 이상 여성");
    expect(
      screen.getByRole("list", { name: "냉장고 재료 목록" })
    ).toHaveTextContent("두부");
  });
});

describe("냉장고 재료", () => {
  test("재료를 입력해 추가하고 하나씩 지울 수 있으며 같은 이름은 두 번 들어가지 않는다", async () => {
    const user = userEvent.setup();
    seed([grandmother], []);
    render(<HomeScreen />);

    const input = await screen.findByRole("textbox", { name: "냉장고 재료" });
    await user.type(input, "두부{Enter}");
    await user.type(input, "달걀{Enter}");
    await user.type(input, " 두부 {Enter}");

    const list = screen.getByRole("list", { name: "냉장고 재료 목록" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "두부 지우기" }));
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    expect(list).toHaveTextContent("달걀");
  });

  test("일치하는 레시피가 없는 재료 옆에 '일치하는 레시피 없음'이 보인다", async () => {
    seed([grandmother], ["두부", "용과"]);
    respondWith({
      recipes: [summary({})],
      unmatchedFridgeIngredients: ["용과"],
    });
    render(<HomeScreen />);

    const list = screen.getByRole("list", { name: "냉장고 재료 목록" });
    const items = await within(list).findAllByRole("listitem");
    await waitFor(() =>
      expect(items[1]).toHaveTextContent("일치하는 레시피 없음")
    );
    expect(items[0]).not.toHaveTextContent("일치하는 레시피 없음");
  });
});

describe("레시피 목록", () => {
  test("입력한 재료로 찾은 레시피마다 메뉴 이름, 이미지, 요리 종류, 있는 재료가 보인다", async () => {
    seed([grandmother], ["두부", "달걀"]);
    respondWith({
      recipes: [summary({ matchedFridgeIngredients: ["두부", "달걀"] })],
      unmatchedFridgeIngredients: [],
    });
    render(<HomeScreen />);

    const card = await screen.findByRole("article", { name: "새우두부계란찜" });
    expect(within(card).getByRole("img", { name: "새우두부계란찜" })).toBeInTheDocument();
    expect(within(card).getByText("반찬")).toBeInTheDocument();
    expect(within(card).getByText("있는 재료: 두부, 달걀")).toBeInTheDocument();

    const url = new URL(String(fetchMock.mock.calls[0][0]), "http://localhost");
    expect(url.pathname).toBe("/api/recipes");
    expect(url.searchParams.getAll("ingredient")).toEqual(["두부", "달걀"]);
  });

  test("재료를 하나도 입력하지 않았으면 빈 상태 안내가 보인다", async () => {
    seed([grandmother], []);
    render(<HomeScreen />);

    expect(
      await screen.findByText("냉장고 재료를 입력해 주세요")
    ).toBeInTheDocument();
  });

  test("일치하는 레시피가 없으면 빈 상태 안내가 보인다", async () => {
    seed([grandmother], ["용과"]);
    respondWith({ recipes: [], unmatchedFridgeIngredients: ["용과"] });
    render(<HomeScreen />);

    expect(
      await screen.findByText("이 재료로 만들 수 있는 레시피가 없습니다")
    ).toBeInTheDocument();
  });

  test("레시피 데이터를 불러오지 못하면 오류와 다시 시도 버튼이 보이고, 다시 시도하면 목록이 나온다", async () => {
    const user = userEvent.setup();
    seed([grandmother], ["두부"]);
    searchResponse = async () => new Response("error", { status: 500 });
    render(<HomeScreen />);

    expect(
      await screen.findByText("레시피를 불러오지 못했습니다")
    ).toBeInTheDocument();

    respondWith({ recipes: [summary({})], unmatchedFridgeIngredients: [] });
    await user.click(screen.getByRole("button", { name: "다시 시도" }));

    expect(
      await screen.findByRole("article", { name: "새우두부계란찜" })
    ).toBeInTheDocument();
  });
});

describe("부담 표시", () => {
  test("레시피마다 구성원별로 1인분 나트륨·열량이 하루 기준의 몇 %인지 보인다", async () => {
    seed([grandmother], ["두부"]);
    // 75세 이상 여성: 450 / 1,800mg = 25%, 300 / 1,500kcal = 20%
    respondWith({
      recipes: [summary({ sodiumMg: 450, energyKcal: 300 })],
      unmatchedFridgeIngredients: [],
    });
    render(<HomeScreen />);

    const card = await screen.findByRole("article", { name: "새우두부계란찜" });
    const row = within(card).getByRole("row", { name: /75세 이상 여성/ });
    expect(row).toHaveTextContent("25%");
    expect(row).toHaveTextContent("20%");
    expect(within(row).queryByText("부담")).not.toBeInTheDocument();
  });

  test("33.3%를 넘는 항목은 글자로도 '부담'이 표시되고, 펼치지 않아도 누구에게 부담인지 보인다", async () => {
    seed([grandmother, father], ["두부"]);
    // 나트륨 700mg: 75세 이상 여성 39%(부담), 30–49세 남성 30%
    respondWith({
      recipes: [summary({ sodiumMg: 700, energyKcal: 300 })],
      unmatchedFridgeIngredients: [],
    });
    render(<HomeScreen />);

    const card = await screen.findByRole("article", { name: "새우두부계란찜" });
    expect(
      within(card).getByText("부담인 구성원: 75세 이상 여성(나트륨)")
    ).toBeInTheDocument();

    const burdened = within(card).getByRole("row", { name: /75세 이상 여성/ });
    const fine = within(card).getByRole("row", { name: /30–49세 남성/ });
    expect(within(burdened).getByText("부담")).toBeInTheDocument();
    expect(within(fine).queryByText("부담")).not.toBeInTheDocument();
  });

  test("나트륨이나 열량 값이 비어 있으면 '정보 없음'을 보여 주고 부담으로 표시하지 않는다", async () => {
    seed([grandmother], ["두부"]);
    respondWith({
      recipes: [summary({ sodiumMg: null, energyKcal: 300 })],
      unmatchedFridgeIngredients: [],
    });
    render(<HomeScreen />);

    const card = await screen.findByRole("article", { name: "새우두부계란찜" });
    const row = within(card).getByRole("row", { name: /75세 이상 여성/ });
    expect(row).toHaveTextContent("정보 없음");
    expect(within(row).queryByText("부담")).not.toBeInTheDocument();
  });
});

// Keeps React from warning about updates outside act() in async effects.
afterEach(async () => {
  await act(async () => {});
});
