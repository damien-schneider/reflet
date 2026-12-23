import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { NPS_DETRACTOR_MAX, NPS_PROMOTER_MIN } from "@reflet/survey-core";
import type { QuestionStat } from "@/features/surveys/lib/results/analytics-types";
import {
  percentWords,
  personWords,
} from "@/features/surveys/lib/results/numbers";
import { npsOf } from "@/features/surveys/lib/results/step-summary";
import {
  blocksOf,
  peoplePerBlock,
  unitWords,
} from "@/features/surveys/lib/results/unit-scale";
import { countText } from "@/lib/count-words";

const GROUPS = [
  {
    color: "bg-mark-slow",
    key: "detractors",
    label: "Detractors",
    span: "sm:col-span-7",
  },
  {
    color: "bg-mark-neutral",
    key: "passives",
    label: "Passives",
    span: "sm:col-span-2",
  },
  {
    color: "bg-olive",
    key: "promoters",
    label: "Promoters",
    span: "sm:col-span-2",
  },
] as const;

const groupOf = (score: number): (typeof GROUPS)[number] => {
  if (score <= NPS_DETRACTOR_MAX) {
    return GROUPS[0];
  }
  return score >= NPS_PROMOTER_MIN ? GROUPS[2] : GROUPS[1];
};

const COLUMNS = "grid grid-cols-11 gap-1 sm:gap-2";
const SETTLE =
  "transition-[opacity,translate] duration-(--duration-base) ease-emphasized starting:-translate-y-1.5 starting:opacity-0 motion-reduce:transition-none";

function ScoreColumn({
  count,
  perBlock,
  score,
}: {
  count: number;
  perBlock: number;
  score: number;
}) {
  const blocks = Array.from(
    { length: blocksOf(count, perBlock) },
    (_, index) => index
  );
  const { color } = groupOf(score);

  return (
    <li className="flex flex-col justify-end gap-1.5">
      <span className="sr-only">
        Score {score}: {personWords(count)}
      </span>
      <div
        aria-hidden="true"
        className="flex flex-col items-center gap-1.5 text-center"
      >
        <Text as="span" numeric size="caption" tone="muted">
          {count > 0 ? countText(count) : ""}
        </Text>
        <div className="flex w-full max-w-7.5 flex-col-reverse gap-0.5">
          {blocks.length === 0 ? (
            <span className="bg-line h-0.5 rounded-full" />
          ) : (
            blocks.map((block) => (
              <span
                className={cn("h-1.75 rounded-xs", color, SETTLE)}
                key={block}
              />
            ))
          )}
        </div>
        <Text as="span" numeric size="label" tone="foreground" weight="medium">
          {score}
        </Text>
      </div>
    </li>
  );
}

/** One block per person, so a score of 28 still looks like people. */
export function NpsVisual({ stat }: { stat: QuestionStat }) {
  const distribution = stat.distribution ?? [];
  const breakdown = npsOf(stat);
  const perBlock = peoplePerBlock(
    Math.max(0, ...distribution.map(({ count }) => count))
  );
  const unit = unitWords(perBlock);

  return (
    <div className="flex flex-col gap-3">
      <ol aria-label="Answers by score" className={COLUMNS}>
        {distribution.map(({ count, label }) => (
          <ScoreColumn
            count={count}
            key={label}
            perBlock={perBlock}
            score={Number(label)}
          />
        ))}
      </ol>
      {/* Each group sits under its scores, except where that is too narrow. */}
      <ul
        aria-label="Answers by group"
        className="grid grid-cols-3 gap-2 sm:grid-cols-11"
      >
        {GROUPS.map(({ color, key, label, span }) => (
          <li
            className={cn("flex min-w-0 flex-col items-start", span)}
            key={key}
          >
            <span
              aria-hidden="true"
              className={cn("mb-2 h-0.5 w-6 rounded-full sm:w-full", color)}
            />
            <Text as="span" size="caption" tone="foreground" weight="medium">
              {label}
            </Text>
            <Text as="span" numeric size="caption" tone="muted">
              {countText(breakdown[key])} ·{" "}
              {percentWords(breakdown[key], breakdown.total)}
            </Text>
          </li>
        ))}
      </ul>
      {unit ? (
        <Text as="p" size="caption" tone="muted">
          {unit}
        </Text>
      ) : null}
    </div>
  );
}
