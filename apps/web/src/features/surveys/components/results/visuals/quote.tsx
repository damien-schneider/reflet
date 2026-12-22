"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import type { TypeTone } from "@ctrl-ui/react/ui/typography";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CaretRight } from "@phosphor-icons/react";
import {
  NPS_DETRACTOR_MAX,
  NPS_PROMOTER_MIN,
  ratingFace,
} from "@reflet/survey-core";
import Link from "next/link";
import { useId, useState } from "react";
import { formatFullDate } from "@/components/list/relative-age-format";
import { useDayAge } from "@/features/surveys/hooks/use-day-age";
import type {
  PrecedingScore,
  ResultQuestion,
} from "@/features/surveys/lib/results/analytics-types";
import { countWords } from "@/features/surveys/lib/results/numbers";

/** What three lines of the column hold, give or take a word. */
const LONG_ANSWER_CHARS = 280;
const DOT = <span aria-hidden="true">·</span>;

const npsTone = (score: number): TypeTone => {
  if (score <= NPS_DETRACTOR_MAX) {
    return "warning";
  }
  return score >= NPS_PROMOTER_MIN ? "success" : "muted";
};

function ScoreBefore({
  questions,
  score,
}: {
  questions: readonly ResultQuestion[];
  score: PrecedingScore;
}) {
  if (score.questionType === "nps") {
    return (
      <Text
        as="span"
        size="caption"
        tone={npsTone(score.value)}
        weight="medium"
      >
        Scored {score.value}
      </Text>
    );
  }
  const index = questions.findIndex(({ _id }) => _id === score.questionId);
  const question = questions[index];
  const step = index === -1 ? "before" : `at step ${index + 1}`;
  if (question?.config?.ratingStyle === "emoji") {
    return (
      <Text as="span" size="caption" tone="muted">
        <span aria-hidden="true">
          {ratingFace(score.value, question.config)}
        </span>
        <span className="sr-only">
          {score.value} of {score.max}
        </span>{" "}
        {step}
      </Text>
    );
  }
  return (
    <Text as="span" size="caption" tone="muted">
      Gave {score.value} of {score.max} {step}
    </Text>
  );
}

function QuoteText({ value }: { value: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const textId = useId();
  const isLong = value.length > LONG_ANSWER_CHARS;

  return (
    <div className="flex flex-col items-start gap-1">
      <Text
        as="blockquote"
        className={`text-pretty wrap-anywhere whitespace-pre-wrap ${isLong && !isOpen ? "line-clamp-3" : ""}`}
        id={textId}
      >
        {value}
      </Text>
      {isLong ? (
        <Button
          aria-controls={textId}
          aria-expanded={isOpen}
          className="[--cui-button-padding-inline:0px]"
          onClick={() => setIsOpen(!isOpen)}
          size="xs"
          variant="quiet"
        >
          {isOpen
            ? "Show less"
            : `Read all ${countWords(value.length)} characters`}
        </Button>
      ) : null}
    </div>
  );
}

export interface QuoteAnswer {
  answeredAt: number;
  precedingScore: PrecedingScore | null;
  value: string;
}

interface QuoteProps {
  answer: QuoteAnswer;
  /** The whole response this came from. */
  href: string;
  questions: readonly ResultQuestion[];
}

/** What someone wrote, with the score that led to it. */
export function Quote({ answer, href, questions }: QuoteProps) {
  const age = useDayAge(answer.answeredAt);

  return (
    <li className="border-line group flex flex-col gap-1 border-b py-3.5 first:border-t">
      <QuoteText value={answer.value} />
      <div className="flex min-h-6 flex-wrap items-center gap-x-1.5">
        {answer.precedingScore ? (
          <>
            <ScoreBefore questions={questions} score={answer.precedingScore} />
            <Text as="span" size="caption" tone="muted">
              {DOT}
            </Text>
          </>
        ) : null}
        <Text as="span" size="caption" tone="muted">
          <time
            dateTime={new Date(answer.answeredAt).toISOString()}
            title={formatFullDate(answer.answeredAt)}
          >
            {age}
          </time>
        </Text>
        <div className="ms-auto flex transition-opacity duration-(--duration-fast) group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none pointer-fine:opacity-0">
          <ButtonLink
            aria-label={`Open the response from ${age}`}
            className="[--cui-button-gap:0.125rem] [--cui-button-padding-inline:0px]"
            render={<Link href={href} />}
            size="xs"
            variant="quiet"
          >
            Open
            <CaretRight aria-hidden="true" />
          </ButtonLink>
        </div>
      </div>
    </li>
  );
}
