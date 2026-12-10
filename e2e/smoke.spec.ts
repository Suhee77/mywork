import { expect, test } from "@playwright/test";

test("홈 화면이 열리고 가족 구성원과 냉장고 재료 영역이 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("우리집 냉장고 요리 추천");
  await expect(page.getByRole("heading", { name: "가족 구성원" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "냉장고 재료" })).toBeVisible();
});
