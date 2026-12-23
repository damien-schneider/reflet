import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Star } from "@phosphor-icons/react/ssr";
import { ratingFace, ratingRange } from "@reflet/survey-core";
import type { TrackTone } from "@/features/surveys/components/results/visuals/share-track";
import { ShareTrack } from "@/features/surveys/components/results/visuals/share-track";
import type {
  QuestionStat,
  ResultQuestion,
} from "@/features/surveys/lib/results/analytics-types";
import { personWords } from "@/features/surveys/lib/results/numbers";
import type {
  ScaleRow,
  ScaleTone,
} from "@/features/surveys/lib/results/scale-rows";
import { scaleRows } from "@/features/surveys/lib/results/scale-rows";
import { countText } from "@/lib/count-words";

const TRACK_TONE: Record<ScaleTone, TrackTone> = {
  high: "olive",
  low: "slow",
  middle: "neutral",
};

const LABEL_CLASS = {
  emoji: "w-28 sm:w-36",
  number: "w-28 sm:w-36",
  star: "w-24",
} as const;

export function StarRow({ max, value }: { max: number; value: number }) {
  return (
    <span aria-hidden="true" className="flex gap-0.5">
      {Array.from({ length: max }, (_, index) => index + 1).map((star) => (
        <Star
          className={cn(
            "size-3.25",
            star <= value ? "text-mark-slow" : "text-line"
          )}
          key={star}
          weight="fill"
        />
      ))}
    </span>
  );
}

function RowMark({
  question,
  row,
}: {
  question: ResultQuestion;
  row: ScaleRow;
}) {
  const style = question.config?.ratingStyle ?? "number";
  const { max } = ratingRange(question.config);
  if (style === "star") {
    return <StarRow max={max} value={row.value} />;
  }
  return (
    <>
      <Text
        aria-hidden="true"
        as="span"
        className="w-5 shrink-0"
        numeric
        size={style === "emoji" ? "body-lg" : "label"}
        tone="foreground"
        weight="medium"
      >
        {style === "emoji" ? ratingFace(row.value, question.config) : row.value}
      </Text>
      {row.endLabel ? (
        <Text as="span" className="truncate" size="caption" tone="muted">
          {row.endLabel}
        </Text>
      ) : null}
    </>
  );
}

/** A rating read from the best answer down, in the shape people saw it. */
export function ScaleVisual({
  question,
  stat,
}: {
  question: ResultQuestion;
  stat: QuestionStat;
}) {
  const rows = scaleRows(question, stat);
  const style = question.config?.ratingStyle ?? "number";

  return (
    <ul aria-label="Answers by rating" className="flex flex-col gap-2.75">
      {rows.map((row) => (
        <li className="flex min-h-5 items-center gap-3" key={row.value}>
          <span className="sr-only">
            {row.value}: {personWords(row.count)}
          </span>
          <span
            className={cn(
              "flex shrink-0 items-center gap-1.5",
              LABEL_CLASS[style]
            )}
          >
            <RowMark question={question} row={row} />
          </span>
          <ShareTrack
            size="large"
            tone={TRACK_TONE[row.tone]}
            value={stat.answered > 0 ? row.count / stat.answered : 0}
          />
          <Text
            aria-hidden="true"
            as="span"
            className="w-10 shrink-0 text-end"
            numeric
            size="label"
            tone={row.count === 0 ? "muted" : "default"}
            weight="medium"
          >
            {countText(row.count)}
          </Text>
        </li>
      ))}
    </ul>
  );
}
