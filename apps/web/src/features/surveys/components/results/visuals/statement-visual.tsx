import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ResultQuestion } from "@/features/surveys/lib/results/analytics-types";

/** The card as people met it. It is a picture, so its button does nothing. */
export function StatementVisual({ question }: { question: ResultQuestion }) {
  return (
    <figure className="flex flex-col gap-2">
      <Text as="figcaption" size="caption" tone="muted">
        As people saw it
      </Text>
      <div className="border-line bg-card flex w-85 max-w-full flex-col items-start gap-3 rounded-xl border p-4.5">
        <div className="flex flex-col gap-1.5">
          <Text
            as="p"
            className="wrap-anywhere"
            tone="foreground"
            weight="medium"
          >
            {question.title}
          </Text>
          {question.description ? (
            <Text
              as="p"
              className="text-pretty wrap-anywhere"
              size="label"
              tone="muted"
            >
              {question.description}
            </Text>
          ) : null}
        </div>
        <div aria-hidden="true" inert>
          <Button size="sm" variant="solid">
            {question.config?.buttonLabel ?? "Continue"}
          </Button>
        </div>
      </div>
    </figure>
  );
}
