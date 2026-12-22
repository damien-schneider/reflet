import { Text } from "@ctrl-ui/react/ui/typography";
import { SurveyStep } from "@/features/surveys/components/path/survey-step";
import { ShareTrack } from "@/features/surveys/components/results/visuals/share-track";
import type { SurveyAnalytics } from "@/features/surveys/lib/results/analytics-types";
import {
  percentWords,
  personWords,
} from "@/features/surveys/lib/results/numbers";
import { leftSentence } from "@/features/surveys/lib/results/overview-words";
import { countText } from "@/lib/count-words";

const LEFT_ID = "left-partway";

function OnlyEnding({ count, title }: { count: number; title: string }) {
  return (
    <div className="flex flex-col gap-1">
      <Text as="p" tone="foreground" weight="medium">
        {title}
      </Text>
      <Text as="p" className="text-pretty" size="label" tone="muted">
        {count > 0
          ? "The only ending in this survey, so everyone who finished saw it."
          : "The only ending in this survey."}
      </Text>
    </div>
  );
}

/** Where the path ends: which ending people saw, and who never got there. */
export function EndingsStep({ analytics }: { analytics: SurveyAnalytics }) {
  const { completedResponses, endings } = analytics;
  const [only] = endings;
  const left = leftSentence(analytics);
  const seen = endings.reduce((sum, { count }) => sum + count, 0);

  return (
    <SurveyStep
      badge="ending"
      isLast
      kind={endings.length === 1 ? "Ending" : `${endings.length} endings`}
      summary={
        left ? (
          <Text
            as="p"
            className="text-pretty"
            id={LEFT_ID}
            size="label"
            tone="muted"
          >
            {left}
          </Text>
        ) : null
      }
      title={
        completedResponses === 0
          ? "Nobody has finished yet"
          : `${personWords(completedResponses)} finished`
      }
    >
      {endings.length === 1 && only ? (
        <OnlyEnding count={completedResponses} title={only.title} />
      ) : (
        <ul aria-label="Endings people saw" className="flex flex-col gap-4.5">
          {endings.map(({ count, endingId, title }) => (
            <li className="flex flex-col gap-2" key={endingId}>
              <div className="flex items-baseline gap-3">
                <Text
                  as="span"
                  className="min-w-0 flex-1 wrap-anywhere"
                  tone="foreground"
                  weight="medium"
                >
                  {title}
                </Text>
                <Text as="span" numeric size="label" tone="muted">
                  {countText(count)} · {percentWords(count, seen)}
                </Text>
              </div>
              <ShareTrack tone="olive" value={seen > 0 ? count / seen : 0} />
            </li>
          ))}
        </ul>
      )}
    </SurveyStep>
  );
}
