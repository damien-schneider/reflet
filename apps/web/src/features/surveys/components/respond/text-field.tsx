import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import { textMaxChars } from "@reflet/survey-core";
import type { FieldProps } from "@/features/surveys/components/respond/scale-field";
import { countOf } from "@/lib/count-words";

/** Room to write in. The count shows up only when it starts to matter. */
export function TextField({
  hasFocus,
  labelledBy,
  onChange,
  question,
  value,
}: FieldProps & { hasFocus: boolean }) {
  const limit = textMaxChars(question.config);
  const text = typeof value === "string" ? value : "";
  const left = limit - text.length;
  return (
    <div className="flex flex-col gap-2">
      <Textarea
        aria-labelledby={labelledBy}
        autoFocus={hasFocus}
        className="max-h-96 min-h-36"
        maxLength={limit}
        onChange={(event) => onChange(event.currentTarget.value || undefined)}
        placeholder={question.config?.placeholder ?? "Write your answer"}
        value={text}
      />
      {left <= limit * 0.2 ? (
        <Text className="self-end" numeric size="caption" tone="muted">
          {countOf(left, "character")} left
        </Text>
      ) : null}
    </div>
  );
}
