import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowElbowDownRight } from "@phosphor-icons/react/ssr";
import type { CSSProperties } from "react";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import type {
  QuestionStat,
  ResultQuestion,
} from "@/features/surveys/lib/results/analytics-types";
import { nextIndex } from "@/features/surveys/lib/results/logic-line";
import { countText } from "@/lib/count-words";

type SplitStyle = CSSProperties & Record<`--${string}`, number>;

interface YesNoVisualProps {
  flow: Pick<FlowSurvey, "endings" | "questions">;
  question: ResultQuestion;
  stat: QuestionStat;
}

/** Where an answer leads, said only when yes and no part ways. */
const branchesOf = ({ flow, question }: Omit<YesNoVisualProps, "stat">) => {
  const targets = [true, false].map((answer) =>
    nextIndex(flow, question, answer)
  );
  if (targets[0] === targets[1]) {
    return null;
  }
  return targets.map((target) =>
    target === null ? "Then the end" : `Then step ${target + 1}`
  );
};

function Side({
  branch,
  count,
  isEnd,
  label,
}: {
  branch: string | undefined;
  count: number;
  isEnd: boolean;
  label: string;
}) {
  return (
    <li
      className={cn(
        "flex flex-col",
        isEnd ? "col-start-2 items-end" : "items-start"
      )}
    >
      <Text as="span" size="label" tone="foreground" weight="medium">
        {label}
      </Text>
      <Text as="span" numeric size="body-lg" tone="muted">
        {countText(count)}
      </Text>
      {branch ? (
        <span className="mt-6.5 flex items-center gap-1">
          <ArrowElbowDownRight
            aria-hidden="true"
            className="text-faint size-3.5"
          />
          <Text as="span" size="caption" tone="muted">
            {branch}
          </Text>
        </span>
      ) : null}
    </li>
  );
}

export function YesNoVisual({ flow, question, stat }: YesNoVisualProps) {
  const [yes, no] = (stat.distribution ?? []).map(({ count }) => count);
  const branches = branchesOf({ flow, question });
  const style: SplitStyle = { "--no": no ?? 0, "--yes": yes ?? 0 };

  return (
    <div className="relative">
      <ul aria-label="Yes and no answers" className="grid grid-cols-2">
        <Side
          branch={branches?.[0]}
          count={yes ?? 0}
          isEnd={false}
          label="Yes"
        />
        <Side branch={branches?.[1]} count={no ?? 0} isEnd label="No" />
      </ul>
      <div
        aria-hidden="true"
        className={cn(
          "bg-pill flex h-3 gap-0.75 overflow-hidden rounded-md",
          branches ? "absolute inset-x-0 top-12" : "mt-2"
        )}
        style={style}
      >
        {yes ? <span className="bg-olive grow-(--yes) rounded-xs" /> : null}
        {no ? (
          <span className="bg-mark-neutral grow-(--no) rounded-xs" />
        ) : null}
      </div>
    </div>
  );
}
