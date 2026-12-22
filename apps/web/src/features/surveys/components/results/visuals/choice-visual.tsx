"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import type { TrackTone } from "@/features/surveys/components/results/visuals/share-track";
import { ShareTrack } from "@/features/surveys/components/results/visuals/share-track";
import type { QuestionStat } from "@/features/surveys/lib/results/analytics-types";
import { percentWords } from "@/features/surveys/lib/results/numbers";
import { countText } from "@/lib/count-words";

const OTHERS_SHOWN = 6;

interface ChoiceRowProps {
  answered: number;
  count: number;
  label: string;
  tone: TrackTone;
}

function ChoiceRow({ answered, count, label, tone }: ChoiceRowProps) {
  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex items-baseline gap-3">
        <Text
          as="span"
          className="min-w-0 flex-1 wrap-anywhere"
          tone="foreground"
        >
          {label}
        </Text>
        <Text as="span" numeric size="label" tone="foreground" weight="medium">
          {countText(count)}
        </Text>
        <Text
          as="span"
          className="w-9 shrink-0 text-end"
          numeric
          size="label"
          tone="muted"
        >
          {percentWords(count, answered)}
        </Text>
      </div>
      <ShareTrack tone={tone} value={answered > 0 ? count / answered : 0} />
    </li>
  );
}

/** The same words typed twice are one chip with a count. */
const groupAnswers = (answers: readonly string[]): [string, number][] => {
  const counts = new Map<string, number>();
  for (const answer of answers) {
    counts.set(answer, (counts.get(answer) ?? 0) + 1);
  }
  return [...counts];
};

/** What people typed under "Other", in their own words. */
function OtherAnswers({ stat }: { stat: QuestionStat }) {
  const [showsAll, setShowsAll] = useState(false);
  const newest = stat.otherAnswers ?? [];
  const answers = groupAnswers(newest);
  const shown = showsAll ? answers : answers.slice(0, OTHERS_SHOWN);
  const unread = (stat.otherAnswerCount ?? 0) - newest.length;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Text as="span" size="caption" tone="muted">
        Other:
      </Text>
      {shown.map(([answer, count]) => (
        <span
          className="bg-pill max-w-full rounded-md px-2.25 py-0.75"
          key={answer}
        >
          <Text as="span" className="wrap-anywhere" size="caption">
            {answer}
            {count > 1 ? ` × ${count}` : ""}
          </Text>
        </span>
      ))}
      {answers.length > shown.length ? (
        <Button onClick={() => setShowsAll(true)} size="xs" variant="quiet">
          {answers.length - shown.length} more
        </Button>
      ) : null}
      {showsAll && unread > 0 ? (
        <Text as="span" size="caption" tone="muted">
          and {countText(unread)} older ones
        </Text>
      ) : null}
    </div>
  );
}

/** Choices from the most picked down. */
export function ChoiceVisual({ stat }: { stat: QuestionStat }) {
  const choices = [...(stat.distribution ?? [])].sort(
    (a, b) => b.count - a.count
  );
  const topCount = choices[0]?.count ?? 0;
  const otherCount = stat.otherAnswerCount ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <ul aria-label="Answers by choice" className="flex flex-col gap-3.5">
        {choices.map(({ count, label }) => (
          <ChoiceRow
            answered={stat.answered}
            count={count}
            key={label}
            label={label}
            tone={count === topCount ? "olive" : "olive-soft"}
          />
        ))}
        {otherCount > 0 ? (
          <ChoiceRow
            answered={stat.answered}
            count={otherCount}
            label="Other"
            tone="free"
          />
        ) : null}
      </ul>
      {otherCount > 0 ? <OtherAnswers stat={stat} /> : null}
      {stat.type === "multiple_choice" && stat.answered > 0 ? (
        <Text as="p" className="text-pretty" size="caption" tone="muted">
          People could pick several, so shares are of the{" "}
          {countText(stat.answered)} who answered and can add up to more than
          100%.
        </Text>
      ) : null}
    </div>
  );
}
