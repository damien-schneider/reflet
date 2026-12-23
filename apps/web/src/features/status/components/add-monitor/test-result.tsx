import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CheckCircle, Question, WarningCircle } from "@phosphor-icons/react";
import { formatLatency } from "@/components/status/uptime/uptime-format";
import type { MonitorTest } from "@/features/status/components/add-monitor/use-monitor-test";

const answerWords = ({
  result,
}: Extract<MonitorTest, { state: "answered" }>): string => {
  if (!result.isUp) {
    return `${result.failureReason ?? "No answer"}. You can still add it and Reflet will say when it answers.`;
  }
  const facts = [
    result.responseTimeMs === null
      ? null
      : `in ${formatLatency(result.responseTimeMs)}`,
    result.statusCode === null ? null : `with ${result.statusCode}`,
  ].filter(Boolean);
  return `Answered ${facts.join(" ")}`;
};

function TestLine({ test }: { test: MonitorTest }) {
  switch (test.state) {
    case "answered":
      return test.result.isUp ? (
        <>
          <CheckCircle
            aria-hidden="true"
            className="text-success-text mt-0.5 size-4 shrink-0"
            weight="fill"
          />
          <Text as="span" size="label" tone="success" weight="medium">
            {answerWords(test)}
          </Text>
        </>
      ) : (
        <>
          <WarningCircle
            aria-hidden="true"
            className="text-destructive-text mt-0.5 size-4 shrink-0"
            weight="fill"
          />
          <Text as="span" size="label" tone="danger">
            {answerWords(test)}
          </Text>
        </>
      );
    case "refused":
      return (
        <>
          <WarningCircle
            aria-hidden="true"
            className="text-destructive-text mt-0.5 size-4 shrink-0"
            weight="fill"
          />
          <Text as="span" size="label" tone="danger">
            {test.message}
          </Text>
        </>
      );
    case "running":
      return (
        <>
          <Spinner className="mt-0.5 size-4 shrink-0" />
          <Text as="span" size="label" tone="muted">
            Asking it now…
          </Text>
        </>
      );
    case "unknown":
      return (
        <>
          <Question
            aria-hidden="true"
            className="text-muted-foreground mt-0.5 size-4 shrink-0"
          />
          <Text as="span" size="label" tone="muted">
            Reflet couldn’t look this address up just now. You can add it
            anyway.
          </Text>
        </>
      );
    default:
      return null;
  }
}

/** What the address said a moment ago, read out as soon as it is known. */
export function TestResult({ test }: { test: MonitorTest }) {
  return (
    <output
      aria-live="polite"
      className={
        test.state === "idle" ? "sr-only" : "flex min-h-5 items-start gap-1.5"
      }
    >
      <TestLine test={test} />
    </output>
  );
}
