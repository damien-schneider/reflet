import { cn } from "@ctrl-ui/react/lib/cn";
import { Input } from "@ctrl-ui/react/ui/input";
import { Kbd } from "@ctrl-ui/react/ui/kbd";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CheckIcon } from "@phosphor-icons/react";
import { MAX_OTHER_CHOICE_CHARS } from "@reflet/survey-core";
import { useState } from "react";
import type { FieldProps } from "@/features/surveys/components/respond/scale-field";
import { toggledChoice } from "@/features/surveys/lib/respond/answer-keys";
import { takeFocus } from "@/lib/take-focus";

const MAX_KEYS = 9;

interface ChoiceRowProps {
  isMultiple?: boolean;
  isPicked: boolean;
  label: string;
  onSelect: () => void;
  /** The key that chooses it, for whoever has a keyboard. */
  shortcut?: string;
}

function ChoiceRow({
  isMultiple = false,
  isPicked,
  label,
  onSelect,
  shortcut,
}: ChoiceRowProps) {
  return (
    <button
      aria-pressed={isPicked}
      className="bg-card shadow-raised hover:bg-hover aria-pressed:outline-primary flex min-h-13 w-full cursor-pointer items-center gap-3.5 rounded-xl px-4 py-3 text-start transition-[background-color,scale] duration-(--duration-fast) active:scale-99 aria-pressed:outline-2 motion-reduce:transition-none"
      onClick={onSelect}
      type="button"
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-5 shrink-0 place-items-center border-[1.5px]",
          isMultiple ? "rounded-xs" : "rounded-full",
          isPicked
            ? "border-primary bg-primary text-primary-foreground"
            : "border-muted-foreground/50"
        )}
      >
        {isPicked ? <CheckIcon className="size-3" weight="bold" /> : null}
      </span>
      <Text as="span" className="min-w-0 flex-1 break-words" size="body-lg">
        {label}
      </Text>
      {shortcut ? (
        <Kbd aria-hidden="true" className="pointer-coarse:hidden">
          {shortcut}
        </Kbd>
      ) : null}
    </button>
  );
}

const keyOf = (index: number): string | undefined =>
  index < MAX_KEYS ? String(index + 1) : undefined;

function OtherAnswer({
  onChange,
  value,
}: {
  onChange: (text: string) => void;
  value: string;
}) {
  return (
    <Input
      aria-label="Other answer"
      maxLength={MAX_OTHER_CHOICE_CHARS}
      onChange={(event) => onChange(event.currentTarget.value)}
      placeholder="Type your answer"
      ref={takeFocus}
      size="lg"
      value={value}
    />
  );
}

export function SingleChoiceField({
  labelledBy,
  onChange,
  onPick,
  question,
  value,
}: FieldProps) {
  const choices = question.config?.choices ?? [];
  const other =
    typeof value === "string" && !choices.includes(value) ? value : "";
  const [isOther, setIsOther] = useState(other !== "");
  return (
    <fieldset aria-labelledby={labelledBy} className="flex flex-col gap-2">
      {choices.map((choice, index) => (
        <ChoiceRow
          isPicked={!isOther && value === choice}
          key={choice}
          label={choice}
          onSelect={() => {
            setIsOther(false);
            onPick(choice);
          }}
          shortcut={keyOf(index)}
        />
      ))}
      {question.config?.allowOther ? (
        <ChoiceRow
          isPicked={isOther}
          label="Other"
          onSelect={() => {
            setIsOther(true);
            onChange(other || undefined);
          }}
        />
      ) : null}
      {isOther ? (
        <OtherAnswer
          onChange={(text) => onChange(text || undefined)}
          value={other}
        />
      ) : null}
    </fieldset>
  );
}

export function MultipleChoiceField({
  labelledBy,
  onChange,
  question,
  value,
}: FieldProps) {
  const choices = question.config?.choices ?? [];
  const known = new Set(choices);
  const picked = Array.isArray(value) ? value : [];
  const chosen = new Set(picked);
  const listed = picked.filter((choice) => known.has(choice));
  const other = picked.find((choice) => !known.has(choice)) ?? "";
  const [isOther, setIsOther] = useState(other !== "");
  const commit = (next: string[]) =>
    onChange(next.length > 0 ? next : undefined);
  return (
    <fieldset aria-labelledby={labelledBy} className="flex flex-col gap-2">
      {choices.map((choice, index) => (
        <ChoiceRow
          isMultiple
          isPicked={chosen.has(choice)}
          key={choice}
          label={choice}
          onSelect={() => commit(toggledChoice(choices, picked, choice))}
          shortcut={keyOf(index)}
        />
      ))}
      {question.config?.allowOther ? (
        <ChoiceRow
          isMultiple
          isPicked={isOther}
          label="Other"
          onSelect={() => {
            setIsOther(!isOther);
            commit(listed);
          }}
        />
      ) : null}
      {isOther ? (
        <OtherAnswer
          onChange={(text) => commit(text ? [...listed, text] : listed)}
          value={other}
        />
      ) : null}
    </fieldset>
  );
}

const ANSWERS = [
  { isYes: true, label: "Yes", shortcut: "Y" },
  { isYes: false, label: "No", shortcut: "N" },
] as const;

export function YesNoField({ labelledBy, onPick, value }: FieldProps) {
  return (
    <fieldset
      aria-labelledby={labelledBy}
      className="grid gap-2 sm:grid-cols-2"
    >
      {ANSWERS.map(({ isYes, label, shortcut }) => (
        <ChoiceRow
          isPicked={value === isYes}
          key={label}
          label={label}
          onSelect={() => onPick(isYes)}
          shortcut={shortcut}
        />
      ))}
    </fieldset>
  );
}
