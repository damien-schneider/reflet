import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@ctrl-ui/react/ui/collapsible";
import { CaretRight } from "@phosphor-icons/react";
import type { QuestionStat } from "@/features/surveys/components/analytics/analytics-summary";
import {
  numberFormat,
  percentFormat,
  shareOf,
} from "@/features/surveys/components/analytics/analytics-summary";

interface ChoiceBarsProps {
  answered: number;
  distribution: NonNullable<QuestionStat["distribution"]>;
  labelledBy: string;
  otherAnswers: readonly string[];
}

export function ChoiceBars({
  answered,
  distribution,
  labelledBy,
  otherAnswers,
}: ChoiceBarsProps) {
  return (
    <div className="flex flex-col gap-4">
      <ul aria-labelledby={labelledBy} className="flex flex-col gap-3">
        {distribution.map((choice) => {
          const share = shareOf(choice.count, answered);
          return (
            <li className="flex flex-col gap-1.5" key={choice.label}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 break-words">{choice.label}</span>
                <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                  <span className="text-foreground font-medium">
                    {numberFormat.format(choice.count)}
                  </span>{" "}
                  {percentFormat.format(share)}
                </span>
              </div>
              <div
                aria-hidden
                className="bg-muted h-2 overflow-hidden rounded-full"
              >
                <div
                  className="bg-chart-2 h-full rounded-full"
                  style={{ width: `${share * 100}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {otherAnswers.length > 0 ? (
        <Collapsible>
          <CollapsibleTrigger>
            <CaretRight aria-hidden className="size-3.5" />
            Other answers ({numberFormat.format(otherAnswers.length)})
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="mt-2 flex flex-col divide-y rounded-lg border text-sm">
              {otherAnswers.map((answer, index) => (
                <li
                  className="px-3 py-2 break-words"
                  // biome-ignore lint/suspicious/noArrayIndexKey: free-text answers repeat and have no id
                  key={`${index}-${answer}`}
                >
                  {answer}
                </li>
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      ) : null}
    </div>
  );
}
