import { Card, CardContent } from "@ctrl-ui/react/ui/card";
import { FlagCheckered } from "@phosphor-icons/react";
import { AnalyticsCardTitle } from "@/features/surveys/components/analytics/analytics-card-title";
import type { SurveyAnalytics } from "@/features/surveys/components/analytics/analytics-summary";
import {
  numberFormat,
  percentFormat,
  shareOf,
} from "@/features/surveys/components/analytics/analytics-summary";

interface EndingsCardProps {
  completedResponses: number;
  endings: SurveyAnalytics["endings"];
}

export function EndingsCard({ completedResponses, endings }: EndingsCardProps) {
  return (
    <Card>
      <CardContent className="flex h-full flex-col gap-5">
        <AnalyticsCardTitle icon={FlagCheckered} id="endings-heading">
          Endings
        </AnalyticsCardTitle>
        <ul aria-labelledby="endings-heading" className="flex flex-col gap-4">
          {endings.map((ending) => {
            const share = shareOf(ending.count, completedResponses);
            return (
              <li className="flex flex-col gap-1.5" key={ending.endingId}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate" title={ending.title}>
                    {ending.title}
                  </span>
                  <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                    <span className="text-foreground font-medium">
                      {numberFormat.format(ending.count)}
                    </span>{" "}
                    {percentFormat.format(share)}
                  </span>
                </div>
                <div
                  aria-hidden
                  className="bg-muted h-2 overflow-hidden rounded-full"
                >
                  <div
                    className="bg-chart-1 h-full rounded-full"
                    style={{ width: `${share * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
