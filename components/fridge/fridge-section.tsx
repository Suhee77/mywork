"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function FridgeSection({
  ingredients,
  unmatched,
  onChange,
}: {
  ingredients: readonly string[];
  /** 어떤 레시피와도 일치하지 않은 재료 */
  unmatched: ReadonlySet<string>;
  onChange: (ingredients: string[]) => void;
}) {
  const inputId = useId();
  const [draft, setDraft] = useState("");

  const add = () => {
    const name = draft.trim().replace(/\s+/g, " ");
    setDraft("");
    if (!name || ingredients.includes(name)) return;
    onChange([...ingredients, name]);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>냉장고 재료</h2>
        </CardTitle>
        <CardDescription>
          가지고 있는 재료 이름을 하나씩 입력하세요. 예: 두부, 달걀, 대파
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <Field className="flex-1">
            <FieldLabel htmlFor={inputId}>냉장고 재료</FieldLabel>
            <Input
              id={inputId}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="재료 이름"
              autoComplete="off"
            />
          </Field>
          <Button type="submit" variant="secondary">
            <PlusIcon data-icon="inline-start" />
            추가
          </Button>
        </form>
        {ingredients.length > 0 && (
          <ul aria-label="냉장고 재료 목록" className="flex flex-wrap gap-2">
            {ingredients.map((name) => (
              <li
                key={name}
                className="flex items-center gap-1 rounded-4xl border bg-input/30 py-1 pr-1 pl-3 text-sm"
              >
                <span>{name}</span>
                {unmatched.has(name) && (
                  <span className="text-xs text-muted-foreground">
                    · 일치하는 레시피 없음
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`${name} 지우기`}
                  onClick={() => onChange(ingredients.filter((i) => i !== name))}
                >
                  <XIcon />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
