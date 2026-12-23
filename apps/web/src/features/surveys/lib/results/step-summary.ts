import type { NpsBreakdown } from "@reflet/survey-core";
import { npsBreakdown, ratingFace, ratingRange } from "@reflet/survey-core";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import type {
  QuestionStat,
  ResultQuestion,
} from "@/features/surveys/lib/results/analytics-types";
import { ENOUGH_ANSWERS } from "@/features/surveys/lib/results/analytics-types";
import {
  arrivalLine,
  audienceWord,
  departureLine,
} from "@/features/surveys/lib/results/logic-line";
import {
  averageWords,
  percentWords,
  signedWords,
} from "@/features/surveys/lib/results/numbers";
import {
  highCount,
  highWords,
  scaleRows,
} from "@/features/surveys/lib/results/scale-rows";
import { countOf, countText } from "@/lib/count-words";
import { orWords } from "@/lib/list-words";
import type { SurveyQuestion } from "@/store/surveys";

type Flow = Pick<FlowSurvey, "endings" | "questions">;

interface Headline {
  caption: string;
  /** "7 of 10" is longer than "81%", so it is set smaller. */
  figure: string | null;
}

export interface StepSummary extends Headline {
  kind: string;
  /** Who answered, who left, and how people got here. */
  meta: string[];
}

const KIND_NAMES = {
  boolean: "Yes / no",
  multiple_choice: "Multiple choice",
  nps: "NPS · 0 to 10",
  rating: "Rating",
  single_choice: "Single choice",
  statement: "Statement · takes no answer",
  text: "Free text",
} as const satisfies Record<ResultQuestion["type"], string>;

const RATING_STYLE_WORDS = {
  emoji: "emoji",
  number: "numbers",
  star: "stars",
} as const;

/** "Rating · stars, 1 to 5", "Free text · optional". */
export const kindLine = (
  question: Pick<SurveyQuestion, "config" | "required" | "type">
): string => {
  const parts: string[] = [KIND_NAMES[question.type]];
  if (question.type === "rating") {
    const { max, min } = ratingRange(question.config);
    const style = RATING_STYLE_WORDS[question.config?.ratingStyle ?? "number"];
    parts.push(`${style}, ${min} to ${max}`);
  }
  if (question.config?.allowOther) {
    parts.push("Other allowed");
  }
  if (!question.required && question.type !== "statement") {
    parts.push("optional");
  }
  return parts.join(" · ");
};

export const npsOf = (stat: Pick<QuestionStat, "distribution">): NpsBreakdown =>
  npsBreakdown(
    (stat.distribution ?? []).flatMap(({ count, label }) =>
      Array.from({ length: count }, () => Number(label))
    )
  );

const tooEarly = (answered: number): Headline => ({
  caption: `${countOf(answered, "answer")} so far. The score shows from ${ENOUGH_ANSWERS}.`,
  figure: null,
});

const npsHeadline = (stat: QuestionStat): Headline => {
  const { detractors, promoters, score, total } = npsOf(stat);
  if (score === null || total < ENOUGH_ANSWERS) {
    return tooEarly(total);
  }
  return {
    caption: `${percentWords(promoters, total)} promoters minus ${percentWords(detractors, total)} detractors. The score runs from −100 to 100.`,
    figure: signedWords(score),
  };
};

const ratingHeadline = (
  question: ResultQuestion,
  stat: QuestionStat
): Headline => {
  const rows = scaleRows(question, stat);
  const { max, min } = ratingRange(question.config);
  const high = `${countText(highCount(rows))} of ${countText(stat.answered)}`;
  const average = averageWords(stat.averageValue ?? 0);
  const style = question.config?.ratingStyle ?? "number";
  if (style === "emoji") {
    const faces = rows
      .filter((row) => row.tone === "high")
      .map((row) => ratingFace(row.value, question.config))
      .toReversed();
    return {
      caption: `picked ${orWords([...new Set(faces)])}, ${high}. Average ${average}.`,
      figure: percentWords(highCount(rows), stat.answered),
    };
  }
  return {
    caption:
      style === "star"
        ? `average out of ${max}. ${high} gave ${highWords(rows)} stars.`
        : `average from ${min} to ${max}. ${high} chose ${highWords(rows)}.`,
    figure: average,
  };
};

const choiceHeadline = (stat: QuestionStat): Headline => {
  const counts = [...(stat.distribution ?? [])].sort(
    (a, b) => b.count - a.count
  );
  const [top, second] = counts;
  if (!top || top.count === 0) {
    return {
      caption: "wrote their own answer",
      figure: `${countText(stat.answered)} of ${countText(stat.answered)}`,
    };
  }
  const isTied = second?.count === top.count;
  return {
    caption: isTied
      ? `picked “${top.label}”, level with ${counts.filter((other) => other.count === top.count).length - 1} more`
      : `picked “${top.label}”, the most picked answer`,
    figure: percentWords(top.count, stat.answered),
  };
};

const yesNoHeadline = (stat: QuestionStat): Headline => {
  const yes = stat.distribution?.[0]?.count ?? 0;
  return {
    caption: `said yes, ${countText(yes)} of ${countText(stat.answered)}`,
    figure: percentWords(yes, stat.answered),
  };
};

const textHeadline = (stat: QuestionStat, who: string | null): Headline => ({
  caption: who ? `${who} wrote something` : "wrote something",
  figure: `${countText(stat.answered)} of ${countText(stat.seen)}`,
});

const headlineOf = (
  flow: Flow,
  index: number,
  { question, stat }: { question: ResultQuestion; stat: QuestionStat }
): Headline => {
  if (question.type === "statement") {
    return {
      caption: "continued past it",
      figure: `${countText(stat.answered)} of ${countText(stat.seen)}`,
    };
  }
  if (stat.answered === 0) {
    return { caption: "No answers yet", figure: null };
  }
  switch (question.type) {
    case "nps":
      return npsHeadline(stat);
    case "rating":
      return ratingHeadline(question, stat);
    case "boolean":
      return yesNoHeadline(stat);
    case "text":
      return textHeadline(stat, audienceWord(flow, index));
    default:
      return choiceHeadline(stat);
  }
};

/** Everyone who saw the question, sorted by what they did with it. */
const attendanceLine = (
  question: ResultQuestion,
  stat: QuestionStat
): string => {
  const saysAnswered =
    question.type !== "text" && question.type !== "statement";
  const parts: [number, string][] = [
    [saysAnswered ? stat.answered : 0, "answered"],
    [stat.skipped, "skipped"],
    [stat.left, "left here"],
    [stat.stillAnswering, "still answering"],
  ];
  return parts
    .filter(([count]) => count > 0)
    .map(([count, what]) => `${countText(count)} ${what}`)
    .join(" · ");
};

export const stepSummary = (
  flow: Flow,
  index: number,
  { question, stat }: { question: ResultQuestion; stat: QuestionStat }
): StepSummary => {
  const headline =
    stat.seen === 0
      ? { caption: "Nobody has reached this step yet", figure: null }
      : headlineOf(flow, index, { question, stat });
  return {
    ...headline,
    kind: kindLine(question),
    meta: [
      attendanceLine(question, stat),
      arrivalLine(flow, index),
      departureLine(flow, index),
    ].filter((line): line is string => Boolean(line)),
  };
};

/** Figures made of two numbers are set smaller than a single one. */
export const isRatio = (figure: string): boolean => figure.includes(" of ");
