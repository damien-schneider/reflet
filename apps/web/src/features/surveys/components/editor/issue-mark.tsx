import { Text } from "@ctrl-ui/react/ui/typography";
import { WarningCircle } from "@phosphor-icons/react";
import type { FlowIssue } from "@reflet/survey-core";

/** Something about a step needs a look. What it is, is read out and on hover. */
export function IssueMark({ issues }: { issues: readonly FlowIssue[] }) {
  if (issues.length === 0) {
    return null;
  }
  const isBlocking = issues.some(({ severity }) => severity === "error");
  const summary = issues.map(({ message }) => message).join(" ");
  return (
    <Text
      as="span"
      className="flex shrink-0"
      title={summary}
      tone={isBlocking ? "danger" : "warning"}
    >
      <WarningCircle aria-hidden="true" className="size-4" weight="fill" />
      <span className="sr-only">
        {isBlocking ? "Fix before publishing: " : "Worth a look: "}
        {summary}
      </span>
    </Text>
  );
}
