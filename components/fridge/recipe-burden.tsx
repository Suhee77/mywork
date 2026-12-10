"use client";

import Link from "next/link";

import { BurdenSummary, BurdenTable, burdenRows } from "@/components/fridge/burden-table";
import { Skeleton } from "@/components/ui/skeleton";
import type { PerServingNutrition } from "@/lib/family/burden";
import { familyMembersStore, useStoredList } from "@/lib/household/stored-list";

/** 상세 화면의 구성원별 부담. 목록 카드와 같은 표를 쓴다. */
export function RecipeBurden({ nutrition }: { nutrition: PerServingNutrition }) {
  const [members] = useStoredList(familyMembersStore);

  if (members === null) return <Skeleton className="h-24" />;
  if (members.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        <Link href="/" className="underline underline-offset-4">
          가족 구성원을 등록
        </Link>
        하면 누구에게 부담인지 보여 드립니다.
      </p>
    );
  }

  const rows = burdenRows(nutrition, members);
  return (
    <div className="flex flex-col gap-2">
      <BurdenSummary rows={rows} />
      <BurdenTable rows={rows} />
    </div>
  );
}
