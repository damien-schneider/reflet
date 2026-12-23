"use client";

import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ctrl-ui/react/ui/accordion";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { SortingRun } from "@/features/feedback/request/history/sorting-text";
import {
  audienceReason,
  percent,
  ruleSentences,
  runTitle,
  suggestionText,
} from "@/features/feedback/request/history/sorting-text";

function RunTags({ run }: { run: SortingRun }) {
  if (!run.suggestions?.length) {
    return null;
  }
  return (
    <dl className="flex flex-col gap-1">
      {run.suggestions.map((suggestion) => (
        <div className="flex gap-3" key={suggestion.tagId}>
          <Text as="dt" className="w-26 shrink-0 break-words" size="label">
            {suggestion.name}
          </Text>
          <Text as="dd" className="min-w-0 flex-1" size="label" tone="muted">
            {suggestionText(suggestion, run)}
          </Text>
        </div>
      ))}
    </dl>
  );
}

function RunQuestions({ run }: { run: SortingRun }) {
  return (
    <ul className="flex flex-col gap-4">
      {run.questions.map((question) => {
        const answer = run.answers?.find(
          ({ questionId }) => questionId === question.id
        );
        return (
          <li className="flex flex-col gap-1" key={question.id}>
            <Text size="label" tone="foreground" weight="medium">
              {question.instructions}{" "}
              {answer ? `${percent(answer.probability)} yes` : "No answer"}
            </Text>
            <Text size="caption" tone="muted">
              Yes: {question.criteria.true}
            </Text>
            <Text size="caption" tone="muted">
              No: {question.criteria.false}
            </Text>
          </li>
        );
      })}
    </ul>
  );
}

function RunInput({ run }: { run: SortingRun }) {
  return (
    <div className="flex flex-col gap-2">
      <Text size="label" tone="muted">
        Only the title and the words, never who wrote them.
      </Text>
      <Text size="label" tone="foreground" weight="medium">
        {run.input.title}
      </Text>
      <Text className="break-words whitespace-pre-wrap" size="label">
        {run.input.description}
      </Text>
      <Text className="wrap-anywhere" mono size="caption" tone="muted">
        {run.model}, {run.criteriaVersion}, {run.inputVersion}
      </Text>
    </div>
  );
}

/** One time Reflet read the request: what it answered, and every reason why. */
export function SortingRunView({ run }: { run: SortingRun }) {
  const reason = audienceReason(run.publicationDecision);
  return (
    <section className="flex flex-col gap-3">
      <Heading
        level={3}
        size="label"
        suppressHydrationWarning
        weight="semibold"
      >
        {runTitle(run)}
      </Heading>
      {run.status === "failed" ? (
        <Text size="label">
          The AI didn’t answer. Choose Sort again in a few minutes.
        </Text>
      ) : null}
      <RunTags run={run} />
      {reason ? <Text size="label">{reason}</Text> : null}
      <Accordion>
        <AccordionItem value="questions">
          <AccordionTrigger>The questions it answered</AccordionTrigger>
          <AccordionPanel>
            <RunQuestions run={run} />
          </AccordionPanel>
        </AccordionItem>
        <AccordionItem value="input">
          <AccordionTrigger>What it read</AccordionTrigger>
          <AccordionPanel>
            <RunInput run={run} />
          </AccordionPanel>
        </AccordionItem>
        <AccordionItem value="rules">
          <AccordionTrigger>When it acts</AccordionTrigger>
          <AccordionPanel>
            <div className="flex flex-col gap-1">
              {ruleSentences(run).map((rule) => (
                <Text key={rule} size="label">
                  {rule}
                </Text>
              ))}
            </div>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </section>
  );
}
