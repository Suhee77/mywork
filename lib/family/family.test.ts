import { describe, expect, test } from "vitest";

import { memberBurden } from "@/lib/family/burden";
import { dailyStandard } from "@/lib/family/daily-standard";
import {
  AGE_BANDS,
  ageBandLabel,
  familyMemberLabels,
  type AgeBand,
  type FamilyMember,
} from "@/lib/family/members";

describe("가족 구성원 연령 구간", () => {
  test("선택지는 1–2세부터 75세 이상까지 11개 구간이다", () => {
    expect(AGE_BANDS.map(ageBandLabel)).toEqual([
      "1–2세",
      "3–5세",
      "6–8세",
      "9–11세",
      "12–14세",
      "15–18세",
      "19–29세",
      "30–49세",
      "50–64세",
      "65–74세",
      "75세 이상",
    ]);
  });
});

describe("가족 구성원 표시 이름", () => {
  test("연령 구간과 성별로 표시한다", () => {
    const members: FamilyMember[] = [
      { id: "a", ageBand: "75+", sex: "female" },
      { id: "b", ageBand: "30-49", sex: "male" },
    ];

    const labels = familyMemberLabels(members);

    expect(labels.get("a")).toBe("75세 이상 여성");
    expect(labels.get("b")).toBe("30–49세 남성");
  });

  test("같은 조합이 여럿이면 번호로 구분한다", () => {
    const members: FamilyMember[] = [
      { id: "a", ageBand: "9-11", sex: "female" },
      { id: "b", ageBand: "30-49", sex: "male" },
      { id: "c", ageBand: "9-11", sex: "female" },
    ];

    const labels = familyMemberLabels(members);

    expect(labels.get("a")).toBe("9–11세 여성 1");
    expect(labels.get("b")).toBe("30–49세 남성");
    expect(labels.get("c")).toBe("9–11세 여성 2");
  });
});

describe("하루 기준 (2025 한국인 영양소 섭취기준 요약표)", () => {
  // 보건복지부·한국영양학회, 2025 한국인 영양소 섭취기준 요약표
  // 에너지 필요추정량(kcal/일), 나트륨 만성질환위험감소섭취량(mg/일)
  const table: Record<AgeBand, { male: number; female: number; sodium: number }> =
    {
      "1-2": { male: 900, female: 900, sodium: 1000 },
      "3-5": { male: 1400, female: 1400, sodium: 1500 },
      "6-8": { male: 1700, female: 1500, sodium: 1700 },
      "9-11": { male: 2000, female: 1800, sodium: 2000 },
      "12-14": { male: 2500, female: 2000, sodium: 2300 },
      "15-18": { male: 2700, female: 2000, sodium: 2300 },
      "19-29": { male: 2600, female: 2000, sodium: 2300 },
      "30-49": { male: 2500, female: 1900, sodium: 2300 },
      "50-64": { male: 2200, female: 1700, sodium: 2300 },
      "65-74": { male: 2000, female: 1600, sodium: 1900 },
      "75+": { male: 1900, female: 1500, sodium: 1800 },
    };

  test.each(AGE_BANDS)("%s세 구간의 남녀 기준이 원문 요약표와 같다", (band) => {
    expect(dailyStandard(band, "male")).toEqual({
      energyKcal: table[band].male,
      sodiumMg: table[band].sodium,
    });
    expect(dailyStandard(band, "female")).toEqual({
      energyKcal: table[band].female,
      sodiumMg: table[band].sodium,
    });
  });
});

describe("구성원별 부담", () => {
  const grandmother: FamilyMember = { id: "g", ageBand: "75+", sex: "female" };

  test("1인분 값이 하루 기준의 몇 %인지 계산한다", () => {
    // 75세 이상 여성: 나트륨 1,800mg, 열량 1,500kcal
    const burden = memberBurden({ sodiumMg: 450, energyKcal: 300 }, grandmother);

    expect(burden.sodium?.percent).toBeCloseTo(25);
    expect(burden.energy?.percent).toBeCloseTo(20);
    expect(burden.sodium?.isBurden).toBe(false);
    expect(burden.energy?.isBurden).toBe(false);
  });

  test("33.3%를 넘으면 부담이고, 넘지 않으면 부담이 아니다", () => {
    // 1,800mg × 33.3% = 599.4mg, 1,500kcal × 33.3% = 499.5kcal
    const over = memberBurden({ sodiumMg: 600, energyKcal: 500 }, grandmother);
    const under = memberBurden({ sodiumMg: 599, energyKcal: 499 }, grandmother);

    expect(over.sodium?.isBurden).toBe(true);
    expect(over.energy?.isBurden).toBe(true);
    expect(under.sodium?.isBurden).toBe(false);
    expect(under.energy?.isBurden).toBe(false);
  });

  test("같은 레시피도 구성원의 하루 기준에 따라 부담 여부가 달라진다", () => {
    const father: FamilyMember = { id: "f", ageBand: "30-49", sex: "male" };
    // 700mg: 75세 이상 1,800mg의 38.9%, 30–49세 2,300mg의 30.4%
    const nutrition = { sodiumMg: 700, energyKcal: 100 };

    expect(memberBurden(nutrition, grandmother).sodium?.isBurden).toBe(true);
    expect(memberBurden(nutrition, father).sodium?.isBurden).toBe(false);
  });

  test("값이 비어 있으면 비율 없이 정보 없음으로 두고 부담으로 보지 않는다", () => {
    const burden = memberBurden(
      { sodiumMg: null, energyKcal: 900 },
      grandmother
    );

    expect(burden.sodium).toBeNull();
    expect(burden.energy?.isBurden).toBe(true);
  });
});
