import { dailyStandard } from "./daily-standard";
import type { FamilyMember } from "./members";

/** 한 끼 몫: 하루 기준의 3분의 1. */
export const BURDEN_THRESHOLD_PERCENT = 33.3;

export type PerServingNutrition = {
  sodiumMg: number | null;
  energyKcal: number | null;
};

/** null means the recipe has no value for this nutrient. */
export type DailyShare = { percent: number; isBurden: boolean } | null;

export type MemberBurden = {
  sodium: DailyShare;
  energy: DailyShare;
};

function share(value: number | null, daily: number): DailyShare {
  if (value === null) return null;
  const percent = (value / daily) * 100;
  return { percent, isBurden: percent > BURDEN_THRESHOLD_PERCENT };
}

export function memberBurden(
  nutrition: PerServingNutrition,
  member: FamilyMember
): MemberBurden {
  const standard = dailyStandard(member.ageBand, member.sex);
  return {
    sodium: share(nutrition.sodiumMg, standard.sodiumMg),
    energy: share(nutrition.energyKcal, standard.energyKcal),
  };
}
