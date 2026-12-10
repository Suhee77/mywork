"use client";

import { RefreshCwIcon, SearchXIcon, UsersIcon, UtensilsIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";

import { BurdenSummary, BurdenTable, burdenRows } from "@/components/fridge/burden-table";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import type { FamilyMember } from "@/lib/family/members";
import type { RecipeSummary } from "@/lib/recipes/search";

const PAGE_SIZE = 20;

export type RecipeListState =
  | { status: "no-ingredients" }
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  | { status: "ready"; recipes: RecipeSummary[] };

function RecipeCard({
  recipe,
  members,
}: {
  recipe: RecipeSummary;
  members: readonly FamilyMember[];
}) {
  const titleId = useId();
  const rows = burdenRows(
    { sodiumMg: recipe.sodiumMg, energyKcal: recipe.energyKcal },
    members
  );

  return (
    <article aria-labelledby={titleId} className="flex">
    <Card size="sm" className="flex-1">
      <CardHeader>
        <div className="flex gap-3">
          {recipe.imageUrl ? (
            <Image
              src={recipe.imageUrl}
              alt={recipe.name}
              width={80}
              height={80}
              className="size-20 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <div className="flex size-20 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <UtensilsIcon aria-hidden />
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-1.5">
            <CardTitle>
              <h3 id={titleId}>
                <Link href={`/recipes/${recipe.id}`} className="hover:underline">
                  {recipe.name}
                </Link>
              </h3>
            </CardTitle>
            <div>
              <Badge variant="secondary">{recipe.category}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              있는 재료: {recipe.matchedFridgeIngredients.join(", ")}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <BurdenSummary rows={rows} />
        <BurdenTable rows={rows} />
      </CardContent>
    </Card>
    </article>
  );
}

function ResultsEmpty({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function RecipeList({
  recipes,
  members,
}: {
  recipes: RecipeSummary[];
  members: readonly FamilyMember[];
}) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        레시피 {recipes.length}개 · 겹치는 재료가 많은 순
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {recipes.slice(0, visible).map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} members={members} />
        ))}
      </div>
      {visible < recipes.length && (
        <Button variant="outline" onClick={() => setVisible((n) => n + PAGE_SIZE)}>
          더 보기
        </Button>
      )}
    </div>
  );
}

export function RecipeResults({
  members,
  state,
}: {
  members: readonly FamilyMember[];
  state: RecipeListState;
}) {
  return (
    <section aria-labelledby="recipe-results-title" className="flex flex-col gap-3">
      <h2 id="recipe-results-title" className="font-heading text-lg font-semibold">
        만들 수 있는 레시피
      </h2>
      {members.length === 0 ? (
        <ResultsEmpty
          icon={<UsersIcon />}
          title="가족 구성원을 먼저 등록해 주세요"
          description="구성원을 등록하면 레시피마다 누구에게 부담인지 함께 보여 드립니다."
        />
      ) : state.status === "no-ingredients" ? (
        <ResultsEmpty
          icon={<UtensilsIcon />}
          title="냉장고 재료를 입력해 주세요"
          description="재료 이름을 하나 이상 넣으면 그 재료가 들어간 레시피를 찾아 드립니다."
        />
      ) : state.status === "loading" ? (
        <div className="grid gap-3 md:grid-cols-2" aria-label="레시피를 찾는 중">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      ) : state.status === "error" ? (
        <Alert variant="destructive">
          <AlertTitle>레시피를 불러오지 못했습니다</AlertTitle>
          <AlertDescription>잠시 후 다시 시도해 주세요.</AlertDescription>
          <AlertAction>
            <Button variant="outline" size="sm" onClick={state.retry}>
              <RefreshCwIcon data-icon="inline-start" />
              다시 시도
            </Button>
          </AlertAction>
        </Alert>
      ) : state.recipes.length === 0 ? (
        <ResultsEmpty
          icon={<SearchXIcon />}
          title="이 재료로 만들 수 있는 레시피가 없습니다"
          description="다른 재료를 더 넣거나 이름을 바꿔 보세요. 예: 계란 → 달걀"
        />
      ) : (
        <RecipeList
          key={state.recipes.map((r) => r.id).join(",")}
          recipes={state.recipes}
          members={members}
        />
      )}
    </section>
  );
}
