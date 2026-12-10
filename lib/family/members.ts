export const AGE_BANDS = [
  "1-2",
  "3-5",
  "6-8",
  "9-11",
  "12-14",
  "15-18",
  "19-29",
  "30-49",
  "50-64",
  "65-74",
  "75+",
] as const;

export type AgeBand = (typeof AGE_BANDS)[number];

export const SEXES = ["female", "male"] as const;

export type Sex = (typeof SEXES)[number];

export type FamilyMember = {
  id: string;
  ageBand: AgeBand;
  sex: Sex;
};

export const MAX_FAMILY_MEMBERS = 10;

export function ageBandLabel(ageBand: AgeBand): string {
  return ageBand === "75+" ? "75세 이상" : `${ageBand.replace("-", "–")}세`;
}

export function sexLabel(sex: Sex): string {
  return sex === "female" ? "여성" : "남성";
}

/** Labels such as "75세 이상 여성", numbered when the same combination repeats. */
export function familyMemberLabels(
  members: readonly FamilyMember[]
): Map<string, string> {
  const baseLabel = (member: FamilyMember) =>
    `${ageBandLabel(member.ageBand)} ${sexLabel(member.sex)}`;

  const totals = new Map<string, number>();
  for (const member of members) {
    const base = baseLabel(member);
    totals.set(base, (totals.get(base) ?? 0) + 1);
  }

  const seen = new Map<string, number>();
  const labels = new Map<string, string>();
  for (const member of members) {
    const base = baseLabel(member);
    if (totals.get(base) === 1) {
      labels.set(member.id, base);
      continue;
    }
    const order = (seen.get(base) ?? 0) + 1;
    seen.set(base, order);
    labels.set(member.id, `${base} ${order}`);
  }
  return labels;
}
