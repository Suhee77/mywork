import { TriangleAlertIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  memberBurden,
  type DailyShare,
  type PerServingNutrition,
} from "@/lib/family/burden";
import { familyMemberLabels, type FamilyMember } from "@/lib/family/members";

type MemberRow = {
  id: string;
  label: string;
  sodium: DailyShare;
  energy: DailyShare;
};

export function burdenRows(
  nutrition: PerServingNutrition,
  members: readonly FamilyMember[]
): MemberRow[] {
  const labels = familyMemberLabels(members);
  return members.map((member) => ({
    id: member.id,
    label: labels.get(member.id) ?? "",
    ...memberBurden(nutrition, member),
  }));
}

/** "75세 이상 여성(나트륨), 9–11세 남성(나트륨·열량)" or null when nobody is burdened. */
export function burdenedMembersText(rows: readonly MemberRow[]): string | null {
  const parts = rows.flatMap((row) => {
    const items = [
      row.sodium?.isBurden ? "나트륨" : null,
      row.energy?.isBurden ? "열량" : null,
    ].filter(Boolean);
    return items.length ? [`${row.label}(${items.join("·")})`] : [];
  });
  return parts.length ? parts.join(", ") : null;
}

export function BurdenSummary({ rows }: { rows: readonly MemberRow[] }) {
  const text = burdenedMembersText(rows);
  if (!text) {
    return <p className="text-sm text-muted-foreground">부담인 구성원 없음</p>;
  }
  return (
    <p className="flex items-start gap-1.5 text-sm font-medium text-destructive">
      <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>부담인 구성원: {text}</span>
    </p>
  );
}

function ShareCell({ share }: { share: DailyShare }) {
  if (share === null) {
    return <td className="py-1.5 text-right text-muted-foreground">정보 없음</td>;
  }
  return (
    <td className="py-1.5 text-right">
      <span className="inline-flex items-center justify-end gap-1.5">
        {share.isBurden && (
          <Badge variant="destructive">
            <TriangleAlertIcon data-icon="inline-start" aria-hidden />
            부담
          </Badge>
        )}
        <span className={share.isBurden ? "font-semibold text-destructive" : undefined}>
          {Math.round(share.percent)}%
        </span>
      </span>
    </td>
  );
}

/** 1인분이 구성원별 하루 기준의 몇 %인지 보여 주는 표. */
export function BurdenTable({ rows }: { rows: readonly MemberRow[] }) {
  return (
    <table className="w-full text-sm tabular-nums">
      <caption className="sr-only">1인분이 구성원별 하루 기준에서 차지하는 비율</caption>
      <thead className="text-xs text-muted-foreground">
        <tr>
          <th scope="col" className="py-1 text-left font-normal">
            구성원
          </th>
          <th scope="col" className="py-1 text-right font-normal">
            나트륨
          </th>
          <th scope="col" className="py-1 text-right font-normal">
            열량
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className="border-t">
            <th scope="row" className="py-1.5 text-left font-normal">
              {row.label}
            </th>
            <ShareCell share={row.sodium} />
            <ShareCell share={row.energy} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}
