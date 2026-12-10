"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  AGE_BANDS,
  MAX_FAMILY_MEMBERS,
  SEXES,
  ageBandLabel,
  familyMemberLabels,
  sexLabel,
  type AgeBand,
  type FamilyMember,
  type Sex,
} from "@/lib/family/members";

const AGE_BAND_ITEMS = AGE_BANDS.map((band) => ({
  value: band,
  label: ageBandLabel(band),
}));

function AgeBandSelect({
  id,
  label,
  value,
  onChange,
}: {
  id?: string;
  label: string;
  value: AgeBand | null;
  onChange: (value: AgeBand) => void;
}) {
  return (
    <Select
      items={AGE_BAND_ITEMS}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next);
      }}
    >
      <SelectTrigger id={id} aria-label={label} className="min-w-32">
        <SelectValue placeholder="선택" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {AGE_BAND_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function SexToggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Sex;
  onChange: (value: Sex) => void;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      variant="outline"
      spacing={0}
      value={[value]}
      onValueChange={(next) => {
        const picked = next[0] as Sex | undefined;
        if (picked) onChange(picked);
      }}
    >
      {SEXES.map((sex) => (
        <ToggleGroupItem key={sex} value={sex}>
          {sexLabel(sex)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function FamilySection({
  members,
  onChange,
}: {
  members: readonly FamilyMember[];
  onChange: (members: FamilyMember[]) => void;
}) {
  const ageFieldId = useId();
  const [ageBand, setAgeBand] = useState<AgeBand | null>(null);
  const [sex, setSex] = useState<Sex>("female");
  const labels = familyMemberLabels(members);
  const isFull = members.length >= MAX_FAMILY_MEMBERS;

  const update = (id: string, patch: Partial<FamilyMember>) =>
    onChange(members.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  const add = () => {
    if (!ageBand || isFull) return;
    // crypto.randomUUID needs a secure context, which a phone on the LAN lacks.
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    onChange([...members, { id, ageBand, sex }]);
    setAgeBand(null);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>가족 구성원</h2>
        </CardTitle>
        <CardDescription>
          연령 구간과 성별로 하루 기준을 정합니다. 이름은 받지 않습니다.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {members.length > 0 && (
          <ul aria-label="가족 구성원 목록" className="flex flex-col gap-2">
            {members.map((member) => {
              const label = labels.get(member.id) ?? "";
              return (
                <li
                  key={member.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg border p-3"
                >
                  <span className="flex-1 text-sm font-medium">{label}</span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${label} 삭제`}
                    className="sm:order-last"
                    onClick={() => onChange(members.filter((m) => m.id !== member.id))}
                  >
                    <Trash2Icon />
                  </Button>
                  <div className="flex basis-full flex-wrap items-center gap-2 sm:basis-auto">
                    <AgeBandSelect
                      label={`${label} 연령 구간`}
                      value={member.ageBand}
                      onChange={(next) => update(member.id, { ageBand: next })}
                    />
                    <SexToggle
                      label={`${label} 성별`}
                      value={member.sex}
                      onChange={(next) => update(member.id, { sex: next })}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <FieldGroup className="flex-row flex-wrap items-end gap-3">
            <Field className="w-auto">
              <FieldLabel htmlFor={ageFieldId}>연령 구간</FieldLabel>
              <AgeBandSelect
                id={ageFieldId}
                label="연령 구간"
                value={ageBand}
                onChange={setAgeBand}
              />
            </Field>
            <Field className="w-auto">
              <FieldTitle>성별</FieldTitle>
              <SexToggle label="성별" value={sex} onChange={setSex} />
            </Field>
            <Button type="submit" disabled={!ageBand || isFull}>
              <PlusIcon data-icon="inline-start" />
              구성원 추가
            </Button>
          </FieldGroup>
          {isFull && (
            <p className="mt-2 text-sm text-muted-foreground">
              구성원은 {MAX_FAMILY_MEMBERS}명까지 등록할 수 있습니다.
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
