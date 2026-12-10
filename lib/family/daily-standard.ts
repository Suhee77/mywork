import type { AgeBand, Sex } from "./members";

export type DailyStandard = {
  /** 나트륨 만성질환위험감소섭취량 (mg/일) */
  sodiumMg: number;
  /** 에너지 필요추정량 (kcal/일) */
  energyKcal: number;
};

// 보건복지부·한국영양학회, 2025 한국인 영양소 섭취기준 요약표.
// 나트륨은 성별과 무관하게 같은 값이다.
const SODIUM_MG: Record<AgeBand, number> = {
  "1-2": 1000,
  "3-5": 1500,
  "6-8": 1700,
  "9-11": 2000,
  "12-14": 2300,
  "15-18": 2300,
  "19-29": 2300,
  "30-49": 2300,
  "50-64": 2300,
  "65-74": 1900,
  "75+": 1800,
};

const ENERGY_KCAL: Record<Sex, Record<AgeBand, number>> = {
  male: {
    "1-2": 900,
    "3-5": 1400,
    "6-8": 1700,
    "9-11": 2000,
    "12-14": 2500,
    "15-18": 2700,
    "19-29": 2600,
    "30-49": 2500,
    "50-64": 2200,
    "65-74": 2000,
    "75+": 1900,
  },
  female: {
    "1-2": 900,
    "3-5": 1400,
    "6-8": 1500,
    "9-11": 1800,
    "12-14": 2000,
    "15-18": 2000,
    "19-29": 2000,
    "30-49": 1900,
    "50-64": 1700,
    "65-74": 1600,
    "75+": 1500,
  },
};

export function dailyStandard(ageBand: AgeBand, sex: Sex): DailyStandard {
  return { sodiumMg: SODIUM_MG[ageBand], energyKcal: ENERGY_KCAL[sex][ageBand] };
}
