import { ArrowLeftIcon, LeafIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RecipeBurden } from "@/components/fridge/recipe-burden";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { findRecipe } from "@/lib/recipes/recipe-store";

export async function generateMetadata({
  params,
}: PageProps<"/recipes/[id]">): Promise<Metadata> {
  const recipe = await findRecipe((await params).id);
  return { title: recipe ? `${recipe.name} · 우리집 냉장고 요리 추천` : undefined };
}

function formatAmount(value: number | null, unit: string) {
  return value === null ? "정보 없음" : `${value.toLocaleString("ko-KR")}${unit}`;
}

export default async function RecipePage({ params }: PageProps<"/recipes/[id]">) {
  const recipe = await findRecipe((await params).id);
  if (!recipe) notFound();

  const { nutrition } = recipe;
  const nutritionRows = [
    ["열량", formatAmount(nutrition.energyKcal, "kcal")],
    ["탄수화물", formatAmount(nutrition.carbsG, "g")],
    ["단백질", formatAmount(nutrition.proteinG, "g")],
    ["지방", formatAmount(nutrition.fatG, "g")],
    ["나트륨", formatAmount(nutrition.sodiumMg, "mg")],
  ];

  return (
    <article className="flex flex-col gap-6">
      <div>
        <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ArrowLeftIcon data-icon="inline-start" />
          목록으로
        </Link>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {recipe.imageUrl && (
          <Image
            src={recipe.imageUrl}
            alt={recipe.name}
            width={320}
            height={240}
            priority
            className="aspect-4/3 w-full rounded-2xl object-cover sm:w-80"
          />
        )}
        <div className="flex flex-col gap-2">
          <Badge variant="secondary">{recipe.category}</Badge>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            {recipe.name}
          </h1>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>가족 구성원별 부담</h2>
            </CardTitle>
            <CardDescription>
              1인분이 각자의 하루 기준에서 차지하는 비율입니다. 3분의 1(33.3%)을 넘으면
              부담으로 표시합니다.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RecipeBurden
              nutrition={{ sodiumMg: nutrition.sodiumMg, energyKcal: nutrition.energyKcal }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>1인분 영양값</h2>
            </CardTitle>
            {nutrition.weightG !== null && (
              <CardDescription>1인분 {nutrition.weightG}g 기준</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm tabular-nums">
              {nutritionRows.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>재료</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm whitespace-pre-line">
            {recipe.ingredientsText || "정보 없음"}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>조리 순서</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="flex flex-col gap-4">
            {recipe.steps.map((step, index) => (
              <li key={index} className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="flex flex-1 gap-3">
                  <span className="font-semibold tabular-nums">{index + 1}.</span>
                  <p className="text-sm">{step.text}</p>
                </div>
                {step.imageUrl && (
                  <Image
                    src={step.imageUrl}
                    alt={`조리 순서 ${index + 1}`}
                    width={200}
                    height={150}
                    className="aspect-4/3 w-full rounded-lg object-cover sm:w-48"
                  />
                )}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {recipe.sodiumTip && (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2 className="flex items-center gap-2">
                <LeafIcon aria-hidden className="size-4" />
                저감 조리 팁
              </h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-line">{recipe.sodiumTip}</p>
          </CardContent>
        </Card>
      )}
    </article>
  );
}
