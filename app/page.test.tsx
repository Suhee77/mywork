import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import Home from "@/app/page";

test("홈 화면은 가족 구성원, 냉장고 재료, 레시피 영역을 보여 준다", async () => {
  vi.stubGlobal("fetch", vi.fn());
  render(<Home />);

  expect(
    await screen.findByRole("heading", { name: "가족 구성원" })
  ).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "냉장고 재료" })).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "만들 수 있는 레시피" })
  ).toBeInTheDocument();
  vi.unstubAllGlobals();
});
